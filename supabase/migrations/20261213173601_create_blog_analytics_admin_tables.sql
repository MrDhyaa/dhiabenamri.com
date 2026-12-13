/*
# Blog, analytics, and admin setup tables

1. New Tables
- `blog_posts`: blog articles owned by the single site owner.
  - `id` (uuid, primary key)
  - `slug` (text, unique, not null) — URL identifier, e.g. /blog/my-post
  - `title` (text, not null)
  - `content_md` (text, not null) — article body in Markdown
  - `lang` (text, not null, 'ar' | 'en' | 'fr') — post language
  - `published` (boolean, default false) — draft until published
  - `views` (integer, default 0) — total view count
  - `created_at`, `updated_at`, `published_at` (timestamps)
- `site_visits`: one row per site page visit (anonymous).
  - `id` (bigint identity, primary key)
  - `path` (text, not null) — page path visited
  - `created_at` (timestamp, default now())
- `admin_settings`: single-row table holding the owner's admin password hash.
  - `id` (integer, primary key, always 1)
  - `password_hash` (text, nullable) — salted hash
  - `created_at`, `updated_at`

2. Changed Tables
- none

3. Security
- RLS enabled on all three tables.
- Visitors can SELECT published posts only (RLS policy). Anyone can INSERT a
  site visit row, nobody but service_role reads visits.
- `admin_settings` fully locked: no grants/policies for anon or authenticated.
  All access goes through SECURITY DEFINER functions.

4. Important Notes
- Single-tenant: one owner (the site owner), no multi-user isolation.
- All owner writes go through SECURITY DEFINER functions that require the
  admin password on every call (added in the next migration).
*/

-- blog_posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  content_md text NOT NULL DEFAULT '',
  lang text NOT NULL DEFAULT 'en' CHECK (lang IN ('ar','en','fr')),
  published boolean NOT NULL DEFAULT false,
  views integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON public.blog_posts (published, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_lang ON public.blog_posts (lang);

-- site_visits
CREATE TABLE IF NOT EXISTS public.site_visits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_site_visits_created ON public.site_visits (created_at DESC);

-- admin_settings (single row, id = 1)
CREATE TABLE IF NOT EXISTS public.admin_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  password_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.admin_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

-- RLS on all tables
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT ON public.blog_posts TO anon, authenticated;
GRANT INSERT ON public.site_visits TO anon, authenticated;
GRANT USAGE ON SEQUENCE public.site_visits_id_seq TO anon, authenticated;
GRANT SELECT, UPDATE ON public.admin_settings TO service_role;

-- Policies: public read of published posts only; anyone may record a visit
DROP POLICY IF EXISTS "Public can read published posts" ON public.blog_posts;
CREATE POLICY "Public can read published posts"
ON public.blog_posts FOR SELECT
TO anon, authenticated
USING (published = true);

DROP POLICY IF EXISTS "Anyone can record a visit" ON public.site_visits;
CREATE POLICY "Anyone can record a visit"
ON public.site_visits FOR INSERT
TO anon, authenticated
WITH CHECK (true);
