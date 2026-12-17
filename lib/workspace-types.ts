import type { BoardData, CandidateData } from "./ui-composition";
import type { Pref, rank } from "./rank";

export type ProgressData = {
  stage: string; reviewsRead: Record<string, number>; costUsd: number; error?: string; halted?: boolean;
  activeRun?: { asin: string; runId: string | null; status: string; resultCount: number };
  products?: { asin: string; title: string }[];
  failedAsin?: string; elapsedMs?: number;
  simplerLayout?: boolean;
};
export type SavedSearch = { sid: string; question: string; date: string; winner: string; prefs: Record<string, Pref>; dealbreakers?: string[] };
export type Preview = { board: BoardData; candidates: CandidateData; variant: string; priority: Record<string, Pref> };
export type WorkspaceInitial = { question: string; prefs: Record<string, Pref>; preview?: Preview; recent: SavedSearch[]; missingSession?: boolean; demoMode?: boolean };
export type RankResult = ReturnType<typeof rank>;
