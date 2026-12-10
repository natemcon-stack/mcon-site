import { SERVICES, LOCAL_PAGES } from "@/lib/services";
import { listPublished } from "@/lib/blog";

const BASE = "https://mconenterprisesinc.ca";

// Blog posts come from the database, so the sitemap is built on each request. (A cached
// sitemap was served stale once after every save, so a deleted post lingered in it.) The
// database read underneath is still cached and refreshed when a post is saved, so this
// costs next to nothing.
export const dynamic = "force-dynamic";

export default async function sitemap() {
  const pages = [
    "", "/about", "/gallery", "/faq", "/contact", "/blog",
    ...SERVICES.map((s) => `/${s.slug}`),
    ...LOCAL_PAGES.map((s) => `/${s.slug}`),
  ];
  const entries = pages.map((path) => ({
    url: `${BASE}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));

  const posts = await listPublished();
  for (const p of posts) {
    entries.push({
      url: `${BASE}/blog/${p.slug}`,
      lastModified: new Date(p.updated_at || p.published_at),
      changeFrequency: "yearly",
      priority: 0.6,
    });
  }
  return entries;
}
