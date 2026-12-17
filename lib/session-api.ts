import { demoResponse, type SessionContext } from "./demo";
import { readLiveSession, SessionError, type LiveSession } from "./live";
import { situationFixture } from "./fixtures";
import type { DemoSession } from "./store";
import { readSavedSession } from "./saved";

export type { SessionContext };

export function sessionError(error: unknown) {
  const message = error instanceof Error ? error.message : "The shopping session failed.";
  const halted = /BLOCKED|balance|HTTP 402|payment|spend guard/i.test(message);
  return Response.json({ error: message, halted }, { status: error instanceof SessionError ? error.status : halted ? 409 : 502 });
}

export async function sessionResponse(sid: string, demo: (data: DemoSession) => Response | Promise<Response>,
  live: (data: LiveSession) => Response | Promise<Response>) {
  try {
    const fixture = await situationFixture(sid);
    if (fixture) return await demo(fixture);
    const saved = await readSavedSession(sid);
    if (saved) return await demo(saved);
    if (process.env.DEMO_MODE === "1" || !sid.startsWith("live-")) return demoResponse(sid, demo);
    const session = await readLiveSession(sid);
    return session ? await live(session) : Response.json({ error: "Session not found." }, { status: 404 });
  } catch (error) {
    return sessionError(error);
  }
}
