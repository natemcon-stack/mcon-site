import { Fragment } from "react";
import { parseBlocks, parseInline, safeImage } from "@/lib/markup";

// Renders a post's text (see lib/markup.js for the format). Used by the public post page
// and by the editor's preview, so what you preview is what gets published.
//
// Nothing here uses dangerouslySetInnerHTML: every piece of typed text goes through
// React as text, which is what keeps the editor safe.

function Inline({ text }) {
  return parseInline(text).map((t, i) => {
    if (t.type === "br") return <br key={i} />;
    if (t.type === "b") return <strong key={i}>{t.text}</strong>;
    if (t.type === "a") {
      const external = /^https?:/i.test(t.href);
      return (
        <a
          key={i}
          href={t.href}
          className="text-red underline hover:text-red-dark"
          {...(external ? { rel: "noopener" } : {})}
        >
          {t.text}
        </a>
      );
    }
    return <Fragment key={i}>{t.text}</Fragment>;
  });
}

export default function PostBody({ body }) {
  const blocks = parseBlocks(body);

  return (
    <div className="space-y-5 text-base leading-relaxed">
      {blocks.map((b, i) => {
        if (b.type === "h2") {
          return (
            <h2 key={i} className="!mt-10 font-display text-2xl font-600">
              <Inline text={b.text} />
            </h2>
          );
        }
        if (b.type === "h3") {
          return (
            <h3 key={i} className="!mt-8 font-display text-xl font-600">
              <Inline text={b.text} />
            </h3>
          );
        }
        if (b.type === "ul" || b.type === "ol") {
          const List = b.type;
          return (
            <List
              key={i}
              className={`max-w-prose pl-5 [&_li]:mb-1.5 ${b.type === "ul" ? "list-disc" : "list-decimal"}`}
            >
              {b.items.map((item, j) => (
                <li key={j}>
                  <Inline text={item} />
                </li>
              ))}
            </List>
          );
        }
        if (b.type === "img") {
          const src = safeImage(b.src);
          if (!src) return null;
          return (
            <figure key={i} className="!my-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={b.caption}
                loading="lazy"
                className="w-full border border-rule bg-concrete"
              />
              {b.caption && (
                <figcaption className="mt-2 text-sm leading-relaxed text-ink/70">
                  {b.caption}
                </figcaption>
              )}
            </figure>
          );
        }
        return (
          <p key={i} className="max-w-prose">
            <Inline text={b.text} />
          </p>
        );
      })}
    </div>
  );
}
