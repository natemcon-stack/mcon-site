import crypto from "crypto";
import { isAdmin } from "@/lib/adminAuth";
import { BUCKET, adminClient, blogConfigured } from "@/lib/blog";

export const runtime = "nodejs";

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

// Vercel rejects request bodies over 4.5 MB, so the editor shrinks every photo to about
// 1600px in the browser before sending it (a phone photo is 4000px and several MB). This
// limit is a backstop for anything that arrives unshrunk.
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request) {
  if (!isAdmin()) return new Response("Please sign in again.", { status: 401 });
  if (!blogConfigured()) return new Response("The database isn't connected yet.", { status: 503 });

  let form;
  try {
    form = await request.formData();
  } catch {
    return new Response("That upload didn't come through. Try a smaller photo.", { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file === "string") return new Response("No photo received.", { status: 400 });

  const ext = TYPES[file.type];
  if (!ext) return new Response("Please use a JPG, PNG or WebP photo.", { status: 415 });
  if (file.size > MAX_BYTES) return new Response("That photo is too large. Try a smaller one.", { status: 413 });

  // A random name, filed by month, so two photos called IMG_0001.jpg never collide.
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  const db = adminClient();
  const { error } = await db.storage
    .from(BUCKET)
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });
  if (error) return new Response(`Upload failed: ${error.message}`, { status: 500 });

  const { data } = db.storage.from(BUCKET).getPublicUrl(path);
  return Response.json({ url: data.publicUrl });
}
