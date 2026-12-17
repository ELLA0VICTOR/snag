"use client";

import { createContext, useContext } from "react";
import { action, createLibrary, defineComponent, reactive, useRenderNode, useStateField, useTriggerAction } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { sectionDescriptions, type BoardData, type CandidateData } from "../lib/ui-composition";
import {
  CandidateCardsView, CompareTwoView, CostPlanView, EvidenceView, FailureListView, FailureView, PreferenceControl,
  ProductTile, ProgressView, RankedProductsView, ReceiptsView, ThinNoticeView, VerdictView, type Ranking,
} from "./snag-views";

export const SnagActions = createContext({
  pending: false,
  openEvidence: (_board: BoardData, _themeId: string, _asin: string) => {},
  moreEvidence: (_asin: string) => {},
  searchAgain: () => {},
});
export type ProgressData = Parameters<typeof ProgressView>[0]["progress"];
export type DrawerData = Parameters<typeof EvidenceView>[0];
export const ProgressDataContext = createContext<ProgressData | null>(null);
export const DrawerDataContext = createContext<DrawerData | null>(null);
const queryObject = <T,>() => z.record(z.string(), z.unknown()).nullable() as unknown as z.ZodType<T | null>;
const boardProp = queryObject<BoardData>();
const candidateProp = queryObject<CandidateData>();
const rankingProp = queryObject<Ranking>();
const preference = () => reactive(z.enum(["dealbreaker", "annoying", "dontcare"]));
const loading = <p className="loading" role="status">Loading saved review data…</p>;

const PreferenceToggle = defineComponent({
  name: "PrefToggle", description: "Bind a preference to a reactive variable.",
  props: z.object({ label: z.string(), value: preference() }),
  component: ({ props }) => {
    const field = useStateField(props.label, props.value);
    return <PreferenceControl label={props.label} value={field.value ?? "annoying"} setValue={field.setValue} />;
  },
});

const FailureRow = defineComponent({
  name: "FailureRow", description: "Read one failure and its product rates from the board.",
  props: z.object({ themeId: z.string(), board: boardProp, pref: preference() }),
  component: ({ props }) => {
    const field = useStateField(props.themeId, props.pref);
    const { openEvidence } = useContext(SnagActions);
    const { board, themeId } = props;
    const theme = board?.themes.find(item => item.id === themeId);
    if (!theme || !board) return null;
    return <FailureView board={board} themeId={themeId} openEvidence={(id, asin) => openEvidence(board, id, asin)}>
      <PreferenceControl label={theme.label} value={field.value ?? "annoying"} setValue={field.setValue} />
    </FailureView>;
  },
});

const FailureList = defineComponent({
  name: "FailureList", description: sectionDescriptions.FailureList,
  props: z.object({ board: boardProp, rows: z.array(FailureRow.ref) }),
  component: ({ props }) => {
    const render = useRenderNode();
    return props.board ? <FailureListView board={props.board}>{render(props.rows)}</FailureListView> : loading;
  },
});

const CandidateCards = defineComponent({
  name: "CandidateCards", description: sectionDescriptions.CandidateCards,
  props: z.object({ data: candidateProp }),
  component: ({ props }) => props.data ? <CandidateCardsView data={props.data} /> : loading,
});

const CostPlan = defineComponent({
  name: "CostPlan", description: sectionDescriptions.CostPlan,
  props: z.object({ data: candidateProp, run: action() }),
  component: ({ props }) => {
    const { pending } = useContext(SnagActions);
    const trigger = useTriggerAction();
    return props.data ? <CostPlanView data={props.data} pending={pending}
      fetchEvidence={() => { void trigger("Fetch evidence", undefined, props.run); }} /> : null;
  },
});

const RankedProducts = defineComponent({
  name: "RankedProducts", description: sectionDescriptions.RankedProducts,
  props: z.object({ board: boardProp, rank: rankingProp }),
  component: ({ props }) => props.board && props.rank
    ? <RankedProductsView board={props.board} ranking={props.rank} /> : loading,
});

const VerdictCard = defineComponent({
  name: "VerdictCard", description: sectionDescriptions.VerdictCard,
  props: z.object({ rank: rankingProp, board: boardProp }),
  component: ({ props }) => {
    const controls = useContext(SnagActions);
    return props.board && props.rank ? <VerdictView board={props.board} ranking={props.rank} {...controls} /> : null;
  },
});

const ReceiptsPanel = defineComponent({
  name: "ReceiptsPanel", description: sectionDescriptions.ReceiptsPanel,
  props: z.object({ board: boardProp }),
  component: ({ props }) => props.board ? <ReceiptsView board={props.board} /> : null,
});

const ProductCard = defineComponent({
  name: "ProductCard", description: "Display a product from the board by ASIN.",
  props: z.object({ asin: z.string(), board: boardProp, rank: rankingProp }),
  component: ({ props }) => {
    const { asin, board, rank } = props;
    const product = board?.products.find(item => item.asin === asin);
    return product && board ? <ProductTile product={product} products={board.products} board={board} ranking={rank ?? undefined}
      position={rank?.order.includes(asin) ? rank.order.indexOf(asin) + 1 : undefined} /> : null;
  },
});

const EvidenceDrawer = defineComponent({
  name: "EvidenceDrawer", description: "Read the saved reviews and source receipts for a theme and product.",
  props: z.object({}),
  component: () => {
    const evidence = useContext(DrawerDataContext);
    return evidence ? <EvidenceView {...evidence} /> : null;
  },
});

const FetchProgress = defineComponent({
  name: "FetchProgress", description: "Show the current run status, reviews read, and cost.",
  props: z.object({}),
  component: () => {
    const progress = useContext(ProgressDataContext);
    return progress ? <ProgressView progress={progress} /> : null;
  },
});

const ThinNotice = defineComponent({
  name: "ThinNotice", description: "Show the sample size for a product with thin evidence.",
  props: z.object({ asin: z.string(), board: boardProp }),
  component: ({ props }) => props.board ? <ThinNoticeView asin={props.asin} board={props.board} /> : null,
});

const CompareTwo = defineComponent({
  name: "CompareTwo", description: "Compare two products on selected dealbreakers.",
  props: z.object({ asinA: z.string(), asinB: z.string(), board: boardProp, rank: rankingProp }),
  component: ({ props }) => props.board && props.rank ? <CompareTwoView asins={[props.asinA, props.asinB]}
    board={props.board} ranking={props.rank} /> : null,
});

const Stack = defineComponent({
  name: "Stack", description: "Lay out the shopping sections vertically.",
  props: z.object({ sections: z.array(z.union([
    CandidateCards.ref, CostPlan.ref, VerdictCard.ref, RankedProducts.ref, FailureList.ref, ReceiptsPanel.ref,
    ProductCard.ref, EvidenceDrawer.ref, FetchProgress.ref, ThinNotice.ref, CompareTwo.ref, PreferenceToggle.ref,
  ])) }),
  component: ({ props }) => {
    const render = useRenderNode();
    return <div className="view-stack">{render(props.sections)}</div>;
  },
});

export const snagLibrary = createLibrary({ root: "Stack", components: [
  Stack, CandidateCards, CostPlan, VerdictCard, RankedProducts, FailureList, FailureRow, ReceiptsPanel,
  ProductCard, PreferenceToggle, EvidenceDrawer, FetchProgress, ThinNotice, CompareTwo,
] });
export const progressLibrary = createLibrary({ root: "FetchProgress", components: [FetchProgress] });
export const drawerLibrary = createLibrary({ root: "EvidenceDrawer", components: [EvidenceDrawer] });
