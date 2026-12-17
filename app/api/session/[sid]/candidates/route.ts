import { demoCandidates } from "../../../../../lib/demo";
import { liveCandidates } from "../../../../../lib/live";
import { sessionResponse, type SessionContext } from "../../../../../lib/session-api";

export async function GET(_request: Request, { params }: SessionContext) {
  const { sid } = await params;
  return sessionResponse(sid, session => Response.json(demoCandidates(session)), session => Response.json(liveCandidates(session)));
}
