# mconenterprisesinc.ca

The M-CON Enterprises Inc. website. Next.js 14, static except the contact form.

## Deploying

1. Push this to a **new** GitHub repo — keep it separate from `mcon-crm` so a website
   change can never take the CRM down.
2. Import the repo as a new Vercel project. It's covered by the existing Pro plan, so
   there's no extra hosting cost.
3. Set the environment variables below.
4. Point the domain at it in Vercel: `mconenterprisesinc.ca` and `www`.

## Environment variables

The site works without any of these — the form just can't send. Set them to make it live.

| Variable | What it's for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Same value as the CRM |
| `SUPABASE_SERVICE_ROLE_KEY` | Same value as the CRM. Server-side only, never exposed |
| `LEAD_COMPANY_ID` | M-CON's `companies.id`, so enquiries land under the right company |
| `RESEND_API_KEY` | Same value as the CRM |
| `LEAD_NOTIFY_EMAIL` | Where enquiry notifications go |
| `LEAD_FROM_EMAIL` | Sending address, e.g. `website@mconenterprisesinc.ca` |

For the blog (see "Blog" below):

| Variable | What it's for |
|---|---|
| `BLOG_ADMIN_PASSWORD` | The password you type at `/admin/blog`. At least 8 characters; use a long one. Without it the editor stays switched off |
| `BLOG_SESSION_SECRET` | Optional. Signs the sign-in cookie. Defaults to the password; set it separately if you want to change the password without signing everyone out |

The blog also uses `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the table above.

Find `LEAD_COMPANY_ID` with:

```sql
select id, name from companies order by created_at;
```

## Photos

60 photographs are already in place — 28 on service pages and 32 in the gallery, all of
M-CON's own work with no stock imagery. Originals came from Nate's phone; each one has
had its EXIF rotation baked in (browsers often ignore the tag) and been resized to
1600px for pages, 1100px for the gallery.

To add or change a gallery photo, drop the file in `public/images/gallery/` and add a
line to `lib/gallery.json`. To change a service page photo, replace the file in
`public/images/` keeping the same name, or edit the `photos` list in that page.

### Original photo list

Photos are spread through the service pages rather than collected in a gallery. Each
page names the files it expects — drop them into `public/images/` with these names and
they appear. **Images only render when the file exists**, so the site deploys fine
without them and you can add them as you go.

| File | Page |
|---|---|
| `renovations-1.jpg`, `renovations-2.jpg` | Renovations |
| `framing-1.jpg`, `framing-2.jpg` | Framing and carpentry |
| `new-build-1.jpg`, `new-build-2.jpg` | New builds |
| `deck-1.jpg`, `siding-1.jpg` | Decks, siding and exterior |
| `icf-1.jpg`, `concrete-1.jpg` | Concrete and ICF |
| `roofing-1.jpg` | Roofing |
| `restoration-1.jpg` | Insurance and restoration |
| `commercial-1.jpg` | Commercial |
| `rollout-1.jpg` | Rollout projects |
| `home-1.jpg`, `home-2.jpg`, `home-3.jpg` | Home page — your three best |

## Logo

Put the logo at `public/logo.png`. It appears in the header and the footer at 44px tall,
so a transparent PNG around 400px wide is plenty. Without it, both fall back to the
company name set in type — which looks deliberate rather than broken, so there's no
rush.

The CRM already has a copy at `public/logo.png` in the mcon-crm repo if you want the
same file.

Resize to about 1600px wide before adding them. Phone photos are 4000px and will make
the pages slow on a hotspot for no visible gain.

Alt text is set per image in each page file — worth editing to describe the actual photo
once you've chosen it.

## Content

All copy lives in the page files. Rates, services, phone and email are in
`lib/services.js`, so changing a rate is one edit in one place.

## Blog

Posts are written at **`/admin/blog`**, not in the code. Type a title and the text, tap
**Add photo** to put a picture where the cursor is, then **Publish**. It's live straight
away at `/blog/<title-as-a-web-address>`, appears on `/blog`, and is added to the sitemap.

**One-time setup**

1. In the Supabase SQL editor (same project as the CRM), run `supabase/blog.sql`. It
   creates a `blog_posts` table and a public `blog-images` bucket. It touches nothing the
   CRM uses.
2. In Vercel, set `BLOG_ADMIN_PASSWORD` (and confirm the two Supabase variables are set),
   then redeploy.
3. Go to `/admin/blog` and sign in.

**Writing format** — plain text, no code. A blank line starts a paragraph. `## Heading`,
`- list item`, `**bold**`, `[words](https://address)`. Photos are inserted for you as
`![caption](address)`; the caption is also the photo's alt text, so describe what it shows.

**Photos** are shrunk to 1600px in the browser before upload, which keeps them under
Vercel's 4.5 MB request limit and keeps pages fast. You can also drag photos in or paste
them. Unsaved text is kept on the device you're typing on, so a dropped connection doesn't
lose a post.

**Notes**

- A post's web address is made from its title the first time it's published and then
  never changes, so a link someone shared keeps working.
- Drafts and unpublished posts are never visible to visitors.
- There is one shared password and no user accounts. That's enough for one writer; if more
  people need to post, this is the place to add proper sign-in.
- Typed text is rendered as text, never as HTML, so nothing pasted into a post can run a
  script on the site.
- Running the site locally against a local Supabase works; photo URLs on
  `http://localhost` / `127.0.0.1` are allowed for that (`lib/markup.js`).

## Redirects

`next.config.mjs` maps every old LinkNow URL to its new page, including a wildcard for
the 95 `/areas-of-service/*` location pages. Don't remove these — they're what stops the
old site's search ranking being thrown away.

The four old location pages that were still bringing in Google traffic in late 2026
(door services, gutter services, home repairs, restoration contractors) go to their own
pages (`/door-and-garage-door-services`, `/gutters`, `/home-repairs`,
`/insurance-and-restoration`), and so does the same service under any other town's old
URL. Everything else under `/areas-of-service/` still falls through to the home page. Those
specific rules must stay above the wildcards.
