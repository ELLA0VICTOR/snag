import { demoBoard } from "./demo";
import { followUpIntent } from "./follow-ups";
import { GeminiLabeler } from "./label";
import { v4Prompt, v4Schema, type ViewV4 } from "./openui-v4";
import type { DemoSession } from "./store";
import type { CompositionEvent } from "./ui-composition";

export function composeV4(request: Request, session: DemoSession, view: ViewV4, question: string, recorded: boolean) {
  const board = view === "candidates" ? undefined : demoBoard(session, recorded);
  const intent = view === "followup" && board ? followUpIntent(question, board.themes, board.products) : undefined;
  const encoder = new TextEncoder();
  const abort = new AbortController();
  const signal = AbortSignal.any([abort.signal, request.signal]);
  const unavailable = "The layout service is busy. Try again in a moment.";
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: CompositionEvent) => { if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n")); };
      try {
        const key = process.env.GEMINI_API_KEY;
        if (!key) throw new Error(unavailable);
        const model = process.env.SNAG_LAYOUT_MODEL;
        const result = await new GeminiLabeler(key).compose(v4Prompt, {
          view, question, suggestedIntent: intent,
          products: session.products.map(({ asin, title }) => ({ asin, title })),
          themes: board?.themes.map(({ id, label }) => ({ id, label })),
          situation: board?.situation,
        }, v4Schema(view, board, intent), signal, () => send({ type: "retrying" }),
          model === "flash" || model === "lite" ? model : undefined);
        if (!result.layout) send({ type: "error", message: unavailable, usage: result.usage });
        else {
          send({ type: "delta", text: result.layout.lang + "\n" });
          send({ type: "done", usage: result.usage });
        }
      } catch {
        send({ type: "error", message: unavailable });
      } finally {
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel() { abort.abort(); },
  });
  return new Response(stream, { headers: {
    "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store",
    "X-Snag-Session": session.sid, "X-Snag-Mode": recorded ? "demo" : "live", "X-Snag-Category": session.category,
  } });
}
