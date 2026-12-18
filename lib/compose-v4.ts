import { demoBoard } from "./demo";
import { followUpIntent } from "./follow-ups";
import { GeminiLabeler } from "./label";
import { answerProgram, programsFor, v4Prompt, v4Schema, type ViewV4 } from "./openui-v4";
import type { DemoSession } from "./store";
import type { CompositionEvent, CompositionUsage, SavedNotice } from "./ui-composition";
import { cacheKey } from "./monid";
import { readJson, saveJson } from "./spend";
import type { clarifyOptions } from "./clarify";

type Layout = { lang: string; usage: CompositionUsage };
const composing = new Map<string,Promise<Layout>>();
const noCalls = (model: string) => ({ calls:0, http429:0, http503:0, model });
const line = (event: CompositionEvent) => JSON.stringify(event) + "\n";

export function savedV4(notice: SavedNotice, session?: DemoSession) {
  const events = line({ type:"saved", notice }) + line({ type:"delta", text:session ? answerProgram() : "" }) +
    line({ type:"done", usage:noCalls(session?.simplerLayout ? "template" : "saved") });
  return new Response(events,{ headers:{ "Content-Type":"application/x-ndjson", "Cache-Control":"no-store", "X-Snag-Session":session?.sid ?? "" } });
}

export function composeV4(request: Request, session: DemoSession, view: ViewV4, question: string, recorded: boolean,
  choices?: ReturnType<typeof clarifyOptions>) {
  const board = view === "candidates" || view === "clarify" ? undefined : demoBoard(session, recorded);
  const intent = view === "followup" && board ? followUpIntent(question, board.themes, board.products) : undefined;
  const schema = v4Schema(view,board,intent);
  const fallback = programsFor(view,board,intent)[0];
  const key = process.env.GEMINI_API_KEY;
  const override = process.env.SNAG_LAYOUT_MODEL;
  const file = "data/proof/gemini-cache/" + cacheKey("gemini","openui-v4-hardened-v1",{
    sid:session.sid, question:question.trim().replace(/\s+/g," ").toLowerCase(), view, override, intent,
  }) + ".json";
  const encoder = new TextEncoder();
  const abort = new AbortController();
  const signal = AbortSignal.any([abort.signal, request.signal]);
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: CompositionEvent) => { if (!signal.aborted) controller.enqueue(encoder.encode(line(event))); };
      let usage = noCalls("template") as CompositionUsage;
      try {
        if (choices) send({ type:"clarify", choices });
        const cached = await readJson<Layout>(file).catch(() => undefined);
        if (cached && schema.safeParse({ lang:cached.lang }).success) {
          send({ type:"delta", text:cached.lang + "\n" });
          send({ type:"done", usage:{ ...noCalls(cached.usage.model), listCalls:0, cached:true } });
          return;
        }
        const inFlight = composing.get(file);
        const work = inFlight ?? (async () => {
          let lang = fallback;
          if (key && !session.simplerLayout) {
            const gemini = new GeminiLabeler(key,2);
            const result = await gemini.compose(v4Prompt, {
              view, question, suggestedIntent:intent,
              products:session.products.map(({ asin,title }) => ({ asin,title })),
              themes:board?.themes.map(({ id,label }) => ({ id,label })), situation:board?.situation,
            },schema,AbortSignal.timeout(16_000),() => send({ type:"retrying" }),
            override === "flash" || override === "lite" ? override : undefined);
            lang = result.layout?.lang ?? fallback;
            usage = { ...result.usage, listCalls:gemini.report().listCalls, model:result.layout ? result.usage.model : "template" };
          }
          const layout = { lang, usage };
          await saveJson(file,layout).catch(() => {});
          return layout;
        })();
        if (!inFlight) composing.set(file,work);
        const layout = await work.finally(() => { if (!inFlight) composing.delete(file); });
        send({ type:"delta", text:layout.lang + "\n" });
        send({ type:"done", usage:inFlight ? { ...noCalls(layout.usage.model), listCalls:0, cached:true } : layout.usage });
      } catch {
        send({ type:"delta", text:fallback + "\n" });
        send({ type:"done", usage });
      } finally {
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel() { abort.abort(); },
  });
  return new Response(stream, { headers: {
    "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store",
    "X-Snag-Session": choices ? "" : session.sid, "X-Snag-Mode": recorded ? "demo" : "live", "X-Snag-Category": session.category,
  } });
}
