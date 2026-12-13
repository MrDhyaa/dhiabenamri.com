import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://igeawxidbcacswgdcldj.supabase.co';
const supabaseAnonKey = 'sb_publishable_k4A54JcJXDbG-Z5yF0qL_w_m5rULNG-';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const supabaseReady = Boolean(supabaseUrl && supabaseAnonKey);

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  content_md: string;
  lang: 'ar' | 'en' | 'fr';
  published: boolean;
  views: number;
  claps?: number;
  cover_image?: string | null;
  tags?: string[];
  rating_sum?: number;
  rating_count?: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface BlogComment {
  id: string;
  post_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface AdminComment extends BlogComment {
  post_title: string;
  post_slug: string;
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
    cover_image?: string | null;
    tags?: string[];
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
    p_cover_image: post.cover_image ?? null,
    p_tags: post.tags ?? [],
  });
  if (error) throw error;
  return data as BlogPost;
}

export async function uploadBlogImage(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const filePath = `covers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('blog-images').upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from('blog-images').getPublicUrl(filePath);
  return data.publicUrl;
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
    .select('id, slug, title, lang, views, claps, cover_image, tags, published_at, content_md')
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

export async function clapPost(slug: string): Promise<number> {
  const { data, error } = await supabase.rpc('blog_clap_post', { p_slug: slug });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function ratePost(
  slug: string,
  rating: number,
): Promise<{ rating_sum: number; rating_count: number } | null> {
  const { data, error } = await supabase.rpc('blog_rate_post', {
    p_slug: slug,
    p_rating: rating,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return row ?? null;
}

export async function fetchPostComments(postId: string): Promise<BlogComment[]> {
  const { data, error } = await supabase
    .from('blog_comments')
    .select('id, post_id, author_name, content, created_at')
    .eq('post_id', postId)
    .eq('approved', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as BlogComment[];
}

export async function addPostComment(
  postId: string,
  authorName: string,
  content: string,
): Promise<BlogComment> {
  const { data, error } = await supabase
    .from('blog_comments')
    .insert({
      post_id: postId,
      author_name: authorName.trim(),
      content: content.trim(),
    })
    .select('id, post_id, author_name, content, created_at')
    .single();
  if (error) throw error;
  return data as BlogComment;
}

export async function adminListComments(password: string): Promise<AdminComment[]> {
  const { data, error } = await supabase.rpc('admin_list_comments', {
    p_password: password,
  });
  if (error) throw error;
  return (data ?? []) as AdminComment[];
}

export async function adminDeleteComment(password: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_comment', {
    p_password: password,
    p_id: id,
  });
  if (error) throw error;
}

export function readingTimeMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export interface DbProject {
  id: string;
  slug: string;
  category_key: 'web' | 'editorial' | 'brand' | 'marketing';
  title_ar: string;
  title_en: string;
  title_fr: string;
  description_ar: string;
  description_en: string;
  description_fr: string;
  tags: string[];
  image: string;
  link: string;
  year: string;
  client: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export async function fetchPublishedProjects(): Promise<DbProject[]> {
  const { data, error } = await supabase
    .from('portfolio_projects')
    .select('*')
    .eq('published', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as DbProject[];
}

export async function adminUpsertProject(
  password: string,
  proj: {
    id?: string;
    slug: string;
    category_key: string;
    title_ar: string;
    title_en: string;
    title_fr: string;
    description_ar: string;
    description_en: string;
    description_fr: string;
    tags: string[];
    image: string;
    link: string;
    year: string;
    client: string;
    published: boolean;
  },
): Promise<DbProject> {
  const { data, error } = await supabase.rpc('admin_upsert_project', {
    p_password: password,
    p_id: proj.id ?? null,
    p_slug: proj.slug,
    p_category_key: proj.category_key,
    p_title_ar: proj.title_ar,
    p_title_en: proj.title_en,
    p_title_fr: proj.title_fr,
    p_description_ar: proj.description_ar,
    p_description_en: proj.description_en,
    p_description_fr: proj.description_fr,
    p_tags: proj.tags,
    p_image: proj.image,
    p_link: proj.link,
    p_year: proj.year,
    p_client: proj.client,
    p_published: proj.published,
  });
  if (error) throw error;
  return data as DbProject;
}

export async function adminDeleteProject(password: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_project', {
    p_password: password,
    p_id: id,
  });
  if (error) throw error;
}