import { config } from "dotenv";
import { readFile, writeFile } from "node:fs/promises";
import { randomInt } from "node:crypto";
import { GeminiLabeler, type EvidenceTheme } from "../lib/label.js";
import { computeRates, type Label, type Product, type Review } from "../lib/rates.js";
import { rank } from "../lib/rank.js";
import type { Receipt } from "../lib/monid.js";
import { readJson, saveJson } from "../lib/spend.js";
import { axessoReviewsTool } from "./amazon.js";

const proofDir = "data/proof/source-check";
const sessionPath = "data/sessions/demo-airfryer-axesso.json";
const auditPath = proofDir + "/label-check-airfryer-v2.md";
const previousAudit = proofDir + "/label-check-airfryer-partial.md";
const sid = "demo-airfryer-axesso";
type Corpus = {
  query: string; category: string; products: Product[]; reviews: Record<string, Review>;
  criticalCounts: Record<string, number>; receipts: Receipt[];
};
type Session = Corpus & {
  sid: string; themes: EvidenceTheme[]; labels: Label[]; unlabeledReviewIds: string[];
  gemini: ReturnType<GeminiLabeler["report"]>;
  reviewSource: typeof axessoReviewsTool;
};

const auditRows = /^(\d+)\. \x60([^\x60]+)\x60 — \*\*(RIGHT|WRONG|PENDING)\*\* — ([^\r\n]+)/gm;

function displayTags(tags: string[] | undefined) {
  return tags === undefined ? "(unlabeled)" : tags.join(", ") || "(no themes)";
}

const definitions = [
  ["stops-working", "Stops working", "The appliance or an essential powered part fails, loses power, shuts down unexpectedly or cannot start.", "B0FZF445YL/R67SM1W5OEL11", "now it won't turn on"],
  ["unsafe-heat-or-smoke", "Unsafe heat or smoke", "The fryer visibly smokes, shorts, scorches its surroundings, overheats dangerously or keeps heating despite a stop or open drawer.", "B0FZF445YL/R29VSXDVQ9G2US", "Smoke poured from the air fryer"],
  ["lingering-chemical-odor", "Lingering chemical odor", "A strong, persistent plastic or chemical odor, fumes or taste comes from using the fryer, including without visible smoke.", "B0C33CHG99/R9HF6Z8GZ0TZ5", "The smell of chemicals from new use never stopped."],
  ["poor-cooking", "Uneven or slow cooking", "Food actually cooks unevenly, too slowly, inadequately or without crisping, apart from a stated temperature calibration problem alone.", "B0FZF445YL/R34EWTRI3RKUHQ", "Took a long time to cook everything"],
  ["temperature-problems", "Temperature problems", "Actual heat differs from the requested setting, repeatedly burns food despite suitable settings, or the available temperature range cannot support an intended function.", "B0FZF445YL/RBH7BRJ7TKEAN", "Max temperature of 390 when set at 450"],
  ["loud-operation", "Loud operation", "The unit is uncomfortably loud, vibrates, rattles or makes a disruptive abnormal sound while powered.", "B0FZF445YL/R2C8V4DNGX6R97", "Very loud at start up"],
  ["physical-wear-or-breakage", "Physical wear or breakage", "Physical materials or non-electrical parts chip, peel, rust, loosen or break in normal use, apart from documented transit damage.", "B0FZF445YL/R1EYC1HK55JLQN", "the Teflon is coming off"],
  ["basket-and-tray-design", "Basket and tray problems", "The basket, drawer or tray jams, is awkward to clean or use, lacks the needed capacity, or fails to keep food securely in place.", "B0C33CHG99/R11SG15JRJ7KD8", "the basket keeps getting jammed"],
  ["awkward-controls", "Awkward controls", "The working controls or presets are awkward, intermittently unresponsive, reset settings or lack a needed direct control such as fan speed.", "B0FZF445YL/R2ME2GHH0H03G0", "You have to press the face buttons multiple times for it to react."],
  ["missing-promised-contents", "Missing promised contents", "The box lacks a stated included part, booklet or cooking chart that the buyer checked for.", "B0CSZ7WBYW/R7FYR3MWJNNBI", "Did not receive either chef-inspired 20 recipe book or cooking charts."],
  ["other", "Other product problem", "The reviewer experienced a concrete product shortcoming outside the named themes, such as the unit taking up too much counter space.", "B0C33CHG99/RYWI1L4HQS4E2", "Too big-heavy for me."],
] as const;

async function writeAudit(session: Session) {
  const existing = await readFile(auditPath, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return "";
  });
  const priorJudgments = [...existing.matchAll(auditRows)];
  const previous = await readFile(previousAudit, "utf8");
  const excluded = new Set([...previous.matchAll(/^\d+\. \x60([^\x60]+)\x60/gm)].map(match => match[1]));
  if (excluded.size !== 20) throw new Error("Expected 20 IDs in the old audit");
  for (const theme of session.themes) excluded.add(theme.example.reviewId);
  const pool = Object.keys(session.reviews).filter(id => !excluded.has(id));
  const sample = priorJudgments.length === 20 ? priorJudgments.map(row => row[2])
    : Array.from({ length: 20 }, () => pool.splice(randomInt(pool.length), 1)[0]);
  const labels = new Map(session.labels.map(label => [label.reviewId, label.themeIds]));
  const clean = (line: string) => line.replace(/\s+/g, " ").trim();
  const lines = [
    "# Air-fryer relabeling hand check", "",
    "Uniform random sample of 20 reviews after excluding the previous 20 and the taxonomy examples. The full tag set is judged against the definitions. An unlabeled review counts as wrong.", "",
    ...session.themes.map(theme => "- " + theme.id + " — " + theme.description + " Example: “" + theme.example.quote + "”"), "",
  ];
  for (const [index, id] of sample.entries()) {
    const review = session.reviews[id];
    const renderedTags = displayTags(labels.get(id));
    const previous = priorJudgments[index];
    const saved = previous?.[2] === id && previous[4].split(" — ", 1)[0] === renderedTags;
    lines.push(
      `${index + 1}. \`${id}\` — **${saved ? previous[3] : "PENDING"}** — ${saved ? previous[4] : renderedTags}`,
      "   > " + clean(review.title) + " (" + review.rating + " stars, " + review.asin + ")",
      "   > " + clean(review.text), "",
    );
  }
  await writeFile(auditPath, lines.join("\n"));
}

async function label() {
  const corpus = await readJson<Corpus>(proofDir + "/counts-airfryer.json");
  if (!corpus || Object.keys(corpus.reviews).length !== 149 || corpus.products.length !== 3 ||
      corpus.products.some(product => product.ratingHistogram === null)) {
    throw new Error("Expected 149 saved Axesso reviews and three rating histograms");
  }
  const themes: EvidenceTheme[] = definitions.map(([id, label, description, reviewId, quote]) => {
    const review = corpus.reviews[reviewId];
    if (!review || !(review.title + "\n" + review.text).includes(quote)) throw new Error("Unverified example for " + id);
    return { id, label, description, example: { reviewId, quote } };
  });
  const reviews = Object.fromEntries(Object.entries(corpus.reviews).map(([id, review]) => [id, { ...review, id }]));
  const groups = corpus.products.map(product => Object.values(reviews).filter(review => review.asin === product.asin));
  const ordered = Array.from({ length: Math.max(...groups.map(group => group.length)) }, (_, index) =>
    groups.flatMap(group => group[index] ? [group[index]] : [])).flat();
  config({ path: ".env.local", quiet: true });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");
  const gemini = new GeminiLabeler(apiKey);
  await gemini.selectModel();
  const labels = await gemini.label(themes, ordered);
  const labeledIds = new Set(labels.map(label => label.reviewId));
  const session: Session = {
    ...corpus, sid, reviews, themes, labels, reviewSource: axessoReviewsTool,
    unlabeledReviewIds: Object.keys(reviews).filter(id => !labeledIds.has(id)),
    receipts: corpus.receipts.filter(receipt => receipt.endpoint === axessoReviewsTool.endpoint).map(receipt =>
      ({ ...receipt, label: axessoReviewsTool.label })),
    gemini: gemini.report(),
  };
  await saveJson(sessionPath, session);
  await writeAudit(session);
  console.log(JSON.stringify({ model: session.gemini.model, labeled: labels.length, unlabeled: session.unlabeledReviewIds.length,
    http503: session.gemini.http503, http429: session.gemini.http429, auditPath }, null, 2));
}

async function finalize() {
  const session = await readJson<Session>(sessionPath);
  if (!session) throw new Error("The labeling run must finish before ranking");
  const audit = await readFile(auditPath, "utf8");
  const judged = [...audit.matchAll(auditRows)].filter(row => row[3] !== "PENDING");
  const previous = await readFile(previousAudit, "utf8");
  const oldIds = new Set([...previous.matchAll(/^\d+\. \x60([^\x60]+)\x60/gm)].map(match => match[1]));
  const labels = new Map(session.labels.map(label => [label.reviewId, label.themeIds]));
  if (judged.length !== 20 || new Set(judged.map(match => match[2])).size !== 20 ||
      judged.some(match => !session.reviews[match[2]] || oldIds.has(match[2]) ||
        match[4].split(" — ", 1)[0] !== displayTags(labels.get(match[2])))) {
    throw new Error("The new sample needs 20 distinct judgments");
  }
  const right = judged.filter(match => match[3] === "RIGHT").length;
  const assessment = { path: auditPath, right, total: 20, sample: judged.map(match => match[2]) };
  if (right < 16) {
    await saveJson(sessionPath, { ...session, reviewSource: axessoReviewsTool, audit: assessment, proof: "FAIL" });
    console.log(JSON.stringify({ proof: "FAIL", audit: assessment, reason: "audit below threshold" }, null, 2));
    return;
  }
  const stats = computeRates(session.products, session.themes, Object.values(session.reviews), session.labels);
  const annoying = rank(session.products, stats, {});
  const top = annoying.order[0];
  const highest = stats.filter(stat => stat.asin === top).sort((a, b) =>
    b.ratePer100 - a.ratePer100 || b.mentions - a.mentions || a.themeId.localeCompare(b.themeId))[0];
  const dealbreaker = rank(session.products, stats, { [highest.themeId]: "dealbreaker" });
  const proof = session.unlabeledReviewIds.length === 0 && top !== dealbreaker.order[0] ? "PASS" : "FAIL";
  await saveJson(sessionPath, {
    ...session, reviewSource: axessoReviewsTool, audit: assessment, stats, proof,
    rankings: { annoying, dealbreaker, themeId: highest.themeId },
  });
  console.table(session.themes.filter(theme => theme.id !== "other").map(theme => Object.fromEntries([
    ["theme", theme.label],
    ...session.products.map(product => [product.asin, stats.find(stat => stat.asin === product.asin && stat.themeId === theme.id)?.ratePer100]),
  ])));
  console.log(JSON.stringify({ proof, correct: right, unlabeled: session.unlabeledReviewIds.length,
    dealbreakerTheme: highest.themeId, before: annoying, after: dealbreaker }, null, 2));
}

await (process.argv.slice(2).includes("finalize") ? finalize() : label()).catch(error => {
  console.error((error as Error).message);
  process.exitCode = 1;
});
