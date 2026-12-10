import { adminConfigured, isAdmin } from "@/lib/adminAuth";
import { blogConfigured, listAll } from "@/lib/blog";
import AdminLogin from "@/components/AdminLogin";
import BlogAdmin from "@/components/BlogAdmin";

// Always rendered fresh (it reads the sign-in cookie), and kept out of search results.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Blog editor",
  robots: { index: false, follow: false },
};

function Notice({ title, children }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-14">
      <h1 className="font-display text-3xl font-700">{title}</h1>
      <div className="mt-5 space-y-4 text-base leading-relaxed">{children}</div>
    </div>
  );
}

export default async function Page() {
  if (!adminConfigured()) {
    return (
      <Notice title="The editor isn't switched on yet">
        <p>
          Add an environment variable called <code>BLOG_ADMIN_PASSWORD</code> in Vercel
          (at least 8 characters, a long one is better), then redeploy. That password is
          what you&apos;ll type to sign in here.
        </p>
      </Notice>
    );
  }

  if (!isAdmin()) return <AdminLogin />;

  if (!blogConfigured()) {
    return (
      <Notice title="The database isn't connected">
        <p>
          The blog stores posts in Supabase. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> in Vercel (the same values the CRM uses),
          then redeploy.
        </p>
      </Notice>
    );
  }

  const { posts, error } = await listAll();
  if (error) {
    return (
      <Notice title="Couldn't load the posts">
        <p>Supabase said: {error}</p>
        <p>
          If that mentions a missing table, run <code>supabase/blog.sql</code> once in the
          Supabase SQL editor.
        </p>
      </Notice>
    );
  }

  return <BlogAdmin initialPosts={posts} />;
}
