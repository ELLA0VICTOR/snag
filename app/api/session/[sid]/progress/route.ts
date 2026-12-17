import { demoBoard } from "../../../../../lib/demo";
import { liveProgress } from "../../../../../lib/live";
import { sessionResponse, type SessionContext } from "../../../../../lib/session-api";

export async function GET(_request: Request, { params }: SessionContext) {
  const { sid } = await params;
  return sessionResponse(sid, session => {
    const board = demoBoard(session);
    return Response.json({
      sid, stage: "ready", reviewsRead: board.reviewsRead, costUsd: 0,
      historicalCostUsd: board.historicalCostUsd, cached: true, recordedAt: board.recordedAt,
    });
  }, session => Response.json(liveProgress(session), { headers: { "Cache-Control": "no-store" } }));
}
