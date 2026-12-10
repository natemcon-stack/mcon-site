import { createClient } from "@supabase/supabase-js";
import { safeImage, slugify } from "@/lib/markup";

// Blog storage: a table (blog_posts) and a public photo bucket (blog-images) in the same
// Supabase project the CRM uses. See supabase/blog.sql.
//
// Everything here runs on the server with the service role key. The visitor-facing reads
// only ever select published posts.

export const BUCKET = "blog-images";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
export const blogConfigured = () => Boolean(url() && key());

// Two flavours of client. Visitors get a cached read (refreshed every minute, and
// instantly when a post is saved, via the "blog" tag), so the public pages stay fast and
// the database isn't hit per visit. The editor always reads live, so it never shows a
// stale copy of a post you're about to edit.
function client({ cached }) {
  return createClient(url(), key(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init = {}) =>
        fetch(
          input,
          cached
            ? { ...init, next: { revalidate: 60, tags: ["blog"] } }
            : { ...init, cache: "no-store" }
        ),
    },
  });
}

export const adminClient = () => client({ cached: false });

export async function listPublished() {
  if (!blogConfigured()) return [];
  const { data, error } = await client({ cached: true })
    .from("blog_posts")
    .select("*")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) {
    console.error("Blog list failed:", error.message);
    return [];
  }
  return data || [];
}

export async function getPublished(slug) {
  if (!blogConfigured()) return null;
  const { data, error } = await client({ cached: true })
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) {
    console.error("Blog post failed:", error.message);
    return null;
  }
  return data;
}

export async function listAll() {
  const { data, error } = await adminClient()
    .from("blog_posts")
    .select("*")
    .order("updated_at", { ascending: false });
  return { posts: data || [], error: error ? error.message : null };
}

// A slug is the post's web address. It's made from the title, and a number is added if
// another post already has it.
async function uniqueSlug(db, title, excludeId) {
  const base = slugify(title) || "post";
  const { data } = await db.from("blog_posts").select("id,slug").like("slug", `${base}%`);
  const taken = new Set((data || []).filter((r) => r.id !== excludeId).map((r) => r.slug));
  if (!taken.has(base)) return base;
  for (let n = 2; n < 100; n++) {
    if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  }
  return `${base}-${Date.now()}`;
}

// Creates or updates a post. Returns { post } or { error } with a message fit to show.
export async function savePost(input) {
  const title = String(input.title || "").trim().slice(0, 140);
  const body = String(input.body || "").slice(0, 60000);
  const excerpt = String(input.excerpt || "").trim().slice(0, 300);
  const cover = input.cover_image ? safeImage(input.cover_image) : null;
  const wantsPublished = Boolean(input.published);

  if (!title) return { error: "Please give the post a title." };
  if (wantsPublished && !body.trim()) return { error: "The post is empty. Add some text before publishing." };

  const db = adminClient();
  const now = new Date().toISOString();

  if (input.id) {
    const { data: existing, error: findError } = await db
      .from("blog_posts")
      .select("*")
      .eq("id", input.id)
      .maybeSingle();
    if (findError) return { error: findError.message };
    if (!existing) return { error: "That post no longer exists." };

    const patch = {
      title,
      body,
      excerpt,
      cover_image: cover,
      published: wantsPublished,
      updated_at: now,
    };
    // The web address follows the title until the post has been published once. After
    // that it's fixed, so a link someone has shared never stops working.
    if (!existing.published_at) patch.slug = await uniqueSlug(db, title, existing.id);
    if (wantsPublished && !existing.published_at) patch.published_at = now;

    const { data, error } = await db
      .from("blog_posts")
      .update(patch)
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) return { error: error.message };
    return { post: data, previousSlug: existing.slug };
  }

  const { data, error } = await db
    .from("blog_posts")
    .insert([
      {
        slug: await uniqueSlug(db, title, null),
        title,
        body,
        excerpt,
        cover_image: cover,
        published: wantsPublished,
        published_at: wantsPublished ? now : null,
      },
    ])
    .select("*")
    .single();
  if (error) return { error: error.message };
  return { post: data };
}

export async function deletePost(id) {
  const db = adminClient();
  const { data: existing } = await db.from("blog_posts").select("slug").eq("id", id).maybeSingle();
  const { error } = await db.from("blog_posts").delete().eq("id", id);
  if (error) return { error: error.message };
  return { slug: existing?.slug || null };
}
