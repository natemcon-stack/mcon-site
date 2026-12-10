-- Blog for mconenterprisesinc.ca
--
-- Run this once in the Supabase SQL editor (the same project the CRM uses). It only
-- creates a new table and a new storage bucket; it doesn't touch any CRM table.
--
-- Row level security is switched on with no policies, which means nobody can read or
-- write the table with the public (anon) key. The website reads and writes it on the
-- server with the service role key, which bypasses RLS, and it only ever returns
-- published posts to visitors.

create table if not exists public.blog_posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  body         text not null default '',
  excerpt      text not null default '',
  cover_image  text,
  published    boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists blog_posts_published_idx
  on public.blog_posts (published, published_at desc);

alter table public.blog_posts enable row level security;

-- Public bucket for photos: the image files have to be viewable by anyone who opens a
-- post. Uploading is done only by the website's server with the service role key.
insert into storage.buckets (id, name, public)
values ('blog-images', 'blog-images', true)
on conflict (id) do nothing;
