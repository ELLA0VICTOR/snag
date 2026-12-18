"use client";
import { createElement } from "react";
import { createLibrary, defineComponent, useRenderNode } from "@openuidev/react-lang";
import { z } from "zod";
import { CostPlan } from "../app/CostPlan";
import { ReadingProgress } from "../app/ReadingProgress";
import { Verdict } from "../app/Verdict";
import { RankBoard } from "../app/RankBoard";
import { ProblemMatrix } from "../app/ProblemMatrix";
import { Receipt } from "../app/Receipt";
import { FollowUps } from "../app/FollowUps";
import { Priorities } from "../app/Priorities";
import { CostMeter } from "../app/CostMeter";
import { EvidenceDrawer } from "../app/EvidenceDrawer";
import { ThemeFocus } from "../app/ThemeFocus";
import { QuoteWall } from "../app/QuoteWall";
import { ProductDossier } from "../app/ProductDossier";
import { PrioritiesRail } from "../app/PrioritiesRail";
import { Clarify } from "../app/Clarify";

function component(name: string, description: string, view: () => React.ReactNode) {
  return defineComponent({ name, description, props: z.object({}), component: () => createElement(view) });
}

const Plan = component("CostPlan", "Show the inspected review estimate and ask for approval.", CostPlan);
const Clarification = component("Clarify", "Ask for one product category and offer category cards.", Clarify);
const Progress = component("ReadingProgress", "Show the review fetch progress.", ReadingProgress);
const Decision = component("Verdict", "Lead with the local verdict and the reason.", Verdict);
const Ranking = component("RankBoard", "Show the locally ranked products.", RankBoard);
const Matrix = component("ProblemMatrix", "Show measured failure rates and evidence links.", ProblemMatrix);
const Receipts = component("Receipt", "Show the recorded Monid receipts.", Receipt);
const Suggestions = component("FollowUps", "Offer relevant questions about the evidence.", FollowUps);
const Preferences = component("Priorities", "Show local preferences for each issue.", Priorities);
const Spend = component("CostMeter", "Show the cost and sample size.", CostMeter);
const Evidence = component("EvidenceDrawer", "Show saved review excerpts and their receipts.", EvidenceDrawer);
const Quotes = component("QuoteWall", "Show the strongest saved critical quotes.", QuoteWall);
const Theme = defineComponent({ name: "ThemeFocus", description: "Compare one known theme ID.", props: z.object({ id: z.string() }),
  component: ({ props }) => createElement(ThemeFocus, props) });
const Dossier = defineComponent({ name: "ProductDossier", description: "Show the known product ASIN.", props: z.object({ asin: z.string() }),
  component: ({ props }) => createElement(ProductDossier, props) });
const Workspace = defineComponent({
  name: "Workspace", description: "Arrange answer components and the priorities rail.",
  props: z.object({
    sections: z.array(z.union([Plan.ref, Clarification.ref, Progress.ref, Decision.ref, Ranking.ref, Matrix.ref, Receipts.ref, Suggestions.ref, Evidence.ref, Quotes.ref, Theme.ref, Dossier.ref])),
    rail: z.array(z.union([Preferences.ref, Spend.ref])),
  }),
  component: ({ props }) => {
    const render = useRenderNode();
    const stream = createElement("div", { className: "grid min-w-0 gap-[18px]" }, render(props.sections));
    return props.rail.length ? createElement("div", { className: "grid items-start gap-7 rail:grid-cols-[minmax(0,1fr)_var(--spacing-rail)]" },
      stream, createElement(PrioritiesRail, null, render(props.rail))) : stream;
  },
});
export const v4Library = createLibrary({ root: "Workspace", components: [
  Workspace, Plan, Clarification, Progress, Decision, Ranking, Matrix, Receipts, Suggestions, Preferences, Spend, Evidence, Quotes, Theme, Dossier,
] });
