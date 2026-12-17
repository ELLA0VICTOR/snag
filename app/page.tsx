"use client";

import { Renderer } from "@openuidev/react-lang";
import { useRef, useState, type FormEvent } from "react";
import {
  DrawerDataContext, ProgressDataContext, SnagActions, drawerLibrary, progressLibrary, snagLibrary,
  type DrawerData, type ProgressData,
} from "../components/snag-library";
import { rank, type Pref } from "../lib/rank";
import type { BoardData, CompositionEvent } from "../lib/ui-composition";

const exampleQuestion = "Which air fryer under $100?";
type Step = { question: string; sid?: string; view: "candidates" | "board" };
class HaltedError extends Error {}

async function readJson<T>(request: Promise<Response>): Promise<T> {
  const response = await request;
  const data = await response.json();
  if (!response.ok) {
    if (data.halted) throw new HaltedError(data.error);
    throw new Error(data.error || "The session data could not be loaded.");
  }
  return data as T;
}

export default function SnagPage() {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [recordedAt, setRecordedAt] = useState("");
  const [mode, setMode] = useState("recorded");
  const [category, setCategory] = useState("");
  const [program, setProgram] = useState("");
  const [stage, setStage] = useState<"start" | "candidates" | "board">("start");
  const [pending, setPending] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [evidence, setEvidence] = useState<DrawerData | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const detailTrigger = useRef<HTMLElement | null>(null);
  const retry = useRef<(() => Promise<void>) | null>(null);
  const working = useRef(false);
  const boards = useRef(new Map<string, Promise<BoardData>>());
  const latestQuestion = useRef("");
  const latestSid = useRef("");
  const [toolProvider] = useState(() => ({
    get_candidates: ({ sid }: Record<string, unknown>) => readJson(fetch(sessionUrl(sid, "candidates"))),
    get_board: ({ sid }: Record<string, unknown>) => getBoard(sid),
    rank: async ({ sid, ...values }: Record<string, unknown>) => {
      const board = await getBoard(sid);
      const prefs: Record<string, Pref> = {};
      for (const theme of board.themes) {
        const value = values[theme.id];
        if (value === "dealbreaker" || value === "annoying" || value === "dontcare") prefs[theme.id] = value;
      }
      return rank(board.products, board.stats, prefs);
    },
    fetch_evidence: async ({ sid, asin }: Record<string, unknown>) => {
      if (typeof sid !== "string") throw new Error("The recorded session is unavailable.");
      const fetchEvidence = async () => {
        await readJson(fetch(sessionUrl(sid, "evidence"), {
          method: "POST", body: typeof asin === "string" ? JSON.stringify({ asin }) : undefined,
        }));
        for (;;) {
          const state = await readJson<ProgressData>(fetch(sessionUrl(sid, "progress"), { cache: "no-store" }));
          setProgress(state);
          if (state.stage === "error") {
            if (state.halted) throw new HaltedError(state.error ?? "Monid stopped live calls.");
            throw new Error(state.error ?? "Evidence could not be collected. Try again.");
          }
          if (state.stage === "ready") break;
          await new Promise(resolve => setTimeout(resolve, 2_000));
        }
        boards.current.delete(sessionUrl(sid, "board"));
        retry.current = () => runComposition({ question: latestQuestion.current, sid, view: "board" });
        await retry.current();
      };
      await run(fetchEvidence);
      return { status: "ready" };
    },
  }));

  function sessionUrl(sid: unknown, route: string) {
    if (typeof sid !== "string") throw new Error("The recorded session is unavailable.");
    return `/api/session/${encodeURIComponent(sid)}/${route}`;
  }

  function getBoard(sid: unknown) {
    const url = sessionUrl(sid, "board");
    const cached = boards.current.get(url);
    if (cached) return cached;
    const promise = readJson<BoardData>(fetch(url)).catch(error => {
      boards.current.delete(url);
      throw error;
    });
    boards.current.set(url, promise);
    return promise;
  }

  async function run(work: () => Promise<void>) {
    if (working.current) return;
    working.current = true;
    retry.current = work;
    setError("");
    setPending(true);
    setRetrying(false);
    try {
      await work();
    } catch (error) {
      if (error instanceof HaltedError) retry.current = null;
      setError(error instanceof Error && error.message !== "Failed to fetch" ? error.message : "The layout could not be loaded. Try again.");
    } finally {
      working.current = false;
      setPending(false);
      setRetrying(false);
    }
  }

  async function runComposition(step: Step) {
    const response = await fetch("/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sid: step.sid || latestSid.current || undefined, view: step.view,
        fixture: new URLSearchParams(window.location.search).get("fixture") || undefined,
        messages: [{ role: "user", content: step.question }] }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      if (data.halted) throw new HaltedError(data.error);
      throw new Error(data.error || "The layout service is unavailable. Try again.");
    }
    latestSid.current = response.headers.get("x-snag-session") ?? "";
    setMode(response.headers.get("x-snag-mode") ?? "recorded");
    setCategory(response.headers.get("x-snag-category") ?? "");
    const reader = response.body?.getReader();
    if (!reader) throw new Error("No layout was received. Try again.");
    const decoder = new TextDecoder();
    let buffer = "";
    let next = "";
    let complete = false;
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line) as CompositionEvent;
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "retrying") setRetrying(true);
        if (event.type === "delta") {
          next += event.text;
          setStage(step.view === "board" ? "board" : "candidates");
          setProgram(next);
          setRecordedAt(response.headers.get("x-snag-demo-recorded-at") ?? "");
        }
        if (event.type === "done") complete = true;
      }
      if (done) break;
    }
    if (!complete || !next) throw new Error("The layout was incomplete. Try again.");
  }

  function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || working.current) return;
    latestQuestion.current = trimmed;
    latestSid.current = "";
    setAsked(trimmed);
    setProgress(null);
    setProgram("");
    setStage("start");
    void run(() => runComposition({ question: trimmed, view: "candidates" }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    ask(question);
  }

  function openEvidence(board: BoardData, themeId: string, asin: string) {
    detailTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setEvidence({ board, themeId, asin });
    const drawer = dialog.current;
    drawer?.showModal();
    drawer?.querySelector("button")?.focus();
  }

  return <>
    <header className="site-header"><div className="site-width header-inner">
      <a href="/" className="wordmark" aria-label="Snag home"><span aria-hidden="true">↗</span>Snag<span className="wordmark-dot">.</span></a>
      <div className="demo-tag"><span aria-hidden="true" />{mode === "live" ? "Live evidence" : mode === "fixture" ? "Situation fixture" : "Recorded demo"}</div>
    </div></header>
    <main className="site-width">
      <section className={"introduction " + (stage === "board" ? "compact" : "")}>
        <h1>{stage === "board" ? (category ? category[0].toUpperCase() + category.slice(1) : "Product") + " comparison" : <>See how products fail<span>.</span></>}</h1>
        <p>{stage === "board" ? asked : "Compare the complaints behind the star ratings."}</p>
        {stage !== "board" && <form className="ask-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="question">Ask a shopping question</label>
          <input id="question" value={question} maxLength={2000} onChange={event => setQuestion(event.target.value)}
            placeholder={exampleQuestion} />
          <button className="primary" disabled={pending || !question.trim()}>Ask <span aria-hidden="true">↗</span></button>
        </form>}
        {!asked && <button className="example" onClick={() => { setQuestion(exampleQuestion); ask(exampleQuestion); }}>{exampleQuestion} <span aria-hidden="true">↗</span></button>}
        {recordedAt && <p className="recorded">Demo data recorded {new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(recordedAt))}</p>}
      </section>
      {error && <div className="error-banner" role="alert"><p>{error}</p>
        {retry.current && <button onClick={() => { if (retry.current) void run(retry.current); }} disabled={pending}>Try again</button>}</div>}
      {pending && progress && <ProgressDataContext.Provider value={progress}>
        <Renderer library={progressLibrary} response="root = FetchProgress()" />
      </ProgressDataContext.Provider>}
      {pending && <p className="loading" role="status">{retrying ? "Gemini is busy. Retrying the layout…" : "Preparing your comparison…"}</p>}
      {program && <SnagActions.Provider value={{
        pending, openEvidence,
        moreEvidence: asin => { void toolProvider.fetch_evidence({ sid: latestSid.current, asin }); },
        searchAgain: () => {
          setProgram(""); setStage("start"); setQuestion(""); setAsked(""); setProgress(null);
          requestAnimationFrame(() => document.getElementById("question")?.focus());
        },
      }}>
        <Renderer key={stage} library={snagLibrary} response={program} isStreaming={pending && stage === "board"} toolProvider={toolProvider}
          onError={errors => {
            if (errors.some(item => item.severity !== "warning" && ["query", "runtime", "parser", "render"].includes(item.source))) {
              setError("Part of the comparison could not load. Try again.");
            }
          }} />
      </SnagActions.Provider>}
    </main>
    <dialog className="drawer" ref={dialog} aria-labelledby="evidence-title" onKeyDown={event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.currentTarget.close();
      }
    }} onClose={() => {
      setEvidence(null);
      detailTrigger.current?.focus();
    }} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="drawer-content">
        <button type="button" className="close" autoFocus aria-label="Close evidence" onClick={() => dialog.current?.close()}>×</button>
        {evidence && <DrawerDataContext.Provider value={evidence}>
          <Renderer library={drawerLibrary} response="root = EvidenceDrawer()" />
        </DrawerDataContext.Provider>}
      </div>
    </dialog>
  </>;
}
