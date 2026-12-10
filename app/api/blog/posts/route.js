import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/adminAuth";
import { blogConfigured, savePost, deletePost } from "@/lib/blog";

export const runtime = "nodejs";

// Saving or deleting changes what visitors see, so the cached copies of the blog are
// thrown away straight away rather than waiting for the minute to run out.
function refresh(...slugs) {
  revalidateTag("blog");
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  for (const s of slugs) if (s) revalidatePath(`/blog/${s}`);
}

export async function POST(request) {
  if (!isAdmin()) return new Response("Please sign in again.", { status: 401 });
  if (!blogConfigured()) return new Response("The database isn't connected yet.", { status: 503 });

  let input;
  try {
    input = await request.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const result = await savePost(input);
  if (result.error) return new Response(result.error, { status: 400 });

  refresh(result.post.slug, result.previousSlug);
  return Response.json({ post: result.post });
}

export async function DELETE(request) {
  if (!isAdmin()) return new Response("Please sign in again.", { status: 401 });
  if (!blogConfigured()) return new Response("The database isn't connected yet.", { status: 503 });

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return new Response("Bad request", { status: 400 });

  const result = await deletePost(id);
  if (result.error) return new Response(result.error, { status: 400 });

  refresh(result.slug);
  return Response.json({ ok: true });
}
