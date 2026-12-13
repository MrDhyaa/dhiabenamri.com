import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string) ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) ?? '';

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
);

export const supabaseReady = Boolean(supabaseUrl && supabaseAnonKey);

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  content_md: string;
  lang: 'ar' | 'en' | 'fr';
  published: boolean;
  views: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface AnalyticsData {
  totalVisits: number;
  totalPostViews: number;
  postCount: number;
  publishedCount: number;
  dailyVisits: { day: string; count: number }[];
  posts: {
    id: string;
    slug: string;
    title: string;
    lang: string;
    published: boolean;
    views: number;
    published_at: string | null;
  }[];
}

export async function adminIsConfigured(): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_is_configured');
  if (error) throw error;
  return Boolean(data);
}

export async function adminSetupPassword(password: string): Promise<void> {
  const { error } = await supabase.rpc('admin_setup_password', { p_password: password });
  if (error) throw error;
}

export async function adminVerifyPassword(password: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_verify_password', { p_password: password });
  if (error) throw error;
  return Boolean(data);
}

export async function adminChangePassword(oldPassword: string, newPassword: string): Promise<void> {
  const { error } = await supabase.rpc('admin_change_password', {
    p_old: oldPassword,
    p_new: newPassword,
  });
  if (error) throw error;
}

export async function adminUpsertPost(
  password: string,
  post: {
    id?: string;
    slug: string;
    title: string;
    content_md: string;
    lang: string;
    published: boolean;
  },
): Promise<BlogPost> {
  const { data, error } = await supabase.rpc('admin_upsert_post', {
    p_password: password,
    p_id: post.id ?? null,
    p_slug: post.slug,
    p_title: post.title,
    p_content_md: post.content_md,
    p_lang: post.lang,
    p_published: post.published,
  });
  if (error) throw error;
  return data as BlogPost;
}

export async function adminDeletePost(password: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_post', {
    p_password: password,
    p_id: id,
  });
  if (error) throw error;
}

export async function fetchAnalytics(password: string): Promise<AnalyticsData> {
  const { data, error } = await supabase.rpc('admin_analytics', { p_password: password });
  if (error) throw error;
  return data as AnalyticsData;
}

export async function fetchPublishedPosts(lang?: string): Promise<BlogPost[]> {
  let query = supabase
    .from('blog_posts')
    .select('id, slug, title, lang, views, published_at, content_md')
    .eq('published', true)
    .order('published_at', { ascending: false });
  if (lang) query = query.eq('lang', lang);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as BlogPost[];
}

export async function fetchPostBySlug(slug: string): Promise<BlogPost | null> {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle();
  if (error) throw error;
  return (data as BlogPost) ?? null;
}

export async function recordSiteVisit(path: string): Promise<void> {
  const { error } = await supabase.from('site_visits').insert({ path });
  if (error) throw error;
}

export async function recordPostView(slug: string): Promise<void> {
  const { error } = await supabase.rpc('blog_increment_views', { p_slug: slug });
  if (error) throw error;
}

export function readingTimeMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
