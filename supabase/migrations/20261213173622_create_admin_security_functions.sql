/*
# Admin security + content management functions

1. New Functions (all SECURITY DEFINER, pinned search_path)
- `admin_is_configured()` returns boolean — true if an admin password exists.
- `admin_setup_password(p_password text)` — sets the owner password ONCE.
  Fails if a password is already set (cannot be re-called to bypass).
- `admin_verify_password(p_password text)` returns boolean — login check.
- `admin_change_password(p_old text, p_new text)` — owner can rotate password.
- `admin_upsert_post(p_password, p_id, p_slug, p_title, p_content_md, p_lang, p_published)`
  returns blog_posts — create or update a post; sets published_at on first publish.
- `admin_delete_post(p_password, p_id uuid)` — delete a post.
- `admin_analytics(p_password)` returns json — totals, per-post stats, daily
  visits for the last 30 days. Only for the owner.
- `blog_increment_views(p_slug text)` returns void — public; increments the
  view counter of a published post. No password (visitors trigger it).

2. Security
- Passwords hashed with pgcrypto blowfish (`crypt` + `gen_salt('bf')`), never stored plain.
- Every owner function verifies the password and raises 'invalid password' on failure.
- `admin_settings` stays inaccessible to anon/authenticated (no grants); these
  functions are the only path.
- EXECUTE granted to anon, authenticated (site has no sign-in; the password
  argument is the gate). Functions run as definer with locked search_path.

3. Important Notes
- Functions validated by plpgsql_check during apply.
- Views increment is idempotent per call; callers dedupe per session.
*/

CREATE OR REPLACE FUNCTION public.admin_is_configured()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT password_hash IS NOT NULL FROM public.admin_settings WHERE id = 1;
$$;

CREATE OR REPLACE FUNCTION public.admin_setup_password(p_password text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF p_password IS NULL OR length(p_password) < 8 THEN
    RAISE EXCEPTION 'password must be at least 8 characters';
  END IF;
  IF (SELECT password_hash FROM public.admin_settings WHERE id = 1) IS NOT NULL THEN
    RAISE EXCEPTION 'admin password already set';
  END IF;
  UPDATE public.admin_settings
  SET password_hash = crypt(p_password, gen_salt('bf')), updated_at = now()
  WHERE id = 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_verify_password(p_password text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT password_hash IS NOT NULL AND crypt(p_password, password_hash) = password_hash
  FROM public.admin_settings WHERE id = 1;
$$;

CREATE OR REPLACE FUNCTION public.admin_change_password(p_old text, p_new text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  ok boolean;
BEGIN
  IF p_new IS NULL OR length(p_new) < 8 THEN
    RAISE EXCEPTION 'password must be at least 8 characters';
  END IF;
  SELECT admin_verify_password(p_old) INTO ok;
  IF NOT ok THEN
    RAISE EXCEPTION 'invalid password';
  END IF;
  UPDATE public.admin_settings
  SET password_hash = crypt(p_new, gen_salt('bf')), updated_at = now()
  WHERE id = 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_upsert_post(
  p_password text,
  p_id uuid,
  p_slug text,
  p_title text,
  p_content_md text,
  p_lang text,
  p_published boolean
)
RETURNS public.blog_posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  result public.blog_posts;
BEGIN
  IF NOT admin_verify_password(p_password) THEN
    RAISE EXCEPTION 'invalid password';
  END IF;
  IF p_title IS NULL OR length(trim(p_title)) = 0 THEN
    RAISE EXCEPTION 'title is required';
  END IF;
  IF p_lang NOT IN ('ar','en','fr') THEN
    RAISE EXCEPTION 'lang must be ar, en or fr';
  END IF;

  INSERT INTO public.blog_posts (id, slug, title, content_md, lang, published, published_at)
  VALUES (
    COALESCE(p_id, gen_random_uuid()),
    p_slug,
    trim(p_title),
    COALESCE(p_content_md, ''),
    p_lang,
    COALESCE(p_published, false),
    CASE WHEN COALESCE(p_published, false) THEN now() ELSE NULL END
  )
  ON CONFLICT (id) DO UPDATE SET
    slug = EXCLUDED.slug,
    title = EXCLUDED.title,
    content_md = EXCLUDED.content_md,
    lang = EXCLUDED.lang,
    published = EXCLUDED.published,
    published_at = CASE
      WHEN EXCLUDED.published AND public.blog_posts.published_at IS NULL THEN now()
      WHEN NOT EXCLUDED.published THEN NULL
      ELSE public.blog_posts.published_at
    END,
    updated_at = now()
  RETURNING * INTO result;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_post(p_password text, p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NOT admin_verify_password(p_password) THEN
    RAISE EXCEPTION 'invalid password';
  END IF;
  DELETE FROM public.blog_posts WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.blog_increment_views(p_slug text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  UPDATE public.blog_posts
  SET views = views + 1
  WHERE slug = p_slug AND published = true;
$$;

CREATE OR REPLACE FUNCTION public.admin_analytics(p_password text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  result json;
BEGIN
  IF NOT admin_verify_password(p_password) THEN
    RAISE EXCEPTION 'invalid password';
  END IF;

  SELECT json_build_object(
    'totalVisits', (SELECT count(*)::int FROM public.site_visits),
    'totalPostViews', (SELECT COALESCE(sum(views), 0)::int FROM public.blog_posts),
    'postCount', (SELECT count(*)::int FROM public.blog_posts),
    'publishedCount', (SELECT count(*)::int FROM public.blog_posts WHERE published),
    'dailyVisits', (
      SELECT json_agg(json_build_object('day', d, 'count', c) ORDER BY d)
      FROM (
        SELECT gs::date AS d, count(v.id)::int AS c
        FROM generate_series(
          (now() - interval '29 days')::date, now()::date, interval '1 day'
        ) AS gs
        LEFT JOIN public.site_visits v ON v.created_at::date = gs::date
        GROUP BY gs
      ) t
    ),
    'posts', (
      SELECT json_agg(json_build_object(
        'id', p.id, 'slug', p.slug, 'title', p.title, 'lang', p.lang,
        'published', p.published, 'views', p.views,
        'published_at', p.published_at
      ) ORDER BY p.views DESC)
      FROM public.blog_posts p
    )
  )
  INTO result;

  RETURN result;
END;
$$;

-- EXECUTE grants (site has no sign-in; the password argument is the gate)
REVOKE EXECUTE ON FUNCTION public.admin_is_configured() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_is_configured() TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_setup_password(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_setup_password(text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_verify_password(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_verify_password(text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_change_password(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_change_password(text, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_upsert_post(text, uuid, text, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_post(text, uuid, text, text, text, text, boolean) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_delete_post(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_post(text, uuid) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_analytics(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_analytics(text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.blog_increment_views(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.blog_increment_views(text) TO anon, authenticated;
