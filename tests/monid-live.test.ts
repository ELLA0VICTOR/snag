import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Monid, cacheKey, type Inspection } from "../lib/monid";
import { readSpend, saveSpend } from "../lib/spend";

const files = vi.hoisted(() => new Map<string, unknown>());
vi.mock("../lib/spend", async importOriginal => ({
  ...await importOriginal<typeof import("../lib/spend")>(),
  readJson: async (path: string) => structuredClone(files.get(path)),
  saveJson: async (path: string, value: unknown) => { files.set(path, structuredClone(value)); },
  readSpend: async () => structuredClone(files.get("spend") ?? { runs: {} }),
  saveSpend: async (value: unknown) => { files.set("spend", structuredClone(value)); },
}));
vi.mock("node:fs/promises", async importOriginal => ({
  ...await importOriginal<typeof import("node:fs/promises")>(),
  mkdir: async () => {},
  open: async () => ({ writeFile: async () => {}, close: async () => {} }),
  unlink: async () => {},
}));
vi.mock("node:timers/promises", async importOriginal => ({
  ...await importOriginal<typeof import("node:timers/promises")>(),
  setTimeout: async () => {},
}));

const tool: Inspection = { provider: "apify", endpoint: "/reviews", price: { type: "PER_RESULT", amount: 0.0009 } };
const input = { asin: "B0C33CHG99" };
const wallet = (value: number) => Response.json({ balance: { value, currency: "USD" } });
const run = (status: string, extra: object = {}) => Response.json({ runId: "review-run", status, ...extra });
const requests = (fetcher: ReturnType<typeof vi.fn<typeof fetch>>) =>
  fetcher.mock.calls.map(([url]) => new URL(String(url)).pathname);

beforeEach(() => files.clear());
afterEach(() => vi.unstubAllEnvs());

it("checks the wallet before submitting and reports polled progress and authoritative billing", async () => {
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(wallet(0.8))
    .mockResolvedValueOnce(run("READY"))
    .mockResolvedValueOnce(run("RUNNING", { resultCount: 12 }))
    .mockResolvedValueOnce(run("COMPLETED", {
      resultCount: 48, output: [], providerResponse: { httpStatus: 200 },
      billing: { actualCost: { unit: "MICRO_DOLLAR", currency: "USD", value: 43_200 } },
    }));
  const onReceipt = vi.fn();
  const onProgress = vi.fn();
  await new Monid("fixture", fetcher, true).run(tool, input, 50, onReceipt, onProgress);
  expect(requests(fetcher)).toEqual(["/v1/wallet/balance", "/v1/run", "/v1/runs/review-run", "/v1/runs/review-run"]);
  expect(onProgress).toHaveBeenLastCalledWith({ runId: "review-run", status: "RUNNING", resultCount: 12 });
  expect(onReceipt).toHaveBeenCalledWith(expect.objectContaining({
    runId: "review-run", actualCostUsd: 0.0432, resultCount: 48, billingSource: "billing.actualCost",
  }));
  const ledger = await readSpend();
  expect(ledger.runs[cacheKey(tool.provider, tool.endpoint, input)]).toEqual({ estimate: 45_000, actual: 43_200, runId: "review-run" });
});

it("persists a polled BLOCKED status and stops later requests before touching the wallet", async () => {
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(wallet(0.8))
    .mockResolvedValueOnce(run("RUNNING"))
    .mockResolvedValueOnce(run("BLOCKED"));
  const monid = new Monid("fixture", fetcher, true);
  await expect(monid.run(tool, input, 50)).rejects.toThrow("BLOCKED");
  await expect(monid.run(tool, { asin: "B09FT58QQP" }, 50)).rejects.toThrow("BLOCKED");
  expect((await readSpend()).stopped).toBe("Monid returned BLOCKED");
  expect(requests(fetcher)).toEqual(["/v1/wallet/balance", "/v1/run", "/v1/runs/review-run"]);
});

it("protects the reserve without permanently stopping the wallet or saving an unused reservation", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(wallet(0.01));
  await expect(new Monid("fixture", fetcher, true).run(tool, input, 50)).rejects.toThrow("$0.15 reserve");
  expect(await readSpend()).toEqual({ runs: {} });
  expect(requests(fetcher)).toEqual(["/v1/wallet/balance"]);
});

it("stops before any network request when the local cap is reached", async () => {
  vi.stubEnv("MONID_LEDGER_LIMIT_USD", "0.50");
  await saveSpend({ runs: { prior: { estimate: 500_000, actual: 500_000 } } });
  const fetcher = vi.fn<typeof fetch>();
  const monid = new Monid("fixture", fetcher, true);
  await expect(monid.inspect(tool, true)).rejects.toThrow("spend guard");
  await expect(monid.run(tool, input, 50)).rejects.toThrow("spend guard");
  expect(fetcher).not.toHaveBeenCalled();
});

it("falls back to the starting balance only if the wallet endpoint is unsupported, including pending spend", async () => {
  vi.stubEnv("MONID_START_BALANCE","0.30");
  await saveSpend({ runs:{ actual:{ estimate:50_000,actual:50_000 }, pending:{ estimate:50_000 } } });
  const unsupported = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({}, { status:404 }));
  await expect(new Monid("fixture",unsupported,true).checkBudget(49_000)).resolves.toBe(50_000);
  await expect(new Monid("fixture",unsupported,true).checkBudget(51_000)).rejects.toThrow("reserve");
  const outage = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}, { status:503 }));
  await expect(new Monid("fixture",outage,true).checkBudget(0)).rejects.toThrow("could not be verified");
});

it("can use the reserve only with the explicit override", async () => {
  vi.stubEnv("MONID_ALLOW_RESERVE","1");
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(wallet(0.1));
  await expect(new Monid("fixture",fetcher,true).checkBudget(40_000)).resolves.toBe(100_000);
});

it("downloads a Monid result file, refreshes an expired link without resubmitting, and caches the result", async () => {
  const stale = "https://sfs.monid.ai/expired";
  const fresh = "https://sfs.monid.ai/fresh";
  const completed = (download_link: string) => run("COMPLETED",{
    providerResponse:{ httpStatus:200 },billing:{ actualCost:900 },output:{ data:{ download_link } },
  });
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(wallet(0.8)).mockResolvedValueOnce(completed(stale))
    .mockResolvedValueOnce(Response.json({}, { status:403 })).mockResolvedValueOnce(completed(fresh)).mockResolvedValueOnce(Response.json({ organic_results:[1] }));
  const monid = new Monid("fixture",fetcher,true);
  expect((await monid.run(tool,input,1)).output).toEqual({ organic_results:[1] });
  expect((await monid.run(tool,input,1)).receipt.cached).toBe(true);
  expect(requests(fetcher)).toEqual(["/v1/wallet/balance","/v1/run","/expired","/v1/runs/review-run","/fresh"]);
  expect(fetcher.mock.calls[4][1]?.headers).toBeUndefined();
});
