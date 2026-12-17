import { config } from "dotenv";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomInt } from "node:crypto";
import { Monid, cacheKey, inspectedInput, type Inspection, type Receipt } from "../lib/monid.js";
import { GeminiLabeler, type EvidenceTheme } from "../lib/label.js";
import { computeRates, type Label, type Product, type Review, type ThemeStat } from "../lib/rates.js";
import { rank, type Pref } from "../lib/rank.js";
import { cap, dollars, readJson, readSpend, saveJson, spendTotals } from "../lib/spend.js";
import { axessoReviewInput, axessoReviewsTool, candidates, criticalReviews } from "./amazon.js";

config({ path: ".env.local", quiet: true });

async function inspectTools(monid: Monid, inspections: Inspection[]) {
  const reviews = await monid.discover("amazon product reviews", 20);
  const search = await monid.discover("amazon product search", 20);
  const targets = [
    [axessoReviewsTool.provider, axessoReviewsTool.endpoint],
    ["serpapi", "/amazon/search"],
  ];
  for (const [provider, endpoint] of targets) {
    const match = [...reviews, ...search].find(result => result.provider === provider && result.endpoint === endpoint);
    if (!match) throw new Error(`Discover omitted ${provider} ${endpoint}`);
    const tool = await monid.inspect(match);
    if (tool.endpoint === axessoReviewsTool.endpoint) {
      tool.providerName = axessoReviewsTool.label;
      console.log(`${tool.providerName}, $${tool.price.amount.toFixed(4)} per review`);
    }
    inspections.push(tool);
    console.log(JSON.stringify({ provider: tool.provider, endpoint: tool.endpoint, inputSchema: tool.inputSchema ?? tool.input, price: tool.price }, null, 2));
  }
}

const labelCheckPath = "data/proof/label-check.md";
const reportPath = "data/proof/REPORT.md";
const categories = [
  { query: "air fryer", slug: "airfryer" },
  { query: "robot vacuums", slug: "robot-vacuums" },
  { query: "wireless earbuds", slug: "wireless-earbuds" },
];
type Category = typeof categories[number];
type Ranking = ReturnType<typeof rank>;
type Session = {
  sid: string; query: string; category: string; budgetUsd: number; createdAt: string;
  products: Product[]; reviews: Record<string, Review>; labels: Label[]; themes: EvidenceTheme[]; stats: ThemeStat[];
  receipts: Receipt[]; inspections: Inspection[]; criticalCounts: Record<string, number>;
  rankings?: { annoying: Ranking; dealbreaker: Ranking; themeId: string };
  audit?: { sample: string[]; right: number | null; batchSize: number };
  gemini?: { model: string; rateLimits: number; failedBatches: string[][] };
  totalMonidSpendUsd?: number;
};
const sessions: Session[] = [];
const inspections: Inspection[] = [];
const notes: string[] = [];
let gemini: GeminiLabeler | undefined;
const sessionPath = (slug: string) => `data/sessions/demo-${slug}.json`;
const usd = (value: number | null) => value === null ? "unknown" : `$${value.toFixed(6)}`;
const markdown = (value: string) => value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

function record(session: Session, receipt: Receipt) {
  session.receipts.push(receipt);
  console.log(`${receipt.label} ${receipt.endpoint} ${receipt.runId ?? ""} ${receipt.status}, ${receipt.resultCount ?? "unknown"} billed results, ${usd(receipt.actualCostUsd)} (${receipt.billingSource ?? "no billing"}${receipt.cached ? ", cached" : ""})`);
}

async function collect(monid: Monid, category: Category) {
  const [reviewsTool, searchTool] = inspections;
  const sid = `demo-${category.slug}`;
  const prior = await readJson<Session>(sessionPath(category.slug));
  const session: Session = {
    sid, query: category.query, category: category.query, budgetUsd: 100,
    createdAt: prior?.createdAt ?? new Date().toISOString(),
    products: [], reviews: {}, labels: [], themes: [], stats: [], receipts: [],
    inspections, criticalCounts: {},
  };
  sessions.push(session);
  const receipt = (runReceipt: Receipt) => record(session, runReceipt);
  const run = await monid.run(searchTool, inspectedInput(searchTool, "queryParams", {
    k: category.query, amazon_domain: "amazon.com",
  }), 1, receipt);
  session.products = candidates(run.output, category.query);
  for (const product of session.products) {
    session.criticalCounts[product.asin] = 0;
    console.log(`${product.asin} ${product.title} $${product.priceUsd?.toFixed(2)} ${product.stars} stars ${product.ratingsTotal} ratings`);
  }
  if (session.products.length < 3) {
    notes.push(`${category.query} search returned only ${session.products.length} eligible products.`);
    return session;
  }

  for (const product of session.products) {
    const input = axessoReviewInput(reviewsTool, product.asin);
    let reviewRun;
    try {
      reviewRun = await monid.run(reviewsTool, input, axessoReviewsTool.expectedResults, receipt);
    } catch (error) {
      if (!/provider HTTP 404$/.test((error as Error).message)) throw error;
      notes.push(`Axesso returned provider HTTP 404 for ${product.asin}.`);
      continue;
    }
    const result = criticalReviews(reviewRun.output, product.asin, reviewRun.receipt.runId);
    product.ratingHistogram = result.histogram;
    for (const row of result.reviews) {
      const id = `${product.asin}-${row.id}`;
      session.reviews[id] = { ...row, id };
    }
    session.criticalCounts[product.asin] = result.reviews.length;
    console.log(`${product.asin}: ${result.reviews.length} unique critical reviews; run cost ${usd(reviewRun.receipt.actualCostUsd)}`);
  }
  return session;
}

async function audit(session: Session) {
  const batchSize = 10;
  const key = cacheKey("snag", "hand-check", { sid: session.sid, batchSize, labels: session.labels });
  const marker = `<!-- audit ${key} -->`;
  const existing = await readFile(labelCheckPath, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return "# Gemini label hand check\n";
  });
  const current = existing.includes(marker) ? existing.split(marker)[1].split("<!-- audit ")[0] : "";
  const stored = [...current.matchAll(/^\d+\. \x60([A-Za-z0-9_-]+)\x60 — \*\*(RIGHT|WRONG|PENDING)\*\*/gm)];
  const all = Object.keys(session.reviews);
  const sample = stored.map(match => match[1]);
  while (sample.length < 20 && all.length > 0) {
    const id = all.splice(randomInt(all.length), 1)[0];
    if (!sample.includes(id)) sample.push(id);
  }

  if (!current) {
    const lines = [marker, `## ${session.category}, batches of ${batchSize}\n`,
      "Uniform random sample of 20 unique reviews. Judge the full label set against the review and theme definitions.\n",
      ...session.themes.map(theme => `- \`${theme.id}\` — ${theme.description} Example: “${theme.example.quote}”`), ""];
    const labels = new Map(session.labels.map(label => [label.reviewId, label.themeIds]));
    for (const [index, id] of sample.entries()) {
      const review = session.reviews[id];
      const label = labels.get(id);
      lines.push(`${index + 1}. \`${id}\` — **PENDING** — ${label === undefined ? "(unlabeled)" : label.join(", ") || "(no themes)"}`,
        `   > ${markdown(review.title)} (${review.rating} stars, ${review.asin})`,
        `   > ${markdown(review.text)}`, "");
    }
    await mkdir("data/proof", { recursive: true });
    await writeFile(labelCheckPath, existing.trimEnd() + "\n\n" + lines.join("\n") + "\n");
  }
  const complete = stored.length === 20 && stored.every(match => match[2] !== "PENDING");
  session.audit = { sample, batchSize, right: complete ? stored.filter(match => match[2] === "RIGHT").length : null };
  return session.audit;
}

function rankings(session: Session) {
  const prefs: Record<string, Pref> = Object.fromEntries(session.themes.map(theme => [theme.id, "annoying"]));
  const annoying = rank(session.products, session.stats, prefs);
  const topStats = session.stats.filter(stat => stat.asin === annoying.order[0]).sort((a, b) =>
    b.ratePer100 - a.ratePer100 || b.mentions - a.mentions || a.themeId.localeCompare(b.themeId));
  const themeId = topStats[0].themeId;
  const dealbreaker = rank(session.products, session.stats, { ...prefs, [themeId]: "dealbreaker" });
  console.log("All annoying", annoying.order.join(" > "), annoying.verdict);
  console.log(`Dealbreaker (${themeId})`, dealbreaker.order.join(" > "), dealbreaker.verdict);
  return { annoying, dealbreaker, themeId };
}

function ratesTable(session: Session) {
  const fields = ["Theme", ...session.products.map(product => product.asin)];
  return [
    `| ${fields.join(" | ")} |`, `| ${fields.map(() => "---").join(" | ")} |`,
    ...session.themes.filter(theme => theme.id !== "other").map(theme => {
      const values = session.products.map(product =>
        session.stats.find(stat => stat.asin === product.asin && stat.themeId === theme.id)?.ratePer100.toFixed(1) ?? "—");
      return `| ${markdown(theme.label)} | ${values.join(" | ")} |`;
    }),
  ].join("\n");
}

async function runProof(monid: Monid, geminiKey: string) {
  await inspectTools(monid, inspections);
  let toggleRetryUsed = false;
  for (const category of categories) {
    if (toggleRetryUsed && category.slug !== "wireless-earbuds") continue;
    const session = await collect(monid, category);
    if (session.products.length < 3 || Object.values(session.criticalCounts).some(count => count < 40)) {
      if (session.products.length === 3) {
        notes.push(`${category.query} missed the review-volume gate on the five-page Axesso request.`);
      }
      if (toggleRetryUsed) return "fail";
      continue;
    }
    if (!gemini) {
      gemini = new GeminiLabeler(geminiKey);
      await gemini.selectModel();
    }
    const reviews = Object.values(session.reviews);
    session.themes = await gemini.taxonomy(session.products.map(product => product.asin), reviews);
    session.labels = await gemini.label(session.themes, reviews);
    const check = await audit(session);
    if (check.right === null) return "audit";
    if (check.right < 16 || session.labels.length !== reviews.length) return "fail";
    session.stats = computeRates(session.products, session.themes, reviews, session.labels);
    console.log(ratesTable(session));
    session.rankings = rankings(session);
    if (session.rankings.annoying.order[0] !== session.rankings.dealbreaker.order[0]) return "pass";
    if (toggleRetryUsed || category.slug === "wireless-earbuds") return "fail";
    toggleRetryUsed = true;
    notes.push(`${category.query} did not change the top product. Tried wireless earbuds once for the toggle check.`);
  }
  return "fail";
}

async function finish(result: string, failure?: string) {
  const totals = spendTotals(await readSpend());
  const session = sessions.at(-1);
  const changed = session?.rankings && session.rankings.annoying.order[0] !== session.rankings.dealbreaker.order[0];
  const pass = result === "pass" && totals.actual < cap && totals.pending === 0;
  const reviewCounts = sessions.filter(item => item.products.length).map(item => `${item.category} (${Object.entries(item.criticalCounts).map(([asin, count]) => `${asin} ${count}`).join(", ")})`);
  const lines = [pass ? "PASS" : "FAIL", "", "## Proof checks", "",
    `1. Unique critical reviews, target 40 each. ${reviewCounts.join(". ") || "No products measured"}.`,
    `2. Hand-checked labels, target 16/20. ${session?.audit?.right == null ? "0 of 20 judged. A label accuracy score is unavailable." : `${session.audit.right}/20 correct.`}`,
    `3. Top product changed. ${changed === undefined ? "Unmeasured." : changed ? "Yes." : "No."}`,
    `4. Total Monid spend. ${usd(dollars(totals.actual))}${totals.pending ? ` plus ${usd(dollars(totals.pending))} in unresolved estimates` : ""}.\n`,
    "## Categories and products",
    ...sessions.flatMap(item => ["", `### ${item.category}`, "",
      ...item.products.map(product => `- ${product.title} — ${product.asin}, $${product.priceUsd?.toFixed(2)}, ${product.stars} stars, ${product.ratingsTotal?.toLocaleString("en-US")} ratings.`),
      ...(item.products.length ? [] : ["The search returned zero eligible products."])]),
    "\n## Themes and estimated rates per 100 reviews\n",
    session?.stats.length ? ratesTable(session) : "No rates computed.",
  ];
  if (session?.rankings) {
    const { annoying, dealbreaker, themeId } = session.rankings;
    const verdict = ({ verdict }: Ranking) => [verdict.kind, verdict.asin, `(${verdict.reason})`].filter(Boolean).join(" ");
    lines.push("", `- All annoying. ${annoying.order.join(" → ")}. ${verdict(annoying)}.`,
      `- Dealbreaker for \`${themeId}\`. ${dealbreaker.order.join(" → ")}. ${verdict(dealbreaker)}.`);
  }
  lines.push("\n## Monid tools and inspected fields\n", "- Monid `POST /v1/discover` accepts `query`, `limit`. `POST /v1/inspect` accepts `provider`, `endpoint`. `POST /v1/run` accepts `provider`, `endpoint`, `input`. `GET /v1/runs/{runId}` takes the run ID in the path.");
  for (const tool of inspections) {
    const input = tool.input ?? { inputSchema: tool.inputSchema };
    const fields = Object.entries(input).map(([group, schema]) => typeof schema === "string"
      ? `\`${group}\` = \`${schema}\``
      : `\`${group}\` → ${Object.keys(schema?.properties ?? {}).map(key => `\`${key}\``).join(", ")}`);
    lines.push(`- \`${tool.provider} ${tool.endpoint}\`. ${fields.join(". ")}. ${usd(tool.price.amount)} ${tool.price.type === "PER_CALL" ? "per call" : `per result plus ${usd(tool.price.flatFee ?? 0)} flat`}.`);
  }
  lines.push("\n## Gemini\n",
    `${gemini?.model || "No model used."} ${gemini?.rateLimits ?? 0} HTTP 429s observed.`,
    "\n## Differences from snag.md\n",
    "- Axesso accepts `body.input` with `asin`, `domainCode`, `maxPages`, `sortBy`, and `filterByStar`. Rates use its `reviewSummary` histogram.",
  );
  const reportedOnly = sessions.flatMap(item => item.receipts).filter(receipt => receipt.billingSource === "billing.reportedCost");
  if (reportedOnly.length) lines.push(`- ${reportedOnly.length} receipt(s) exposed only \`billing.reportedCost\`. The budget ledger counts that reported amount.`);
  if (sessions.flatMap(item => item.receipts).some(receipt => receipt.billingSource === "cost.value")) {
    lines.push("- The live run-details endpoint returned the charge as `cost.value` in USD.");
  }
  if (sessions.length > 1 || notes.length || failure || result === "audit") {
    lines.push("\n## Attempt notes\n");
    for (const attempt of sessions.slice(0, -1)) {
      lines.push(`- ${attempt.category}: ${Object.entries(attempt.criticalCounts).map(([asin, count]) => `${asin} ${count}`).join(", ") || "no counts"}.`);
    }
    lines.push(...notes.map(note => `- ${note}`));
    if (failure) lines.push(`- ${failure}`);
    if (result === "audit") lines.push("- The random sample is ready for manual judgment in `data/proof/label-check.md`.");
  }
  if (gemini?.failedBatches.length) lines.push(`\nGemini left ${gemini.failedBatches.flat().length} reviews unlabeled after exhausting retries.`);
  if (session && gemini) session.gemini = { model: gemini.model, rateLimits: gemini.rateLimits, failedBatches: gemini.failedBatches };
  for (const attempt of sessions) {
    attempt.totalMonidSpendUsd = dollars(totals.actual);
    const slug = categories.find(category => category.query === attempt.query)!.slug;
    await saveJson(sessionPath(slug), attempt);
  }
  await mkdir("data/proof", { recursive: true });
  await writeFile(reportPath, lines.join("\n") + "\n");
  if (!sessions.some(item => item.audit)) {
    const unavailable = "# Gemini label hand check\n\n0 of 20 reviews judged. The proof did not reach labeling.\n";
    await writeFile(labelCheckPath, unavailable, { flag: "wx" }).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "EEXIST") throw error;
    });
  }
  console.log(`\n${lines[0]} — ${reportPath}`);
  process.exitCode = pass ? 0 : result === "audit" ? 2 : 1;
}

const key = process.env.MONID_API_KEY;
const geminiKey = process.env.GEMINI_API_KEY;
let result = "fail";
let failure: string | undefined;
try {
  if (!key) throw new Error("MONID_API_KEY is missing from .env.local");
  if (!geminiKey) throw new Error("GEMINI_API_KEY is missing from .env.local");
  result = await runProof(new Monid(key), geminiKey);
} catch (error) {
  failure = (error as Error).message;
  for (const secret of [key, geminiKey]) if (secret) failure = failure.replaceAll(secret, "[redacted]");
  console.error(failure);
}
await finish(result, failure);
