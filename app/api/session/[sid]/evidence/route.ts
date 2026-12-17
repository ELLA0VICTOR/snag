import { demoEvidence } from "../../../../../lib/demo";
import { startEvidence } from "../../../../../lib/live";
import { sessionResponse, type SessionContext } from "../../../../../lib/session-api";

export async function POST(request: Request, { params }: SessionContext) {
  const { sid } = await params;
  return sessionResponse(sid, session => Response.json({
    sid, status: "ready", cached: true, costUsd: 0, recordedAt: demoEvidence(session).recordedAt,
  }), async session => {
    const text = await request.text();
    let asin: string | undefined;
    if (text) {
      const body = await new Response(text).json().catch(() => null);
      if (!body || (body.asin !== undefined && typeof body.asin !== "string")) {
        return Response.json({ error: "Invalid evidence request." }, { status: 400 });
      }
      asin = body.asin;
    }
    if (session.stage === "ready" && !asin) return Response.json({ sid, status: "ready" });
    await startEvidence(sid, asin);
    return Response.json({ sid, status: "fetching" }, { status: 202 });
  });
}
