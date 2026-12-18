"use client";
import { createContext, useContext } from "react";
import type { BoardData, CandidateData } from "../../lib/ui-composition";
import type { Pref } from "../../lib/rank";
import type { ProgressData, RankResult } from "../../lib/workspace-types";

export type Selection = { id: string; asin: string };
export type OpenState = {
  board?: BoardData; candidates?: CandidateData; rank?: RankResult; progress?: ProgressData; selection?: Selection;
  prefs: Record<string, Pref>; elapsed: number; question: string; busy: boolean; approved: boolean;
  newSpend: number; fromQuestion: string[];
  choices?: { category:string; instant:boolean }[];
  chooseCategory?: (category:string, instant:boolean) => void;
  setPref: (id: string, value: Pref) => void; openEvidence: (id: string, asin: string) => void;
  askFollowUp: (question: string) => void; loadEvidence: (asin?: string) => void;
  retry: () => void; cancel: () => void;
};
export const OpenStateContext = createContext<OpenState | undefined>(undefined);
export function useOpenState() {
  const value = useContext(OpenStateContext);
  if (!value) throw new Error("No Snag workspace");
  return value;
}
