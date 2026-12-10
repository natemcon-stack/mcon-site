import { adminConfigured, passwordOk, startSession } from "@/lib/adminAuth";

export const runtime = "nodejs";

export async function POST(request) {
  if (!adminConfigured()) {
    return new Response("The blog editor isn't switched on yet.", { status: 503 });
  }
  let password = "";
  try {
    ({ password } = await request.json());
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!passwordOk(password)) {
    // A short pause on every wrong guess makes guessing by script impractical without
    // making a typo painful for a person.
    await new Promise((r) => setTimeout(r, 1000));
    return new Response("That password isn't right.", { status: 401 });
  }
  startSession();
  return Response.json({ ok: true });
}
