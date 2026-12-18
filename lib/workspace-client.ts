import type { ViewV4 } from "./openui-v4";
import type { CompositionEvent, CompositionUsage, SavedNotice } from "./ui-composition";
import { normalizeQuestion } from "./presentation";

export const sessionUrl = (sid: string, part: string) => "/api/session/" + encodeURIComponent(sid) + "/" + part;

export class RequestError extends Error {
  constructor(message: string, readonly halted = false) { super(message); }
}

export async function readPayload<T>(request: Promise<Response>) {
  const response = await request;
  const json = await response.json();
  if (!response.ok) throw new RequestError(json.error ?? "The comparison could not load.", json.halted);
  return json as T;
}

export async function readLayout(question: string, view: ViewV4, sid: string, signal: AbortSignal, retrying: () => void, savedOnly = false, preferSaved = false) {
  const reply = await fetch("/api/chat", { method: "POST", signal, headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ design: 4, sid: sid || undefined, view, savedOnly, preferSaved, messages: [{ role: "user", content: normalizeQuestion(question) }] }) });
  if (!reply.ok) {
    const failure = await reply.json();
    throw new RequestError(failure.error ?? "The layout is unavailable.", failure.halted);
  }
  const reader = reply.body?.getReader();
  if (!reader) throw new RequestError("The layout service returned no response.");
  const decoder = new TextDecoder();
  let buffer = "";
  let program = "";
  let usage: CompositionUsage | undefined;
  let notice: SavedNotice | undefined;
  let choices: Extract<CompositionEvent,{ type:"clarify" }>["choices"] | undefined;
  for (;;) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines.filter(Boolean)) {
      const event = JSON.parse(line) as CompositionEvent;
      if (event.type === "retrying") retrying();
      if (event.type === "saved") notice = event.notice;
      if (event.type === "clarify") choices = event.choices;
      if (event.type === "error") throw new RequestError(event.message);
      if (event.type === "delta") program += event.text;
      if (event.type === "done") usage = event.usage;
    }
    if (done) break;
  }
  if (!usage || (!program.trim() && !notice)) throw new RequestError("The layout was incomplete. Try again.");
  return { sid: reply.headers.get("x-snag-session") ?? sid, program: program.trimEnd(), usage, notice, choices };
}

export function waitForPoll(signal: AbortSignal) {
  return new Promise<void>((resolve,reject) => {
    signal.throwIfAborted();
    const stop = () => { window.clearTimeout(timer); reject(signal.reason); };
    const timer = window.setTimeout(() => { signal.removeEventListener("abort",stop); resolve(); },2000);
    signal.addEventListener("abort",stop,{ once: true });
  });
}
