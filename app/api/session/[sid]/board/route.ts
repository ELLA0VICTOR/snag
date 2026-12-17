import { demoBoard } from "../../../../../lib/demo";
import { sessionResponse, type SessionContext } from "../../../../../lib/session-api";

export async function GET(_request: Request, { params }: SessionContext) {
  const { sid } = await params;
  return sessionResponse(sid, session => Response.json(demoBoard(session)), session => session.stage === "ready"
    ? Response.json(demoBoard(session, false, session.createdAt))
    : Response.json({ error: session.error ?? "Evidence is still being prepared." }, { status: 409 }));
}
