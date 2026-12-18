import { z } from "zod";
import { demoBoard, demoEvidence, demoResponse } from "../../../lib/demo";
import { GeminiLabeler } from "../../../lib/label";
import { demoSid, loadDemoSession, type DemoSession } from "../../../lib/store";
import { composeV4, savedV4 } from "../../../lib/compose-v4";
import { createLiveSession, readLiveSession, SessionError } from "../../../lib/live";
import { sessionError } from "../../../lib/session-api";
import { situationFixture } from "../../../lib/fixtures";
import { compositionPrompt, layoutSchema, openUIProgram, type CompositionEvent } from "../../../lib/ui-composition";
import { findSaved, readSavedSession } from "../../../lib/saved";
import { categoryFor, savedLinkAsin } from "../../../lib/shopping";
import { clarifyOptions } from "../../../lib/clarify";
import { visitorId } from "../../../lib/public-usage";

const chatInput = z.object({
  sid: z.string().optional(),
  view: z.enum(["candidates", "board", "followup"]).optional(),
  design: z.literal(4).optional(),
  savedOnly: z.boolean().optional(),
  preferSaved: z.boolean().optional(),
  fixture: z.enum(["clear", "close", "thin", "all_blocked", "single"]).optional(),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant", "system"]),
    content: z.string().max(2_000),
  })).min(1).max(20),
});
const unavailable = "The layout service is busy. Try again in a moment.";

async function savedAnswer(question: string, reason: string) {
  const { session,options } = await findSaved(question);
  return savedV4(session ? { reason,date:demoEvidence(session).recordedAt } : { reason,options },session);
}

function compose(request: Request, session: DemoSession, mode: "demo" | "live" | "fixture", showBoard: boolean, question: string) {
  const board = showBoard ? demoBoard(session, mode !== "live") : undefined;
  const programData = board ?? { sid: session.sid, themes: [], stats: [] };
  const encoder = new TextEncoder();
  const abort = new AbortController();
  const signal = AbortSignal.any([abort.signal, request.signal]);
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: CompositionEvent) => {
        if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      try {
        const schema = layoutSchema(showBoard);
        const result = mode === "fixture"
          ? { layout: schema.parse({ sections: showBoard ? ["VerdictCard", "RankedProducts", "FailureList", "ReceiptsPanel"] : ["CandidateCards", "CostPlan"] }),
            usage: { calls: 0, http429: 0, http503: 0, model: "fixture" } }
          : await new GeminiLabeler(process.env.GEMINI_API_KEY!).compose(compositionPrompt(showBoard), {
            question, sid: session.sid, query: session.query, situation: board?.situation,
            products: session.products.map(({ asin, title }) => ({ asin, title })),
            themes: board?.themes.map(({ id, label }) => ({ id, label })),
            thinAsins: [...new Set(board?.stats.filter(row => row.thin).map(row => row.asin))],
          }, schema, signal, () => send({ type: "retrying" }));
        if (!result.layout) send({ type: "error", message: unavailable, usage: result.usage });
        else {
          for (const line of openUIProgram(result.layout.sections, programData, showBoard)) send({ type: "delta", text: line + "\n" });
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
    "X-Snag-Session": session.sid, "X-Snag-Mode": mode,
    "X-Snag-Category": session.category,
    ...(mode === "live" ? {} : { "X-Snag-Demo-Recorded-At": demoEvidence(session).recordedAt }),
  } });
}

export async function POST(request: Request) {
  const body = chatInput.safeParse(await request.json().catch(() => null));
  const question = body.success && body.data.messages.findLast(message => message.role === "user")?.content.trim();
  if (!body.success || !question) return Response.json({ error: "An input message is required." }, { status: 400 });
  const { sid, view, fixture, design } = body.data;
  if (process.env.SNAG_PUBLIC_MODE === "1" && design !== 4) return Response.json({ error:"Open the Snag workspace to start a search." },{ status:400 });
  const showBoard = view === "board" || (view === undefined && Boolean(sid));
  try {
    if (design === 4) {
      const phase = view ?? "candidates";
      if (body.data.savedOnly) {
        const stopped = sid ? await readLiveSession(sid) : undefined;
        return savedAnswer(question,stopped?.error ?? "Fresh evidence could not be collected.");
      }
      if (!sid && body.data.preferSaved) return savedAnswer(question,"Ready from saved review evidence.");
      if (!sid && phase === "candidates" && !categoryFor(question) && !/(?:https?:\/\/|amazon\.com\/)/i.test(question)) {
        const { options } = await findSaved(question);
        return composeV4(request,await loadDemoSession(),"clarify",question,true,clarifyOptions(question,options));
      }
      if (sid === demoSid || (!sid && process.env.DEMO_MODE === "1")) {
        return composeV4(request, await loadDemoSession(), phase, question, true);
      }
      const recordedFixture = sid && await situationFixture(sid, true);
      if (recordedFixture) return composeV4(request, recordedFixture, phase, question, true);
      const recorded = sid ? await readSavedSession(sid) : undefined;
      if (recorded) return composeV4(request,recorded,phase,question,true);
      if (!sid && phase !== "candidates") throw new SessionError("Open a comparison first.", 400);
      if (!sid && process.env.SNAG_SAVED_ONLY === "1") return savedAnswer(question,"Fresh review reads are paused.");
      if (!sid && savedLinkAsin(question)) {
        const { session } = await findSaved(question);
        if (session) return savedV4({ reason:"This listing already has saved review evidence.", date:demoEvidence(session).recordedAt },session);
      }
      let data;
      try { data = sid ? await readLiveSession(sid) : await createLiveSession(question,visitorId(request)); }
      catch (error) {
        if (sid) throw error;
        return savedAnswer(question,error instanceof Error ? error.message : "Fresh review reads are unavailable.");
      }
      if (!data) throw new SessionError("Session not found.", 404);
      if (phase !== "candidates" && data.stage !== "ready") throw new SessionError("Evidence is still being prepared.", 409);
      return composeV4(request, data, phase, question, false);
    }
    const sampled = await situationFixture(sid ?? (fixture ? "fixture-" + fixture : ""));
    if (sampled) {
      if (sampled.sid === "fixture-single" && !sid && !question.includes(sampled.products[0].asin)) {
        throw new SessionError("Paste the recorded Amazon product link for this fixture.", 400);
      }
      return compose(request, sampled, "fixture", showBoard, question);
    }
    if (!process.env.GEMINI_API_KEY) {
      return Response.json({ error: "The layout service is unavailable. Check the Gemini API key and try again." }, { status: 503 });
    }
    if (process.env.DEMO_MODE === "1") {
      return demoResponse(sid ?? demoSid, session => compose(request, session, "demo", showBoard, question));
    }
    const session = sid ? await readLiveSession(sid) : await createLiveSession(question,visitorId(request));
    if (!session) throw new SessionError("Session not found.", 404);
    if (showBoard && session.stage !== "ready") throw new SessionError("Evidence is still being prepared.", 409);
    return compose(request, session, "live", showBoard, question);
  } catch (error) {
    return sessionError(error);
  }
}
