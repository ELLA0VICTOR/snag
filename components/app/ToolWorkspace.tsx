"use client";
import { Renderer } from "@openuidev/react-lang";
import { LayoutGroup, motion } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { useRouter } from "next/navigation";
import { useLayoutEffect } from "react";
import { duration, ease } from "../../lib/motion";
import { appHref, preferenceHref, productName } from "../../lib/presentation";
import { drawerProgram, readingProgram } from "../../lib/openui-v4";
import type { WorkspaceInitial } from "../../lib/workspace-types";
import { v4Library } from "../openui/registry";
import { AppBar } from "./AppBar";
import { Drawer } from "./Drawer";
import { EmptyState } from "./EmptyState";
import { OpenStateContext } from "./state";
import { Stream } from "./Stream";
import { useToolWorkspace } from "./useToolWorkspace";

export function ToolWorkspace({ initial }: { initial: WorkspaceInitial }) {
  const router = useRouter();
  const state = useToolWorkspace(initial);
  const reduced = useClientMotion();
  const active = Boolean(state.question);
  const raw = state.raw && state.program;
  useLayoutEffect(() => {
    if (!state.raw || !state.program) return;
    const frame = requestAnimationFrame(() => {
      performance.mark("snag-layout-rendered");
      if (performance.getEntriesByName("snag-layout-received").length) performance.measure("snag-layout-to-render", "snag-layout-received", "snag-layout-rendered");
    });
    return () => cancelAnimationFrame(frame);
  }, [state.program,state.raw]);

  const start = (value: string) => {
    if (initial.demoMode && /amazon\.com\/dp\/B0FZF445YL\b/i.test(value)) router.push(appHref(value,{ s: "single-plan" }));
    else state.search(value);
  };
  const useSearch = (value: string) => state.board ? state.followUp(value) : start(value);
  const history = state.approved && state.progress ? readingProgram : undefined;
  return <LayoutGroup>
    <AppBar active={active} newSearch={state.reset} onSearch={useSearch} followUps={Boolean(state.board)} share={state.board ? () => { void state.share(); } : undefined}/>
    <motion.main initial={reduced ? false : { y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ duration: reduced ? 0 : duration.route, ease: ease.out }} className="mx-auto min-h-svh max-w-workspace px-page pt-[100px] pb-[120px] max-sm:px-[14px] max-sm:pt-[84px] max-sm:pb-[100px]"
      data-model={state.usage?.model} data-http-429={state.usage?.http429}>
      <p className="sr-only" aria-live="polite">{state.status || (state.winner ? productName(state.winner) + " is ranked first." : "")}</p>
      {!active ? <EmptyState recent={state.recent} onSearch={start} reopen={item => router.push(preferenceHref(appHref(item.question,{ sid:item.sid }),item.prefs))}/>
        : <OpenStateContext.Provider value={{ board: state.board, candidates: state.candidates, prefs: state.prefs, rank: state.result?.ranking, elapsed: state.result?.elapsed ?? 0,
          question: state.question, busy: state.pending, approved: state.approved, selection: state.selection, progress: state.progress,
          newSpend: state.newSpend, fromQuestion: state.fromQuestion, cancel: state.reset, retry: state.retry ?? (() => state.collect()), setPref: state.updatePref, askFollowUp: state.followUp, loadEvidence: state.collect,
          choices:state.choices, chooseCategory:(category,instant) => state.search(category,false,instant),
          openEvidence: (id,asin) => state.setSelection({id,asin}) }}>
          <Stream question={state.asked} program={history && !state.board ? "" : state.program} history={history}
            pending={state.pending} retrying={state.retrying} error={state.error} retry={state.retry} raw={Boolean(raw)} inspect={() => state.setInspecting(true)}
            notice={state.notice} simpler={state.simpler}/>
          <Drawer evidence={Boolean(state.selection)} onClose={() => { state.setSelection(undefined); state.setInspecting(false); }}>
            {state.selection ? <div className="h-full [&>*]:h-full"><Renderer library={v4Library} response={drawerProgram}/></div> : state.inspecting && raw
              ? <div className="space-y-4"><h2 id="drawer-title" className="pr-8 text-2xl">What the model wrote</h2>
                <p className="text-sm text-body">OpenUI Lang · {state.usage?.model}</p>
                <ol className="grid gap-1 font-mono text-xs text-secondary">{state.program.split("\n").map((line,i) => <li key={i} className="grid grid-cols-[2ch_minmax(0,1fr)] gap-3"><span className="text-body">{i+1}</span><code className="whitespace-pre-wrap wrap-anywhere">{line}</code></li>)}</ol>
              </div> : null}
          </Drawer>
        </OpenStateContext.Provider>}
    </motion.main>
  </LayoutGroup>;
}
