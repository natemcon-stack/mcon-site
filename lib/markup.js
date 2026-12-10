// The blog's writing format.
//
// Posts are typed as plain text, not HTML, so nobody has to know any markup and nothing
// typed into the editor can ever put a script on the site. The format is deliberately
// small:
//
//   A blank line starts a new paragraph.
//   ## Heading            (### for a smaller one)
//   - list item           (or 1. numbered item)
//   **bold text**
//   [link text](https://example.com)
//   ![Caption for the photo](https://.../photo.jpg)    on a line by itself
//
// This file is plain functions with no React in it, so the editor's preview and the
// public page parse a post identically.

// Links may point at web pages, email and phone numbers, or other pages on this site.
// Anything else (javascript:, data:, ...) is dropped.
const LINK_OK = /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i;
// Photos must be https (or on this site). The localhost exception is for developing
// against a local Supabase, whose storage URLs are http://127.0.0.1:54321/...
const IMAGE_OK = /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/|\/(?!\/))/i;

export function safeLink(url) {
  const u = String(url || "").trim();
  return LINK_OK.test(u) ? u : null;
}

export function safeImage(url) {
  const u = String(url || "").trim();
  return IMAGE_OK.test(u) ? u : null;
}

export function parseBlocks(body) {
  const lines = String(body || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let para = [];
  let list = null;

  const flushPara = () => {
    if (para.length) blocks.push({ type: "p", text: para.join("\n") });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const raw of lines) {
    const t = raw.trim();
    if (!t) {
      flushPara();
      flushList();
      continue;
    }

    let m;
    if ((m = t.match(/^!\[(.*?)\]\((\S+?)\)$/))) {
      flushPara();
      flushList();
      blocks.push({ type: "img", caption: m[1].trim(), src: m[2] });
    } else if ((m = t.match(/^(#{2,3})\s+(.+)$/))) {
      flushPara();
      flushList();
      blocks.push({ type: m[1].length === 2 ? "h2" : "h3", text: m[2] });
    } else if ((m = t.match(/^[-*]\s+(.+)$/))) {
      flushPara();
      if (!list || list.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = t.match(/^\d+[.)]\s+(.+)$/))) {
      flushPara();
      if (!list || list.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(m[1]);
    } else {
      flushList();
      para.push(t);
    }
  }
  flushPara();
  flushList();
  return blocks;
}

// Splits one paragraph's text into plain text, bold, links and line breaks.
export function parseInline(text) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\((\S+?)\)|\n/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    if (m[0] === "\n") {
      out.push({ type: "br" });
    } else if (m[1] !== undefined) {
      out.push({ type: "b", text: m[1] });
    } else {
      const href = safeLink(m[3]);
      out.push(href ? { type: "a", text: m[2], href } : { type: "text", text: m[0] });
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

// The text of a post with the formatting taken out, for summaries and search snippets.
export function plainText(markup) {
  return String(markup || "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\((\S+?)\)/g, "$1");
}

// First paragraph, trimmed to a sentence-ish length. Used when a post has no summary
// of its own, so the blog list and the Google snippet are never blank.
export function excerptFrom(body, max = 160) {
  const first = parseBlocks(body).find((b) => b.type === "p");
  if (!first) return "";
  const text = plainText(first.text).replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), 80)).replace(/[,;:.\-–—]+$/, "") + "…";
}

export function firstImage(body) {
  const img = parseBlocks(body).find((b) => b.type === "img" && safeImage(b.src));
  return img ? img.src : null;
}

// "December 10, 2026", in the business's own time zone so a post published in the
// evening doesn't show tomorrow's date.
export function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "America/Vancouver",
  });
}

export function slugify(title) {
  return String(title || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/, "");
}
