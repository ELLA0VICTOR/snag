import { beforeEach, expect, it, vi } from "vitest";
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

it("refuses insufficient wallet funds and removes the unused reservation", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(wallet(0.01));
  await expect(new Monid("fixture", fetcher, true).run(tool, input, 50)).rejects.toThrow("insufficient");
  expect(await readSpend()).toEqual({ runs: {}, stopped: "Monid wallet balance is insufficient for the planned live runs." });
  expect(requests(fetcher)).toEqual(["/v1/wallet/balance"]);
});

it("stops before any network request when the local cap is reached", async () => {
  await saveSpend({ runs: { prior: { estimate: 500_000, actual: 500_000 } } });
  const fetcher = vi.fn<typeof fetch>();
  const monid = new Monid("fixture", fetcher, true);
  await expect(monid.inspect(tool, true)).rejects.toThrow("spend guard");
  await expect(monid.run(tool, input, 50)).rejects.toThrow("spend guard");
  expect(fetcher).not.toHaveBeenCalled();
});
