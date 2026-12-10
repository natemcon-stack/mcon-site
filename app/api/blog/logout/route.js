import { endSession } from "@/lib/adminAuth";

export const runtime = "nodejs";

export async function POST() {
  endSession();
  return Response.json({ ok: true });
}
