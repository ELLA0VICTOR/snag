import { config } from "dotenv";
import { Monid, cacheKey, inspectedInput, type Endpoint, type Inspection, type Receipt } from "../lib/monid.js";
import { dollars, estimate, readJson, readSpend, saveJson, spendTotals } from "../lib/spend.js";

config({ path: ".env.local", quiet: true });
const apiKey = process.env.MONID_API_KEY;
if (!apiKey) throw new Error("MONID_API_KEY is missing");
const monid = new Monid(apiKey);
const dir = "data/proof/source-check";
const baseline = 45_000;
const ceiling = 285_000;
const ninja = "B0CSZ7WBYW";
const original: Endpoint = { provider: "apify", endpoint: "/web_wanderer/amazon-reviews-extractor" };
const litescrape: Endpoint = { provider: "litescrape", endpoint: "/amazon/product" };
type Probe = Endpoint & { name: string; expected: number; input: Record<string, unknown> };

function quotedTool(tool: Inspection, input: Record<string, unknown>): Inspection {
  if (String(tool.price.type) !== "PER_UNIT_MATRIX") return tool;
  const maxCost = (input.body as Record<string, unknown> | undefined)?.max_cost_usd;
  if (typeof maxCost !== "number" || !Number.isFinite(maxCost) || maxCost <= 0 ||
      !tool.input?.body?.properties?.max_cost_usd) {
    throw new Error("The matrix price requires an inspected max_cost_usd quote limit");
  }
  return { ...tool, price: { type: "PER_CALL", amount: maxCost, currency: "USD" } };
}

function redact(output: unknown) {
  return JSON.stringify(output, null, 2).replaceAll(apiKey!, "[redacted]");
}

async function run(tool: Inspection, input: Record<string, unknown>, expected: number, name: string, raw = false) {
  const quoted = quotedTool(tool, input);
  const ledger = await readSpend();
  if (ledger.stopped) throw new Error(ledger.stopped);
  const { actual, pending } = spendTotals(ledger);
  const key = cacheKey(tool.provider, tool.endpoint, input);
  const path = `data/monid-cache/${key}.json`;
  const cached = await readJson<{ finishedAt?: string }>(path);
  const estimated = cached?.finishedAt || ledger.runs[key] ? 0 : estimate(quoted.price, expected);
  if (actual < baseline || actual - baseline + pending + estimated >= ceiling) {
    throw new Error(`Follow-up budget guard stopped at $${dollars(actual - baseline).toFixed(6)} spent plus $${dollars(pending).toFixed(6)} reserved and $${dollars(estimated).toFixed(6)} estimated.`);
  }
  let receipt: Receipt | undefined;
  try {
    return await monid.run(quoted, input, expected, result => { receipt = result; });
  } finally {
    const response = await readJson(path);
    if (response) {
      const evidence = { tool, input, receipt, response };
      await saveJson(`${dir}/${name}.json`, JSON.parse(redact(evidence)));
      console.log(redact(raw ? { input, receipt, response } : receipt ?? { name, input }));
    }
    const totals = spendTotals(await readSpend());
    console.log(`Follow-up Monid spend: $${dollars(totals.actual - baseline).toFixed(6)}.`);
  }
}

async function discover() {
  const tools = new Map<string, Endpoint>();
  const discovery: Record<string, Endpoint[]> = {};
  for (const query of ["amazon reviews", "amazon product reviews", "product reviews", "google shopping reviews"]) {
    const endpoints = await monid.discover(query, 20);
    discovery[query] = endpoints;
    for (const endpoint of endpoints) {
      if (/review/i.test(endpoint.endpoint) || (/amazon|(?:google|bing)\/.*(?:shopping|product)/i.test(endpoint.endpoint) && /review/i.test(endpoint.description ?? ""))) {
        tools.set(`${endpoint.provider} ${endpoint.endpoint}`, endpoint);
      }
    }
  }
  tools.set(`${litescrape.provider} ${litescrape.endpoint}`, litescrape);
  const inspections: Inspection[] = [];
  await saveJson(`${dir}/discovery.json`, discovery);
  for (const tool of tools.values()) {
    try {
      const inspected = await monid.inspect(tool);
      inspections.push(inspected);
      console.log(redact({ provider: inspected.provider, endpoint: inspected.endpoint, price: inspected.price, input: inspected.input ?? inspected.inputSchema }));
    } catch (error) {
      if (!/HTTP 404$/.test((error as Error).message)) throw error;
      console.log(`Inspect HTTP 404 for ${tool.provider} ${tool.endpoint}`);
    }
    await saveJson(`${dir}/inspections.json`, inspections);
  }
}

try {
  const [command, provider, endpoint, name, expected, ...parts] = process.argv.slice(2);
  if (command === "minimal") {
    const tool = await monid.inspect(original);
    const input = inspectedInput(tool, "body", { products: [ninja], limit: 1 });
    await run(tool, input, 30, "original-minimal", true);
  } else if (command === "discover") {
    await discover();
  } else if (command === "format") {
    const tool = await monid.inspect(original);
    const base = { limit: 1, region: "amazon.com" };
    await run(tool, inspectedInput(tool, "body", { ...base, products: [ninja] }), 30, "original-asin-region");
    await run(tool, inspectedInput(tool, "body", {
      ...base, products: [`https://www.amazon.com/dp/${ninja}`],
    }), 30, "original-url-region");
  } else if (command === "plan") {
    const probes = JSON.parse(process.env.SNAG_PROBES ?? "[]") as Probe[];
    for (const probe of probes) {
      if (!/^[a-z0-9-]+$/.test(probe.name)) throw new Error("Invalid probe name");
      const tool = await monid.inspect(probe);
      try {
        await run(tool, probe.input, probe.expected, probe.name);
      } catch (error) {
        if (!/provider HTTP (400|404|422|500|502|503)$/i.test((error as Error).message)) throw error;
        console.log((error as Error).message);
      }
    }
  } else if (command === "probe") {
    if (!provider || !endpoint || !name || !expected || !parts.length || !/^[a-z0-9-]+$/.test(name)) {
      throw new Error("Expected provider, endpoint, evidence name, estimated result count and inspected input JSON");
    }
    const tool = await monid.inspect({ provider, endpoint });
    await run(tool, JSON.parse(parts.join(" ")), Number(expected), name);
  } else throw new Error("Expected minimal, format, discover, plan or probe");
} catch (error) {
  console.error((error as Error).message.replaceAll(apiKey, "[redacted]"));
  process.exitCode = 1;
}
