import { access } from "node:fs/promises";
import { constants } from "node:fs";
import { loadDemoSession } from "../../../lib/store";

export async function GET() {
  try {
    await loadDemoSession();
    if (process.env.SNAG_STATE_DIR) await access(process.env.SNAG_STATE_DIR,constants.W_OK);
    return Response.json({ status:"ok" });
  } catch {
    return Response.json({ status:"unavailable" },{ status:503 });
  }
}
