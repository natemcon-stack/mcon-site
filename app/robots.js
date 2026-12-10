export default function robots() {
  return {
    // The blog editor and the API routes aren't for search results.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: "https://mconenterprisesinc.ca/sitemap.xml",
  };
}
