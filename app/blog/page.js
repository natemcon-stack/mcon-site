import Link from "next/link";
import { listPublished } from "@/lib/blog";
import { excerptFrom, firstImage, formatDate, safeImage } from "@/lib/markup";
import { PHONE, PHONE_HREF } from "@/lib/services";

// Posts come from the database and are cached for a minute; saving a post in the editor
// refreshes this page straight away.
export const revalidate = 60;

export const metadata = {
  title: "Blog: jobs and advice from Powell River",
  description:
    "What we're building, fixing and restoring around Powell River and the qathet region, and what we'd tell a client about it.",
  alternates: { canonical: "/blog" },
};

export default async function Page() {
  const posts = await listPublished();

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="font-display text-4xl font-700 sm:text-5xl">Blog</h1>
      <p className="mt-5 max-w-prose text-lg leading-relaxed">
        Jobs we&apos;re working on, and what we&apos;d tell a client about them.
      </p>

      {posts.length === 0 ? (
        <p className="mt-12 max-w-prose text-base leading-relaxed">
          Nothing posted yet. In the meantime,{" "}
          <Link href="/gallery" className="text-red underline hover:text-red-dark">
            our work
          </Link>{" "}
          is a good place to see what we do, or call{" "}
          <a href={PHONE_HREF} className="text-red underline hover:text-red-dark">
            {PHONE}
          </a>
          .
        </p>
      ) : (
        <ul className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2">
          {posts.map((p) => {
            const cover = safeImage(p.cover_image) || firstImage(p.body);
            return (
              <li key={p.id}>
                <Link href={`/blog/${p.slug}`} className="group block">
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt=""
                      loading="lazy"
                      className="mb-4 aspect-[3/2] w-full border border-rule bg-concrete object-cover"
                    />
                  )}
                  <p className="text-sm text-cedar">{formatDate(p.published_at)}</p>
                  <h2 className="mt-1 font-display text-2xl font-600 group-hover:text-red">
                    {p.title}
                  </h2>
                  <p className="mt-2 text-base leading-relaxed text-ink/80">
                    {p.excerpt || excerptFrom(p.body)}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
