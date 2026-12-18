"use client";
import { Renderer } from "@openuidev/react-lang";
import { v4Library } from "../openui/registry";
import { Skeleton } from "../ui/Skeleton";
import { Button } from "../ui/Button";
import { visibleQuestion } from "../../lib/presentation";
import { programsFor } from "../../lib/openui-v4";
import type { SavedNotice } from "../../lib/ui-composition";
import { WorkspaceNotice } from "./WorkspaceNotice";

const plan = programsFor("candidates")[0];

export function Stream({ question, program, raw, pending, error, retry, inspect, history, retrying, notice, simpler }: {
  question: string; program: string; raw: boolean; pending: boolean; error?: string; retry?: () => void;
  inspect: () => void; history?: string; retrying: boolean;
  notice?: SavedNotice; simpler?: boolean;
}) {
  return <div className="grid min-w-0 gap-[18px]" data-testid="snag-stream">
    <div className="flex justify-end rail:pr-[368px]">
      <p className="max-w-[min(560px,90%)] min-w-0 rounded-[22px_22px_6px_22px] border border-hairline bg-panel px-[18px] py-[13px] text-base leading-[1.45] wrap-anywhere"><span className="mb-1 block font-mono text-[11px] text-body uppercase">You</span>{visibleQuestion(question)}</p>
    </div>
    <WorkspaceNotice notice={notice} simpler={simpler}/>
    {history && <div className="rail:mr-[368px]"><Renderer library={v4Library} response={history}/></div>}
    {error && <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-coral/30 bg-card p-4 text-sm text-coral" role="alert">
      <p>{error}</p>{retry && <Button tone="dark" size="small" onClick={retry}>Try again</Button>}</div>}
    {program && <div className={program === plan ? "rail:mr-[368px]" : undefined}>
      <Renderer key={program} library={v4Library} response={program} isStreaming={false}/>
    </div>}
    {pending && <div className="rail:mr-[368px]"><Skeleton message={history ? "Sorting reviews..." : retrying ? "Preparing your comparison…" : "Finding products…"}/></div>}
    {raw && !pending && <button className="w-fit font-mono text-xs text-secondary underline decoration-line underline-offset-4 hover:text-ink"
      onClick={inspect}>See what the model wrote</button>}
  </div>;
}
