import { createHash } from "node:crypto";
import { mkdir, open, unlink } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { assertBudget, cap, dollars, estimate, readJson, readSpend, reserve, saveJson, saveSpend, spendTotals, storagePath, type Price } from "./spend";
import { dirname } from "node:path";

export type Endpoint = { provider: string; endpoint: string; providerName?: string; description?: string };
export type Field = { type?: string; description?: string; title?: string; enum?: unknown[]; default?: unknown; minimum?: number; maximum?: number; items?: Field };
export type Schema = { properties?: Record<string, Field>; required?: string[] };
export type Inspection = Endpoint & {
  inputSchema?: Schema;
  input?: { body?: Schema; queryParams?: Schema; pathParams?: Schema; bodyType?: string };
  price: Price;
  summary?: string;
};
type Usd = number | { value: number; currency: string };
type RawPrice = Omit<Price, "amount" | "flatFee"> & { amount: Usd; flatFee?: Usd | null };
type MicroCost = number | { value: number; unit: string; currency: string };
type Body = {
  runId?: string;
  status?: string;
  output?: unknown;
  price?: RawPrice;
  billing?: { actualCost?: MicroCost | null; calculatedCost?: MicroCost | null; reportedCost?: MicroCost | null };
  cost?: { value?: number; currency?: string };
  resultCount?: number | null;
  providerResponse?: { httpStatus?: number; error?: unknown };
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
  finishedAt?: string;
};
type Response = { httpStatus: number; body: Body };
type RunCache = { responses: Response[]; startedAt: string; finishedAt?: string; billingLookup?: Response; downloaded?: unknown };

function runDownload(output: unknown) {
  const envelope = output as { download_link?: unknown; data?: { download_link?: unknown } } | undefined;
  const link = envelope?.data?.download_link ?? envelope?.download_link;
  if (typeof link !== "string") return;
  const url = URL.parse(link);
  if (!url || url.origin !== "https://sfs.monid.ai" || url.username || url.password) throw new Error("Monid returned an unrecognized output file host.");
  return url;
}
export type Receipt = {
  runId: string | null; provider: string; endpoint: string; label: string;
  priceType: Price["type"]; priceAmount: number; flatFee: number | null;
  estimatedCostUsd: number; actualCostUsd: number | null;
  resultCount: number | null; startedAt: string; finishedAt: string | null;
  status: string; providerHttpStatus: number | null; cached: boolean;
  billingSource: string | null;
  input: Record<string, unknown>;
};

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, canonical(v)]));
  }
  return value;
}

export function cacheKey(provider: string, endpoint: string, input: unknown) {
  return createHash("sha256").update(JSON.stringify([provider, endpoint, canonical(input)])).digest("hex");
}
const cachePath = (key: string) => `data/monid-cache/${key}.json`;

function normalizePrice(price: RawPrice): Price {
  const usd = (value: Usd) => typeof value === "number" ? value : value.currency === "USD" ? value.value : NaN;
  return {
    type: price.type, amount: usd(price.amount), currency: price.currency ?? "USD",
    flatFee: price.flatFee == null ? null : usd(price.flatFee),
  };
}

export function inspectedInput(tool: Inspection, group: "body" | "queryParams", values: Record<string, unknown>) {
  const schema = tool.input?.[group] ?? tool.inputSchema;
  if (!schema?.properties) throw new Error(`Inspect omitted the ${group} schema for ${tool.endpoint}`);
  for (const [key, value] of Object.entries(values)) {
    const field = schema.properties[key];
    if (!field || (field.enum && !field.enum.includes(value))) {
      throw new Error(`Inspect does not accept ${key} for ${tool.endpoint}`);
    }
  }
  for (const required of schema.required ?? []) {
    if (!(required in values)) throw new Error(`Missing inspected input field ${required} for ${tool.endpoint}`);
  }
  return tool.input?.[group] ? { [group]: values } : values;
}

async function locked<T>(fn: () => Promise<T>) {
  const lockPath = storagePath("data/spend.lock");
  await mkdir(dirname(lockPath), { recursive: true });
  const lock = await open(lockPath, "wx").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "EEXIST") throw new Error("Monid request lock exists. Check any active proof process before clearing it.");
    throw error;
  });
  try {
    await lock.writeFile(String(process.pid));
    return await fn();
  } finally {
    await lock.close();
    await unlink(lockPath);
  }
}

function moneyStop(response: Response) {
  const { body, httpStatus } = response;
  if (body?.status === "BLOCKED") return "Monid returned BLOCKED";
  if (httpStatus === 402 || body?.providerResponse?.httpStatus === 402) return "Monid returned HTTP 402";
  const fields = body as (Body & { error?: unknown; message?: unknown }) | undefined;
  const details = JSON.stringify({
    error: fields?.error ?? body?.providerResponse?.error,
    message: fields?.message,
    body: httpStatus >= 400 || body?.status === "FAILED" ? body : undefined,
  });
  if (/insufficient[ _-]*(funds|balance|credit)|payment|billing required|out of credits/i.test(details)) {
    return "Monid returned a payment or balance error";
  }
}

function runCost(response: Response, allowReported = false) {
  const { body, httpStatus } = response;
  const fields = ["actualCost", "calculatedCost", "reportedCost"] as const;
  for (const field of fields) {
    if (field === "reportedCost" && !allowReported) break;
    const charge = body?.billing?.[field];
    const micros = charge && typeof charge === "object" && charge.unit === "MICRO_DOLLAR" && charge.currency === "USD" ? charge.value : charge;
    if (typeof micros === "number" && Number.isSafeInteger(micros) && micros >= 0) {
      return { micros, source: `billing.${field}` };
    }
  }
  if (body?.cost?.currency === "USD" && typeof body.cost.value === "number" && Number.isFinite(body.cost.value) && body.cost.value >= 0) {
    return { micros: Math.round(body.cost.value * 1_000_000), source: "cost.value" };
  }
  const providerStatus = body?.providerResponse?.httpStatus;
  if (body?.status === "BLOCKED" || body?.status === "FAILED" ||
      (providerStatus !== undefined && (providerStatus < 200 || providerStatus >= 300)) ||
      [400, 401, 402, 403, 404, 422, 429].includes(httpStatus)) return { micros: 0, source: "unbilled error" };
}

export class Monid {
  constructor(private readonly apiKey: string, private readonly fetcher = fetch, private readonly verifyWallet = false) {}

  private ceiling() {
    if (!this.verifyWallet) return cap;
    const limit = process.env.MONID_LEDGER_LIMIT_USD?.trim();
    if (!limit) return Number.POSITIVE_INFINITY;
    const micros = Math.round(Number(limit) * 1e6);
    if (!Number.isSafeInteger(micros) || micros < 0) throw new Error("The Monid spending limit is invalid.");
    return micros;
  }

  private async balance(ledger: Awaited<ReturnType<typeof readSpend>>) {
    const response = await this.request("/wallet/balance");
    const stop = moneyStop(response);
    if (stop) {
      ledger.stopped = stop;
      await saveSpend(ledger);
      throw new Error(stop);
    }
    if ([404, 405, 501].includes(response.httpStatus)) {
      const start = Number(process.env.MONID_START_BALANCE || NaN);
      if (Number.isFinite(start) && start >= 0) {
        const totals = spendTotals(ledger);
        return Math.floor(start * 1e6) - totals.actual - totals.pending;
      }
    }
    const balance = (response.body as Body & { balance?: { value?: number; currency?: string } })?.balance;
    if (response.httpStatus !== 200 || balance?.currency !== "USD" || typeof balance.value !== "number" || !Number.isFinite(balance.value)) {
      throw new Error(`Monid wallet balance could not be verified (HTTP ${response.httpStatus}).`);
    }
    console.log(`Monid balance: $${balance.value.toFixed(6)} USD`);
    return Math.floor(balance.value * 1e6) - spendTotals(ledger).pending;
  }

  async checkBudget(micros: number) {
    return locked(async () => {
      const ledger = await readSpend();
      assertBudget(ledger, micros, this.ceiling());
      const { actual, pending } = spendTotals(ledger);
      const available = await this.requireBalance(ledger, micros);
      return Math.min(available, this.ceiling() - actual - pending);
    });
  }

  private async requireBalance(ledger: Awaited<ReturnType<typeof readSpend>>, micros: number) {
    const balance = await this.balance(ledger);
    const reserve = process.env.MONID_ALLOW_RESERVE === "1" ? 0 : 150_000;
    const available = balance - reserve;
    if (available <= 0 || available < micros) throw new Error(reserve
      ? "The Monid wallet cannot cover this search while keeping the $0.15 reserve."
      : "The Monid wallet balance is insufficient for this search.");
    return available;
  }

  private async request(endpoint: string, input?: unknown): Promise<Response> {
    let response: Awaited<ReturnType<typeof fetch>>;
    try {
      response = await this.fetcher(`https://api.monid.ai/v1${endpoint}`, {
        method: input === undefined ? "GET" : "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: input === undefined ? undefined : JSON.stringify(input),
        signal: AbortSignal.timeout(45_000),
      });
    } catch (error) {
      const cause = (error as Error).cause as NodeJS.ErrnoException | undefined;
      throw new Error(`Monid network error on ${endpoint} (${cause?.code ?? (error as Error).name})`);
    }
    const raw = await response.text();
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      body = { error: /payment|insufficient (balance|credit|funds)/i.test(raw) ? "payment error" : "non-JSON response" };
    }
    return { httpStatus: response.status, body };
  }

  private async metadata<T>(endpoint: string, input: unknown, refresh = false): Promise<T> {
    return locked(async () => {
      const ledger = await readSpend();
      if (ledger.stopped) throw new Error(ledger.stopped);
      const file = cachePath(cacheKey("monid", endpoint, input));
      const cached = await readJson<Response>(file);
      const canReuse = !refresh && cached && cached.httpStatus !== 429 && cached.httpStatus < 500;
      if (this.verifyWallet && !canReuse) {
        assertBudget(ledger, 0, this.ceiling());
        await this.requireBalance(ledger, 0);
      }
      const response = canReuse ? cached : await this.request(endpoint, input);
      const stop = moneyStop(response);
      if (stop) {
        ledger.stopped = stop;
        await saveSpend(ledger);
      }
      if (!canReuse) await saveJson(file, response);
      if (stop) throw new Error(stop);
      if (response.httpStatus !== 200) throw new Error(`Monid ${endpoint} returned HTTP ${response.httpStatus}`);
      return response.body as T;
    });
  }

  async discover(query: string, limit = 5) {
    const result = await this.metadata<{ results: Endpoint[] }>("/discover", { query, limit });
    if (!Array.isArray(result.results)) throw new Error("Monid Discover omitted results");
    return result.results;
  }

  async inspect({ provider, endpoint }: Endpoint, refresh = false) {
    const tool = await this.metadata<Omit<Inspection, "price"> & { price: RawPrice }>("/inspect", { provider, endpoint }, refresh);
    return { ...tool, price: normalizePrice(tool.price) };
  }

  private async resolveOutput(state: RunCache, output: unknown, runId?: string) {
    if (state.downloaded !== undefined) return state.downloaded;
    let link = runDownload(output);
    if (!link) return output;
    for (let attempt = 0; attempt < 2; attempt++) {
      const reply = await this.fetcher(link, { redirect:"error", signal:AbortSignal.timeout(30_000) });
      if (reply.ok) {
        state.downloaded = await reply.json().catch(() => { throw new Error("Monid's result file was not JSON."); });
        return state.downloaded;
      }
      if (!runId || attempt || ![401,403,404,410].includes(reply.status)) break;
      const fresh = await this.request(`/runs/${encodeURIComponent(runId)}`);
      if (fresh.httpStatus !== 200) break;
      link = runDownload(fresh.body?.output);
      if (!link) return fresh.body?.output;
    }
    throw new Error("Amazon results were ready, but the Monid result file could not be opened.");
  }

  async run(tool: Inspection, input: Record<string, unknown>, expected: number,
    onReceipt: (receipt: Receipt) => void | Promise<void> = () => {},
    onProgress?: (run: { runId: string | null; status: string; resultCount: number }) => void | Promise<void>) {
    return locked(async () => {
      const ledger = await readSpend();
      if (ledger.stopped) throw new Error(ledger.stopped);
      const { provider, endpoint } = tool;
      const key = cacheKey(provider, endpoint, input);
      const file = cachePath(key);
      let state = await readJson<RunCache>(file);
      const cached = Boolean(state?.finishedAt);
      const estimated = estimate(tool.price, expected);
      if (!state) {
        if (ledger.runs[key]) throw new Error("A prior Monid request has unknown billing. Refusing to submit it again.");
        assertBudget(ledger, estimated, this.ceiling());
        if (this.verifyWallet) await this.requireBalance(ledger, estimated);
        reserve(ledger, key, estimated, this.ceiling());
        await saveSpend(ledger);
        state = { startedAt: new Date().toISOString(), responses: [] };
      }

      const record = async (response: Response) => {
        state.responses.push(response);
        const stop = moneyStop(response);
        const running = !stop && response.httpStatus >= 200 && response.httpStatus < 300 &&
          (response.httpStatus === 202 || ["READY", "RUNNING"].includes(response.body?.status ?? ""));
        if (!running) state.finishedAt = new Date().toISOString();
        if (stop) {
          ledger.stopped = stop;
          await saveSpend(ledger);
        }
        await saveJson(file, state);
        if (running) await onProgress?.({
          runId: response.body?.runId ?? state.responses[0]?.body?.runId ?? null,
          status: response.body?.status ?? "RUNNING", resultCount: response.body?.resultCount ?? 0,
        });
      };

      if (!state.responses.length) await record(await this.request("/run", { provider, endpoint, input }));
      const runId = state.responses[0].body?.runId;
      const deadline = Date.now() + 10 * 60_000;
      while (!state.finishedAt) {
        if (!runId || Date.now() >= deadline) throw new Error(`Monid polling could not finish for ${runId ?? "missing run ID"}`);
        await delay(5_000);
        const response = await this.request(`/runs/${encodeURIComponent(runId)}`);
        if (response.httpStatus >= 400 && !moneyStop(response)) {
          state.responses.push(response);
          await saveJson(file, state);
          if (response.httpStatus < 500 && response.httpStatus !== 429) {
            throw new Error(`Monid polling returned HTTP ${response.httpStatus} for ${runId}. Billing is still reserved.`);
          }
          continue;
        }
        await record(response);
      }

      const response = state.responses.at(-1)!;
      const body = response.body;
      let cost = runCost(response);
      if (!cost && runId && state.responses.length === 1 && !moneyStop(response)) {
        if (!state.billingLookup) {
          state.billingLookup = await this.request(`/runs/${encodeURIComponent(runId)}`);
          const stop = moneyStop(state.billingLookup);
          if (stop) {
            ledger.stopped = stop;
            await saveSpend(ledger);
          }
          await saveJson(file, state);
          if (stop) throw new Error(stop);
        }
        if (state.billingLookup.httpStatus === 200) cost = runCost(state.billingLookup);
      }
      cost ??= runCost(response, true);
      const actual = cost?.micros;
      if (ledger.runs[key] && actual !== undefined) {
        ledger.runs[key].actual = actual;
        ledger.runs[key].runId = runId;
        if (actual > ledger.runs[key].estimate) ledger.stopped = "Monid billed more than the inspected estimate. Fresh runs are paused.";
        await saveSpend(ledger);
      }
      const price = body?.price ? normalizePrice(body.price) : tool.price;
      const receipt: Receipt = {
        runId: body?.runId ?? runId ?? null, provider, endpoint, label: tool.providerName ?? provider,
        priceType: price.type, priceAmount: price.amount, flatFee: price.flatFee ?? null,
        estimatedCostUsd: dollars(estimated), actualCostUsd: actual === undefined ? null : dollars(actual),
        resultCount: body?.resultCount ?? (Array.isArray(body?.output) ? body.output.length : null),
        startedAt: body?.startedAt ?? state.responses[0].body?.createdAt ?? state.startedAt,
        finishedAt: body?.completedAt ?? body?.finishedAt ?? state.finishedAt,
        status: body?.status ?? "FAILED", providerHttpStatus: body?.providerResponse?.httpStatus ?? null,
        cached, input, billingSource: cost?.source ?? null,
      };
      await onReceipt(receipt);
      const stop = moneyStop(response);
      if (stop) throw new Error(stop);
      if (response.httpStatus !== 200 || receipt.status !== "COMPLETED" ||
          receipt.providerHttpStatus === null || receipt.providerHttpStatus < 200 || receipt.providerHttpStatus >= 300) {
        throw new Error(`Monid ${provider}/${endpoint} returned HTTP ${response.httpStatus}, status ${receipt.status}, provider HTTP ${receipt.providerHttpStatus ?? "missing"}`);
      }
      if (actual === undefined) throw new Error("Monid completed a run without verifiable billing");
      const needsDownload = state.downloaded === undefined;
      const output = await this.resolveOutput(state,body.output,runId);
      if (needsDownload && state.downloaded !== undefined) await saveJson(file,state);
      return { output, receipt };
    });
  }
}
