"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { answerProgram, programsFor, type ViewV4 } from "../../lib/openui-v4";
import { appHref, preferenceHref, productName } from "../../lib/presentation";
import { rank, type Pref } from "../../lib/rank";
import type { BoardData, CandidateData, CompositionUsage, SavedNotice } from "../../lib/ui-composition";
import { readLayout, readPayload, RequestError, sessionUrl, waitForPoll } from "../../lib/workspace-client";
import type { ProgressData, SavedSearch, WorkspaceInitial } from "../../lib/workspace-types";
import type { Selection } from "./state";

const key = "snag-recent-v4";
const fallbackPlan = programsFor("candidates")[0];
const progressPreview = (initial: WorkspaceInitial, error: boolean): ProgressData | undefined => {
  if (!initial.preview) return;
  const { board } = initial.preview;
  const [done, failed] = board.products;
  return { stage: "fetching", costUsd: 0,
    reviewsRead: Object.fromEntries(board.products.map(product => [product.asin, product === done ? board.reviewsRead[product.asin] : 0])),
    failedAsin: error ? failed?.asin : undefined, error: error ? "Couldn't reach Amazon" : undefined };
};

export function useToolWorkspace(initial: WorkspaceInitial) {
  const preview = initial.preview;
  const simulated = preview?.variant === "error" || preview?.variant === "progress";
  const planPreview = preview?.variant === "plan" || preview?.variant === "single-plan";
  const tour = preview?.variant === "tour";
  const hasSavedBoard = Boolean(preview && !simulated && !tour && !planPreview);
  const [question,setQuestion] = useState(initial.question);
  const [asked,setAsked] = useState(initial.question);
  const [candidates,setCandidates] = useState<CandidateData | undefined>(preview?.candidates);
  const [board,setBoard] = useState<BoardData | undefined>(hasSavedBoard ? preview?.board : undefined);
  const [prefs,setPrefs] = useState(initial.prefs);
  const [progress,setProgress] = useState<ProgressData | undefined>(simulated ? progressPreview(initial,preview?.variant === "error") : undefined);
  const [program,setProgram] = useState(hasSavedBoard ? answerProgram() : tour || simulated || planPreview ? fallbackPlan : "");
  const [raw,setRaw] = useState(false);
  const [usage,setUsage] = useState<CompositionUsage>();
  const [notice,setNotice] = useState<SavedNotice>();
  const [choices,setChoices] = useState<{ category:string; instant:boolean }[]>([]);
  const [selection,setSelection] = useState<Selection>();
  const [inspecting,setInspecting] = useState(false);
  const [pending,setPending] = useState(false);
  const [retrying,setRetrying] = useState(false);
  const [approved,setApproved] = useState(Boolean(simulated));
  const [error,setError] = useState<string | undefined>(initial.missingSession ? "This saved comparison is unavailable on this device." : undefined);
  const [status,setStatus] = useState("");
  const [recent,setRecent] = useState(initial.recent);
  const sid = useRef(preview?.board.sid ?? "");
  const operation = useRef<AbortController | null>(null);
  const retry = useRef<(() => void) | undefined>(undefined);
  const tourStarted = useRef(false);
  const fromQuestion = /quietest|small apartment/i.test(question) ? ["loud-operation"] : [];

  const result = useMemo(() => {
    if (!board) return;
    const start = performance.now();
    const ranking = rank(board.products,board.stats,prefs);
    return { ranking, elapsed: performance.now() - start };
  }, [board,prefs]);
  const winner = board?.products.find(product => product.asin === result?.ranking.order[0]);

  function run(task: (signal: AbortSignal) => Promise<void>) {
    operation.current?.abort();
    const controller = new AbortController();
    operation.current = controller;
    setPending(true); setRetrying(false); setError(undefined);
    retry.current = () => run(task);
    void task(controller.signal).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof RequestError && error.halted) retry.current = undefined;
      setError(error instanceof Error ? error.message : "The comparison could not load.");
    }).finally(() => {
      if (operation.current !== controller) return;
      operation.current = null;
      setPending(false); setRetrying(false);
    });
  }

  async function compose(value: string, view: ViewV4, signal: AbortSignal, savedOnly = false, preferSaved = false) {
    const layout = await readLayout(value,view,sid.current,signal,() => setRetrying(true),savedOnly,preferSaved);
    signal.throwIfAborted();
    sid.current = layout.sid;
    return layout;
  }

  function accept(layout: Awaited<ReturnType<typeof compose>>) {
    setRaw(!["template","saved"].includes(layout.usage.model));
    setUsage(layout.usage);
    if (layout.notice) setNotice(layout.notice);
    setChoices(layout.choices ?? []);
    setProgram(layout.program);
    if (programsFor("board").includes(layout.program)) {
      try { localStorage.setItem(key + ":layout:" + layout.sid,JSON.stringify(layout)); } catch {}
    }
    performance.mark("snag-layout-received");
  }

  async function applySaved(layout: Awaited<ReturnType<typeof compose>>, signal: AbortSignal) {
    if (layout.sid) {
      const saved = await readPayload<BoardData>(fetch(sessionUrl(layout.sid,"board"),{ signal }));
      setBoard(saved);
    } else setBoard(undefined);
    setProgress(current => current ? { ...current, stage:"ready", error:undefined, failedAsin:undefined } : undefined);
    setCandidates(undefined);
    setApproved(false);
    accept(layout);
  }

  function search(value: string, initialLoad = false, preferSaved = false) {
    const normalized = value.trim();
    if (!normalized) return;
    if (!initialLoad) {
      sid.current = "";
      const next: Record<string, Pref> = /quietest|small apartment/i.test(normalized) ? { "loud-operation": "dealbreaker" } : {};
      setPrefs(next);
      history.replaceState(null,"",preferenceHref(appHref(normalized),next));
    }
    setQuestion(normalized); setAsked(normalized); setApproved(false); setBoard(undefined); setCandidates(undefined);
    setSelection(undefined); setProgress(undefined); setProgram(""); setRaw(false); setUsage(undefined); setNotice(undefined); setChoices([]);
    run(async signal => {
      const layout = await compose(normalized,"candidates",signal,false,preferSaved);
      if (layout.notice) { await applySaved(layout,signal); return; }
      if (layout.choices) { accept(layout); return; }
      const data = await readPayload<CandidateData>(fetch(sessionUrl(layout.sid,"candidates"),{ signal }));
      setCandidates(data);
      accept(layout);
    });
  }

  function collect(extraAsin?: string) {
    if (!sid.current || !candidates) return;
    const local = preview?.board.sid === sid.current ? preview : undefined;
    setApproved(true); setSelection(undefined); setProgram(""); setRaw(false);
    run(async signal => {
      const started = performance.now();
      const id = sid.current;
      if (local) {
        setProgress({ stage: "ready", reviewsRead: local.board.reviewsRead, costUsd: 0, elapsedMs: performance.now() - started });
        setBoard(local.board);
        if (!tour) { setProgram(answerProgram()); return; }
        try { accept(await compose(question,"board",signal)); }
        catch (error) {
          if (signal.aborted) throw error;
          setProgram(answerProgram());
        }
        return;
      }
      try {
        await readPayload(fetch(sessionUrl(id,"evidence"), { method: "POST", signal, body: extraAsin ? JSON.stringify({ asin: extraAsin }) : undefined }));
      } catch (error) {
        if (signal.aborted || !(error instanceof RequestError)) throw error;
        await applySaved(await compose(question,"candidates",signal,true),signal);
        return;
      }
      let activeAsin: string | undefined;
      for (;;) {
        const value = await readPayload<ProgressData>(fetch(sessionUrl(id,"progress"),{ signal, cache: "no-store" }));
        activeAsin = value.activeRun?.asin ?? activeAsin;
        setProgress({ ...value, failedAsin: value.stage === "error" && !value.halted ? activeAsin : undefined, elapsedMs: performance.now() - started });
        if (value.stage === "ready") break;
        if (value.stage === "error") {
          await applySaved(await compose(question,"candidates",signal,true),signal);
          return;
        }
        await waitForPoll(signal);
      }
      const loadBoard = async (layoutSignal: AbortSignal) => {
        const [data,layout] = await Promise.all([
          readPayload<BoardData>(fetch(sessionUrl(id,"board"),{ signal: layoutSignal })),
          compose(question,"board",layoutSignal),
        ]);
        layoutSignal.throwIfAborted();
        setBoard(data); accept(layout);
      };
      retry.current = () => run(loadBoard);
      await loadBoard(signal);
    });
  }

  function followUp(value: string) {
    if (!board || pending) return;
    setAsked(value); setRaw(false); setProgram("");
    run(async signal => accept(await compose(value,"followup",signal)));
  }

  function updatePref(id: string, value: Pref) {
    if (!board?.themes.some(theme => theme.id === id)) return;
    const next = { ...prefs, [id]: value };
    history.replaceState(null,"",preferenceHref(location.href,next));
    setPrefs(next);
  }

  function reset() {
    operation.current?.abort(); operation.current = null; retry.current = undefined; sid.current = "";
    setQuestion(""); setAsked(""); setCandidates(undefined); setBoard(undefined); setProgress(undefined); setProgram("");
    setSelection(undefined); setInspecting(false); setApproved(false); setRaw(false); setPending(false); setError(undefined); setPrefs({}); setNotice(undefined); setUsage(undefined);
    history.replaceState(null,"","/app");
  }

  async function share() {
    const url = new URL(location.href);
    if (board && !url.searchParams.has("s")) url.searchParams.set("sid",board.sid);
    try { await navigator.clipboard.writeText(url.href); setStatus("Link copied"); }
    catch { setStatus("Copy the address from your browser"); }
  }

  useEffect(() => {
    try {
      setRecent(mergeRecent(JSON.parse(localStorage.getItem(key) ?? "[]"), initial.recent));
      if (hasSavedBoard) {
        const saved = JSON.parse(localStorage.getItem(key + ":layout:" + sid.current) ?? "null");
        if (saved && programsFor("board").includes(saved.program)) accept(saved);
      }
    } catch {}
    const focus = (event: KeyboardEvent) => {
      if (event.key === "/" && !document.querySelector("dialog[open]") && !(event.target instanceof HTMLElement && event.target.closest("input,textarea,[contenteditable]"))) {
        event.preventDefault();
        document.querySelector<HTMLInputElement>("[data-search-input]")?.focus();
      }
    };
    addEventListener("keydown",focus);
    if (initial.question && !preview && !initial.missingSession) search(initial.question,true);
    return () => { operation.current?.abort(); removeEventListener("keydown",focus); };
    // The URL is read on entry. Follow-ups and priority changes are local to the mounted workspace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!tour || tourStarted.current) return;
    const timer = window.setTimeout(() => { tourStarted.current = true; collect(); },900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour]);

  useEffect(() => {
    if (!board || !winner || board.sid.startsWith("fixture-")) return;
    const item = { sid: board.sid, question, date: board.recordedAt, winner: productName(winner), prefs,
      dealbreakers: board.themes.filter(theme => prefs[theme.id] === "dealbreaker").map(theme => theme.label) };
    setRecent(previous => {
      const next = mergeRecent([item],previous);
      try { localStorage.setItem(key,JSON.stringify(next)); } catch {}
      return next;
    });
  }, [board,winner,question,prefs]);

  return { question, asked, candidates, board, prefs, progress, program, raw, usage, selection, inspecting, pending, approved, retrying, error, status, recent, result, fromQuestion, winner, notice,choices,
    simpler: usage?.model === "template" || board?.simplerLayout,
    search, collect, followUp, updatePref, reset, share, setSelection, setInspecting, retry: retry.current,
    newSpend: progress?.costUsd ?? board?.costUsd ?? candidates?.plan.costUsd ?? 0,
  };
}

function mergeRecent(first: SavedSearch[], second: SavedSearch[]) {
  const merged = new Map<string,SavedSearch>();
  for (const item of [...first,...second]) if (!merged.has(item.sid)) merged.set(item.sid,item);
  return [...merged.values()].slice(0,5);
}
