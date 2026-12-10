import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublished } from "@/lib/blog";
import { excerptFrom, firstImage, formatDate, safeImage } from "@/lib/markup";
import { PHONE, PHONE_HREF } from "@/lib/services";
import PostBody from "@/components/PostBody";

export const revalidate = 60;

const BASE = "https://mconenterprisesinc.ca";

function details(post) {
  const description = post.excerpt || excerptFrom(post.body);
  const image = safeImage(post.cover_image) || firstImage(post.body);
  return { description, image };
}

export async function generateMetadata({ params }) {
  const post = await getPublished(params.slug);
  if (!post) return { title: "Post not found", robots: { index: false } };
  const { description, image } = details(post);

  return {
    title: post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    // A page that sets its own openGraph replaces the site default entirely, so the
    // image has to be restated here.
    openGraph: {
      type: "article",
      locale: "en_CA",
      siteName: "M-CON Enterprises Inc.",
      title: post.title,
      description,
      publishedTime: post.published_at,
      modifiedTime: post.updated_at,
      ...(image ? { images: [{ url: image }] } : { images: [{ url: "/images/home-1.jpg" }] }),
    },
  };
}

export default async function Page({ params }) {
  const post = await getPublished(params.slug);
  if (!post) notFound();
  const { description, image } = details(post);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description,
    datePublished: post.published_at,
    dateModified: post.updated_at || post.published_at,
    mainEntityOfPage: `${BASE}/blog/${post.slug}`,
    author: { "@type": "Organization", name: "M-CON Enterprises Inc.", url: BASE },
    publisher: { "@type": "Organization", name: "M-CON Enterprises Inc.", url: BASE },
    ...(image ? { image: image.startsWith("/") ? `${BASE}${image}` : image } : {}),
  };

  return (
    <article className="mx-auto max-w-2xl px-5 py-14">
      <script
        type="application/ld+json"
        // The JSON is built from the post, so "<" is escaped to stop a title containing
        // "</script>" from ending the tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <Link href="/blog" className="text-sm text-cedar hover:text-red">
        Blog
      </Link>
      <h1 className="mt-4 font-display text-4xl font-700 sm:text-5xl">{post.title}</h1>
      <p className="mt-4 text-sm text-cedar">{formatDate(post.published_at)}</p>

      <div className="mt-10">
        <PostBody body={post.body} />
      </div>

      <p className="mt-14 border-t border-rule pt-8">
        <a
          href={PHONE_HREF}
          className="inline-block bg-red px-6 py-3 font-display text-lg font-600 text-paper hover:bg-red-dark"
        >
          Call {PHONE}
        </a>
        <Link href="/contact" className="ml-5 underline hover:text-red">
          or send us a note
        </Link>
      </p>
    </article>
  );
}
