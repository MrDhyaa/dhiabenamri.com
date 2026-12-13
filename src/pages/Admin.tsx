import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  Bold,
  Briefcase,
  Check,
  Eye,
  EyeOff,
  FilePlus2,
  Heading2,
  Image as ImageIcon,
  Italic,
  KeyRound,
  Link as LinkIcon,
  List,
  ListOrdered,
  Lock,
  MessageSquare,
  Pencil,
  Quote,
  Send,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Markdown from '../components/Markdown';
import {
  adminDeleteComment,
  adminDeletePost,
  adminDeleteProject,
  adminIsConfigured,
  adminListComments,
  adminSetupPassword,
  adminUpsertPost,
  adminUpsertProject,
  adminVerifyPassword,
  fetchAnalytics,
  readingTimeMinutes,
  supabase,
  uploadBlogImage,
  type AdminComment,
  type AnalyticsData,
  type BlogPost,
  type DbProject,
} from '../lib/blog';
import { projects as staticProjects } from '../data/projects';

type Tab = 'posts' | 'editor' | 'projects' | 'analytics' | 'comments';

interface DraftPost {
  id?: string;
  slug: string;
  title: string;
  content_md: string;
  lang: 'ar' | 'en' | 'fr';
  published: boolean;
  cover_image: string;
  tags: string[];
}

const emptyDraft: DraftPost = {
  id: undefined,
  slug: '',
  title: '',
  content_md: '',
  lang: 'ar',
  published: false,
  cover_image: '',
  tags: [],
};

function slugify(s: string): string {
  const cleaned = s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `post-${Date.now().toString(36)}`;
}

export default function Admin() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [password, setPassword] = useState<string | null>(null);

  useEffect(() => {
    adminIsConfigured()
      .then(setConfigured)
      .catch(() => setConfigured(false));
  }, []);

  if (configured === null) {
    return (
      <section className="section-pad flex min-h-[70vh] items-center justify-center pt-32">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-surface/10 border-t-electric-400" />
      </section>
    );
  }

  if (!password) {
    return (
      <AdminLogin
        needsSetup={configured === false}
        onSuccess={(pw) => setPassword(pw)}
      />
    );
  }

  return <AdminDashboard password={password} onSignOut={() => setPassword(null)} />;
}

function AdminLogin({
  needsSetup,
  onSuccess,
}: {
  needsSetup: boolean;
  onSuccess: (pw: string) => void;
}) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (needsSetup) {
      if (password.length < 8) {
        setError(t('admin.pwTooShort'));
        return;
      }
      if (password !== confirm) {
        setError(t('admin.pwMismatch'));
        return;
      }
      setBusy(true);
      try {
        await adminSetupPassword(password);
        onSuccess(password);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error');
      } finally {
        setBusy(false);
      }
    } else {
      setBusy(true);
      try {
        const ok = await adminVerifyPassword(password);
        if (ok) onSuccess(password);
        else setError(t('admin.wrongPassword'));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error');
      } finally {
        setBusy(false);
      }
    }
  };

  return (
    <section className="section-pad flex min-h-[80vh] items-center justify-center pt-32">
      <form onSubmit={submit} className="glass w-full max-w-sm rounded-3xl p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric-500/10 text-electric-300">
            {needsSetup ? <KeyRound size={18} /> : <Lock size={18} />}
          </span>
          <h1 className="font-display text-xl font-bold">
            {needsSetup ? t('admin.setupTitle') : t('admin.loginTitle')}
          </h1>
        </div>
        <p className="mt-3 text-sm text-ink-300">
          {needsSetup ? t('admin.setupDesc') : t('admin.loginDesc')}
        </p>

        <div className="mt-6 space-y-4">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('admin.password')}
              className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 pe-11 text-sm text-ink-100 outline-none transition-colors placeholder:text-ink-400 focus:border-electric-500/40 focus:bg-surface/[0.04]"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-300 hover:text-ink-100"
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {needsSetup && (
            <input
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t('admin.confirmPassword')}
              className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 text-sm text-ink-100 outline-none transition-colors placeholder:text-ink-400 focus:border-electric-500/40 focus:bg-surface/[0.04]"
            />
          )}
        </div>

        {error && <p className="mt-4 text-xs text-crimson-400">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="btn-primary mt-6 w-full justify-center disabled:opacity-50"
        >
          {busy ? '…' : needsSetup ? t('admin.createPassword') : t('admin.signIn')}
        </button>
      </form>
    </section>
  );
}

function AdminDashboard({
  password,
  onSignOut,
}: {
  password: string;
  onSignOut: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState<Tab>('posts');
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [postsError, setPostsError] = useState('');
  const [draft, setDraft] = useState<DraftPost>({ ...emptyDraft });

  useEffect(() => {
    let cancelled = false;
    const loadPosts = async () => {
      setLoadingPosts(true);
      setPostsError('');
      try {
        const { data, error } = await supabase
          .from('blog_posts')
          .select('*')
          .order('updated_at', { ascending: false });
        if (error) throw error;
        if (!cancelled) setPosts((data ?? []) as BlogPost[]);
      } catch (err) {
        if (!cancelled) {
          setPostsError(err instanceof Error ? err.message : 'Failed to load posts');
        }
      } finally {
        if (!cancelled) setLoadingPosts(false);
      }
    };
    loadPosts();
    return () => {
      cancelled = true;
    };
  }, []);

  const commentsLabel =
    i18n.language === 'ar' ? 'التعليقات' : i18n.language === 'fr' ? 'Commentaires' : 'Comments';
  const projectsLabel =
    i18n.language === 'ar' ? 'الأعمال' : i18n.language === 'fr' ? 'Portfolio' : 'Portfolio';

  return (
    <section className="section-pad relative py-24 pt-32 sm:py-32">
      <div className="container-narrow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold">{t('admin.title')}</h1>
          <button type="button" onClick={onSignOut} className="btn-ghost text-sm">
            {t('admin.signOut')}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['posts', t('admin.tabPosts'), <List key="l" size={15} />],
              ['editor', t('admin.tabEditor'), <Pencil key="p" size={15} />],
              ['projects', projectsLabel, <Briefcase key="pr" size={15} />],
              ['analytics', t('admin.tabAnalytics'), <BarChart3 key="b" size={15} />],
              ['comments', commentsLabel, <MessageSquare key="c" size={15} />],
            ] as [Tab, string, React.ReactNode][]
          ).map(([key, label, icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all ${
                tab === key
                  ? 'bg-electric-500 text-white shadow-glow-sm'
                  : 'border border-surface/10 bg-surface/[0.03] text-ink-200 hover:text-ink-100'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {tab === 'posts' && (
          <PostsTab
            password={password}
            posts={posts}
            loading={loadingPosts}
            error={postsError}
            setPosts={setPosts}
            onEdit={(p) => {
              setDraft({
                id: p.id,
                slug: p.slug,
                title: p.title,
                content_md: p.content_md,
                lang: p.lang,
                published: p.published,
                cover_image: p.cover_image ?? '',
                tags: p.tags ?? [],
              });
              setTab('editor');
            }}
            onNew={() => {
              setDraft({ ...emptyDraft });
              setTab('editor');
            }}
          />
        )}

        {tab === 'editor' && (
          <EditorTab
            key={draft.id ?? 'new'}
            password={password}
            draft={draft}
            onSaved={(p) => {
              setDraft({ ...emptyDraft });
              setTab('posts');
              setPosts((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
            }}
            onCancel={() => {
              setDraft({ ...emptyDraft });
              setTab('posts');
            }}
          />
        )}

        {tab === 'projects' && <ProjectsTab password={password} />}
        {tab === 'analytics' && <AnalyticsTab password={password} />}
        {tab === 'comments' && <CommentsTab password={password} />}
      </div>
    </section>
  );
}

function PostsTab({
  password,
  posts,
  loading,
  error,
  setPosts,
  onEdit,
  onNew,
}: {
  password: string;
  posts: BlogPost[];
  loading: boolean;
  error: string;
  setPosts: React.Dispatch<React.SetStateAction<BlogPost[]>>;
  onEdit: (p: BlogPost) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();

  const remove = async (id: string) => {
    if (!window.confirm(t('admin.confirmDelete'))) return;
    await adminDeletePost(password, id);
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const togglePublish = async (p: BlogPost) => {
    const updated = await adminUpsertPost(password, {
      id: p.id,
      slug: p.slug,
      title: p.title,
      content_md: p.content_md,
      lang: p.lang,
      published: !p.published,
      cover_image: p.cover_image ?? null,
      tags: p.tags ?? [],
    });
    setPosts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
  };

  return (
    <div className="mt-8">
      <button type="button" onClick={onNew} className="btn-primary">
        <FilePlus2 size={16} /> {t('admin.newPost')}
      </button>

      {loading && <p className="mt-8 text-sm text-ink-300">{t('admin.loading')}</p>}
      {error && <p className="mt-6 text-sm text-crimson-400">{error}</p>}

      {!loading && !error && (
        <div className="mt-6 space-y-3">
          {posts.length === 0 && (
            <p className="py-12 text-center text-sm text-ink-300">{t('admin.noPosts')}</p>
          )}
          {posts.map((p) => (
            <div key={p.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-4">
              {p.cover_image && (
                <img
                  src={p.cover_image}
                  alt=""
                  className="h-12 w-16 rounded-xl object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-semibold text-ink-100"
                  dir={p.lang === 'ar' ? 'rtl' : 'ltr'}
                >
                  {p.title}
                </p>
                <p className="mt-0.5 text-xs text-ink-300">
                  /blog/{p.slug} · {p.lang.toUpperCase()} ·{' '}
                  {p.published ? t('admin.published') : t('admin.draft')} · {p.views}{' '}
                  {t('admin.views')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => togglePublish(p)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  p.published
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-surface/[0.06] text-ink-200'
                }`}
              >
                {p.published ? <Check size={12} /> : <Send size={12} />}
                {p.published ? t('admin.unpublish') : t('admin.publish')}
              </button>
              <button
                type="button"
                onClick={() => onEdit(p)}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface/[0.06] px-3 py-1.5 text-xs font-medium text-ink-100 hover:bg-surface/[0.1]"
              >
                <Pencil size={12} /> {t('admin.edit')}
              </button>
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-crimson-500/10 px-3 py-1.5 text-xs font-medium text-crimson-400 hover:bg-crimson-500/20"
              >
                <Trash2 size={12} /> {t('admin.delete')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EditorTab({
  password,
  draft,
  onSaved,
  onCancel,
}: {
  password: string;
  draft: DraftPost;
  onSaved: (p: BlogPost) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState<DraftPost>(draft);
  const [tagInput, setTagInput] = useState('');
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isRtl = form.lang === 'ar';

  const addTagsFromText = (raw: string) => {
    const parts = raw
      .split(/[,،]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setForm((prev) => ({
      ...prev,
      tags: Array.from(new Set([...prev.tags, ...parts])),
    }));
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.filter((x) => x !== tag),
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadBlogImage(file);
      setForm((prev) => ({ ...prev, cover_image: url }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر رفع الصورة.'
            : 'Failed to upload image.',
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const insertFormat = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? form.content_md.length;
    const end = el.selectionEnd ?? form.content_md.length;
    const selected = form.content_md.slice(start, end) || placeholder;
    const next =
      form.content_md.slice(0, start) +
      before +
      selected +
      after +
      form.content_md.slice(end);
    setForm((prev) => ({ ...prev, content_md: next }));
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const save = async (publish: boolean) => {
    if (!form.title.trim()) {
      setError(
        form.lang === 'ar'
          ? 'يرجى كتابة عنوان المقال أولاً.'
          : 'Please enter a post title first.',
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const extraTags = tagInput
        .split(/[,،]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const finalTags = Array.from(new Set([...form.tags, ...extraTags]));
      const slug = form.slug.trim() || slugify(form.title);
      const saved = await adminUpsertPost(password, {
        id: form.id,
        slug,
        title: form.title.trim(),
        content_md: form.content_md,
        lang: form.lang,
        published: publish,
        cover_image: form.cover_image.trim() || null,
        tags: finalTags,
      });
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-8 space-y-5">
      <div>
        <label className="text-xs font-medium uppercase tracking-wider text-ink-300">
          {t('admin.postLang')}
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              ['ar', 'العربية (RTL)'],
              ['en', 'English (LTR)'],
              ['fr', 'Français (LTR)'],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setForm({ ...form, lang: code })}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-all ${
                form.lang === code
                  ? 'bg-electric-500 text-white shadow-glow-sm'
                  : 'border border-surface/10 bg-surface/[0.03] text-ink-200 hover:text-ink-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-ink-300">
            {t('admin.postTitle')}
          </label>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            dir={isRtl ? 'rtl' : 'ltr'}
            placeholder={isRtl ? 'اكتب عنوان المقال هنا…' : 'Article title…'}
            className="mt-2 w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 text-sm text-ink-100 outline-none focus:border-electric-500/40"
          />
        </div>
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-ink-300">
            {t('admin.postSlug')}
          </label>
          <input
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder="auto-from-title"
            className="mt-2 w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 font-mono text-sm text-ink-100 outline-none focus:border-electric-500/40"
            dir="ltr"
          />
        </div>
      </div>

      {/* Thumbnail / Cover Image */}
      <div className="rounded-2xl border border-surface/[0.06] bg-surface/[0.02] p-4">
        <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink-300">
          <ImageIcon size={14} />
          {isRtl ? 'الصورة المصغرة للمقال (اختياري)' : 'Cover Thumbnail (Optional)'}
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full border border-electric-500/30 bg-electric-500/10 px-4 py-2 text-xs font-medium text-electric-300 transition-colors hover:bg-electric-500/20 disabled:opacity-50"
          >
            <Upload size={14} />
            {uploading
              ? isRtl
                ? 'جارٍ الرفع…'
                : 'Uploading…'
              : isRtl
                ? 'رفع صورة من الجهاز'
                : 'Upload Image'}
          </button>
          <input
            value={form.cover_image}
            onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
            placeholder={isRtl ? 'أو الصق رابط الصورة هنا…' : 'Or paste image URL…'}
            dir="ltr"
            className="min-w-[200px] flex-1 rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2 text-xs text-ink-100 outline-none focus:border-electric-500/40"
          />
          {form.cover_image && (
            <button
              type="button"
              onClick={() => setForm({ ...form, cover_image: '' })}
              className="text-xs text-crimson-400 hover:underline"
            >
              {isRtl ? 'إزالة' : 'Remove'}
            </button>
          )}
        </div>
        {form.cover_image && (
          <img
            src={form.cover_image}
            alt="Cover preview"
            className="mt-3 max-h-44 rounded-xl border border-surface/[0.08] object-cover"
          />
        )}
      </div>

      {/* Topic Tags */}
      <div className="rounded-2xl border border-surface/[0.06] bg-surface/[0.02] p-4">
        <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink-300">
          <Tag size={14} />
          {isRtl ? 'الوسوم / المواضيع' : 'Topics / Tags'}
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault();
                addTagsFromText(tagInput);
              }
            }}
            dir={isRtl ? 'rtl' : 'ltr'}
            placeholder={
              isRtl
                ? 'اكتب الوسم واضغط Enter (مثلاً: تقنية، برمجة، ريادة)...'
                : 'Type a tag and press Enter (e.g. Tech, Design)...'
            }
            className="min-w-[220px] flex-1 rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2 text-xs text-ink-100 outline-none focus:border-electric-500/40"
          />
          <button
            type="button"
            onClick={() => addTagsFromText(tagInput)}
            className="rounded-full border border-surface/10 bg-surface/[0.05] px-4 py-2 text-xs font-medium text-ink-100 hover:bg-surface/[0.1]"
          >
            {isRtl ? 'إضافة' : 'Add'}
          </button>
        </div>
        {form.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {form.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full bg-electric-500/15 px-3 py-1 text-xs font-medium text-electric-300"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  className="hover:text-white"
                  aria-label={`Remove ${tag}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-medium uppercase tracking-wider text-ink-300">
            {t('admin.postContent')}
          </label>
          <div className="flex items-center gap-1 rounded-full border border-surface/10 bg-surface/[0.03] p-1">
            <button
              type="button"
              onClick={() => setPreview(false)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                !preview ? 'bg-electric-500 text-white' : 'text-ink-300 hover:text-ink-100'
              }`}
            >
              <Pencil size={12} /> {isRtl ? 'كتابة' : 'Write'}
            </button>
            <button
              type="button"
              onClick={() => setPreview(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                preview ? 'bg-electric-500 text-white' : 'text-ink-300 hover:text-ink-100'
              }`}
            >
              <Eye size={12} /> {isRtl ? 'معاينة' : 'Preview'}
            </button>
          </div>
        </div>

        {!preview && (
          <div className="mt-2 flex flex-wrap items-center gap-1 rounded-t-2xl border border-b-0 border-surface/[0.06] bg-surface/[0.04] px-3 py-2">
            <ToolbarBtn
              label="H2"
              title="Heading"
              onClick={() => insertFormat('\n## ', '\n', isRtl ? 'عنوان فرعي' : 'Heading')}
            >
              <Heading2 size={14} />
            </ToolbarBtn>
            <ToolbarBtn
              label="Bold"
              title="Bold"
              onClick={() => insertFormat('**', '**', isRtl ? 'نص عريض' : 'bold text')}
            >
              <Bold size={14} />
            </ToolbarBtn>
            <ToolbarBtn
              label="Italic"
              title="Italic"
              onClick={() => insertFormat('*', '*', isRtl ? 'نص مائل' : 'italic text')}
            >
              <Italic size={14} />
            </ToolbarBtn>
            <ToolbarBtn
              label="Quote"
              title="Quote"
              onClick={() => insertFormat('\n> ', '\n', isRtl ? 'اقتباس' : 'Quote')}
            >
              <Quote size={14} />
            </ToolbarBtn>
            <ToolbarBtn
              label="List"
              title="Bullet List"
              onClick={() => insertFormat('\n- ', '\n', isRtl ? 'عنصر' : 'List item')}
            >
              <List size={14} />
            </ToolbarBtn>
            <ToolbarBtn
              label="Numbered"
              title="Numbered List"
              onClick={() => insertFormat('\n1. ', '\n', isRtl ? 'عنصر' : 'List item')}
            >
              <ListOrdered size={14} />
            </ToolbarBtn>
            <ToolbarBtn
              label="Link"
              title="Link"
              onClick={() => insertFormat('[', '](https://)', isRtl ? 'نص الرابط' : 'link text')}
            >
              <LinkIcon size={14} />
            </ToolbarBtn>
          </div>
        )}

        {!preview ? (
          <textarea
            ref={textareaRef}
            value={form.content_md}
            onChange={(e) => setForm({ ...form, content_md: e.target.value })}
            rows={16}
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{ textAlign: isRtl ? 'right' : 'left' }}
            className="w-full resize-y rounded-b-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 text-base leading-relaxed text-ink-100 outline-none focus:border-electric-500/40"
            placeholder={
              isRtl
                ? 'ابدأ الكتابة هنا… يمكنك استخدام أزرار التنسيق بالأعلى.'
                : 'Start writing here… You can use the formatting buttons above.'
            }
          />
        ) : (
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{ textAlign: isRtl ? 'right' : 'left' }}
            className="mt-2 min-h-[24rem] rounded-2xl border border-surface/[0.06] bg-surface/[0.02] p-6"
          >
            {form.content_md.trim() ? (
              <Markdown content={form.content_md} />
            ) : (
              <p className="text-sm text-ink-400">
                {isRtl ? 'لا يوجد محتوى للمعاينة بعد.' : 'Nothing to preview yet.'}
              </p>
            )}
          </div>
        )}

        <p className="mt-2 text-xs text-ink-300">
          {t('admin.readingTime')}: {readingTimeMinutes(form.content_md)} {t('blog.readTime')}
        </p>
      </div>

      {error && <p className="text-xs text-crimson-400">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy || uploading}
          onClick={() => save(true)}
          className="btn-primary disabled:opacity-50"
        >
          <Check size={16} /> {t('admin.savePublish')}
        </button>
        <button
          type="button"
          disabled={busy || uploading}
          onClick={() => save(false)}
          className="btn-ghost disabled:opacity-50"
        >
          {t('admin.saveDraft')}
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost">
          <X size={16} /> {t('admin.cancel')}
        </button>
      </div>
    </div>
  );
}

function ToolbarBtn({
  children,
  label,
  title,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-200 transition-colors hover:bg-surface/[0.08] hover:text-ink-100"
    >
      {children}
    </button>
  );
}

function AnalyticsTab({ password }: { password: string }) {
  const { t } = useTranslation();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalytics(password)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Error'));
  }, [password]);

  if (error) return <p className="mt-8 text-sm text-crimson-400">{error}</p>;
  if (!data) return <p className="mt-8 text-sm text-ink-300">{t('admin.loading')}</p>;

  const maxDaily = Math.max(1, ...data.dailyVisits.map((d) => d.count));
  const topPosts = [...(data.posts ?? [])].sort((a, b) => b.views - a.views).slice(0, 5);

  return (
    <div className="mt-8 space-y-8">
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label={t('admin.totalVisits')} value={data.totalVisits} />
        <StatCard label={t('admin.totalPostViews')} value={data.totalPostViews} />
        <StatCard label={t('admin.postCount')} value={data.postCount} />
        <StatCard label={t('admin.publishedCount')} value={data.publishedCount} />
      </div>

      <div className="glass rounded-3xl p-6">
        <h3 className="font-display text-base font-bold">{t('admin.visitsOverTime')}</h3>
        <div className="mt-6 flex h-36 items-end gap-1.5">
          {data.dailyVisits.map((d) => (
            <div key={d.day} className="group relative flex-1">
              <div
                className="w-full rounded-t bg-gradient-to-t from-electric-600 to-electric-400 transition-all"
                style={{ height: `${Math.max(4, (d.count / maxDaily) * 100)}%` }}
              />
              <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink-800 px-2 py-0.5 text-[10px] text-ink-100 group-hover:block">
                {d.day.slice(5)}: {d.count}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink-300">{t('admin.last30days')}</p>
      </div>

      <div className="glass rounded-3xl p-6">
        <h3 className="font-display text-base font-bold">{t('admin.topPosts')}</h3>
        <div className="mt-5 space-y-3">
          {topPosts.length === 0 && <p className="text-sm text-ink-300">{t('admin.noPosts')}</p>}
          {topPosts.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3">
              <span className="w-5 text-center font-mono text-xs text-ink-300">{i + 1}</span>
              <Link
                to={`/blog/${p.slug}`}
                className="min-w-0 flex-1 truncate text-sm text-ink-100 hover:text-electric-300"
              >
                {p.title}
              </Link>
              <span className="font-mono text-xs text-electric-300">{p.views}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CommentsTab({ password }: { password: string }) {
  const { t, i18n } = useTranslation();
  const [comments, setComments] = useState<AdminComment[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminListComments(password)
      .then(setComments)
      .catch((err) => setError(err instanceof Error ? err.message : 'Error'));
  }, [password]);

  const remove = async (id: string) => {
    await adminDeleteComment(password, id);
    setComments((prev) => (prev ? prev.filter((c) => c.id !== id) : prev));
  };

  if (error) return <p className="mt-8 text-sm text-crimson-400">{error}</p>;
  if (!comments) return <p className="mt-8 text-sm text-ink-300">{t('admin.loading')}</p>;

  const emptyText = i18n.language === 'ar' ? 'لا توجد تعليقات بعد.' : 'No comments yet.';

  return (
    <div className="mt-8 space-y-3">
      {comments.length === 0 && (
        <p className="py-12 text-center text-sm text-ink-300">{emptyText}</p>
      )}
      {comments.map((c) => (
        <div
          key={c.id}
          className="glass flex flex-wrap items-start justify-between gap-3 rounded-2xl p-4"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-ink-100">{c.author_name}</span>
              <span className="text-ink-400">·</span>
              <Link to={`/blog/${c.post_slug}`} className="text-electric-300 hover:underline">
                {c.post_title}
              </Link>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-ink-200">{c.content}</p>
          </div>
          <button
            type="button"
            onClick={() => remove(c.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-crimson-500/10 px-3 py-1.5 text-xs font-medium text-crimson-400 hover:bg-crimson-500/20"
          >
            <Trash2 size={12} /> {t('admin.delete')}
          </button>
        </div>
      ))}
    </div>
  );
}


function ProjectsTab({ password }: { password: string }) {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [dbProjects, setDbProjects] = useState<DbProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{
    id?: string;
    slug: string;
    category_key: 'web' | 'editorial' | 'brand' | 'marketing';
    title_ar: string;
    title_en: string;
    title_fr: string;
    description_ar: string;
    description_en: string;
    description_fr: string;
    tagsText: string;
    image: string;
    link: string;
    year: string;
    client: string;
    published: boolean;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    supabase
      .from('portfolio_projects')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => setDbProjects((data ?? []) as DbProject[]))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const startNew = () => {
    setError('');
    setEditing({
      slug: '',
      category_key: 'web',
      title_ar: '',
      title_en: '',
      title_fr: '',
      description_ar: '',
      description_en: '',
      description_fr: '',
      tagsText: '',
      image: '',
      link: '',
      year: String(new Date().getFullYear()),
      client: '',
      published: true,
    });
  };

  const editDb = (p: DbProject) => {
    setError('');
    setEditing({
      id: p.id,
      slug: p.slug,
      category_key: p.category_key,
      title_ar: p.title_ar,
      title_en: p.title_en,
      title_fr: p.title_fr,
      description_ar: p.description_ar,
      description_en: p.description_en,
      description_fr: p.description_fr,
      tagsText: (p.tags ?? []).join(', '),
      image: p.image,
      link: p.link,
      year: p.year,
      client: p.client,
      published: p.published,
    });
  };

  const editStatic = (p: (typeof staticProjects)[number]) => {
    setError('');
    setEditing({
      slug: p.slug,
      category_key: p.categoryKey,
      title_ar: t(`projects.items.${p.slug}.title`, { lng: 'ar' }),
      title_en: t(`projects.items.${p.slug}.title`, { lng: 'en' }),
      title_fr: t(`projects.items.${p.slug}.title`, { lng: 'fr' }),
      description_ar: t(`projects.items.${p.slug}.description`, { lng: 'ar' }),
      description_en: t(`projects.items.${p.slug}.description`, { lng: 'en' }),
      description_fr: t(`projects.items.${p.slug}.description`, { lng: 'fr' }),
      tagsText: p.tags.join(', '),
      image: p.image,
      link: p.link,
      year: p.year,
      client: p.client,
      published: true,
    });
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const url = await uploadBlogImage(file);
      setEditing({ ...editing, image: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (imgInputRef.current) imgInputRef.current.value = '';
    }
  };

  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const baseTitle = editing.title_en || editing.title_ar || editing.title_fr;
    if (!baseTitle.trim()) {
      setError(isAr ? 'يرجى كتابة عنوان المشروع.' : 'Please enter a project title.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const slug = editing.slug.trim() || slugify(baseTitle);
      const tags = editing.tagsText
        .split(/[,،]/)
        .map((x) => x.trim())
        .filter(Boolean);
      const saved = await adminUpsertProject(password, {
        id: editing.id,
        slug,
        category_key: editing.category_key,
        title_ar: editing.title_ar,
        title_en: editing.title_en,
        title_fr: editing.title_fr,
        description_ar: editing.description_ar,
        description_en: editing.description_en,
        description_fr: editing.description_fr,
        tags,
        image: editing.image,
        link: editing.link || '#',
        year: editing.year || '2026',
        client: editing.client,
        published: editing.published,
      });
      setDbProjects((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(isAr ? 'حذف هذا المشروع؟' : 'Delete this project?')) return;
    await adminDeleteProject(password, id);
    setDbProjects((prev) => prev.filter((p) => p.id !== id));
  };

  if (editing) {
    return (
      <form onSubmit={saveProject} className="mt-8 space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs text-ink-300">{isAr ? 'التصنيف' : 'Category'}</label>
            <select
              value={editing.category_key}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  category_key: e.target.value as 'web' | 'editorial' | 'brand' | 'marketing',
                })
              }
              className="mt-1.5 w-full rounded-2xl border border-surface/[0.06] bg-ink-900 px-4 py-2.5 text-sm text-ink-100 outline-none"
            >
              <option value="web">Web</option>
              <option value="editorial">Editorial</option>
              <option value="brand">Brand</option>
              <option value="marketing">Marketing</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-ink-300">{isAr ? 'العميل' : 'Client'}</label>
            <input
              value={editing.client}
              onChange={(e) => setEditing({ ...editing, client: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-ink-300">{isAr ? 'السنة' : 'Year'}</label>
            <input
              value={editing.year}
              onChange={(e) => setEditing({ ...editing, year: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <input
            value={editing.title_ar}
            onChange={(e) => setEditing({ ...editing, title_ar: e.target.value })}
            placeholder="العنوان بالعربية"
            dir="rtl"
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
          <input
            value={editing.title_en}
            onChange={(e) => setEditing({ ...editing, title_en: e.target.value })}
            placeholder="Title in English"
            dir="ltr"
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
          <input
            value={editing.title_fr}
            onChange={(e) => setEditing({ ...editing, title_fr: e.target.value })}
            placeholder="Titre en français"
            dir="ltr"
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <textarea
            value={editing.description_ar}
            onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })}
            placeholder="الوصف بالعربية"
            dir="rtl"
            rows={3}
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
          <textarea
            value={editing.description_en}
            onChange={(e) => setEditing({ ...editing, description_en: e.target.value })}
            placeholder="Description in English"
            dir="ltr"
            rows={3}
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
          <textarea
            value={editing.description_fr}
            onChange={(e) => setEditing({ ...editing, description_fr: e.target.value })}
            placeholder="Description en français"
            dir="ltr"
            rows={3}
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={editing.tagsText}
            onChange={(e) => setEditing({ ...editing, tagsText: e.target.value })}
            placeholder={isAr ? 'التقنيات / الوسوم (React, Design...)' : 'Tags (comma separated)'}
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
          <input
            value={editing.link}
            onChange={(e) => setEditing({ ...editing, link: e.target.value })}
            placeholder="https://project-link.com"
            dir="ltr"
            className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={imgInputRef}
            type="file"
            accept="image/*"
            onChange={handleImage}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => imgInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full border border-electric-500/30 bg-electric-500/10 px-4 py-2 text-xs font-medium text-electric-300"
          >
            <Upload size={14} />
            {uploading ? '…' : isAr ? 'رفع صورة المشروع' : 'Upload image'}
          </button>
          <input
            value={editing.image}
            onChange={(e) => setEditing({ ...editing, image: e.target.value })}
            placeholder={isAr ? 'أو رابط الصورة…' : 'Or image URL…'}
            dir="ltr"
            className="min-w-[200px] flex-1 rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2 text-xs text-ink-100 outline-none"
          />
        </div>
        {editing.image && (
          <img src={editing.image} alt="" className="max-h-36 rounded-xl object-cover" />
        )}

        {error && <p className="text-xs text-crimson-400">{error}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={busy || uploading} className="btn-primary text-xs">
            <Check size={14} /> {isAr ? 'حفظ المشروع' : 'Save project'}
          </button>
          <button type="button" onClick={() => setEditing(null)} className="btn-ghost text-xs">
            <X size={14} /> {t('admin.cancel')}
          </button>
        </div>
      </form>
    );
  }

  const overriddenSlugs = new Set(dbProjects.map((p) => p.slug));
  const remainingStatic = staticProjects.filter((p) => !overriddenSlugs.has(p.slug));

  return (
    <div className="mt-8">
      <button type="button" onClick={startNew} className="btn-primary">
        <FilePlus2 size={16} /> {isAr ? 'مشروع جديد' : 'New project'}
      </button>

      {loading && <p className="mt-6 text-sm text-ink-300">{t('admin.loading')}</p>}

      <div className="mt-6 space-y-3">
        {dbProjects.map((p) => (
          <div key={p.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-4">
            {p.image && <img src={p.image} alt="" className="h-12 w-16 rounded-xl object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-100">
                {p.title_ar || p.title_en || p.slug}
              </p>
              <p className="text-xs text-ink-300">
                {p.category_key} · {p.year} · {p.client}
              </p>
            </div>
            <button
              type="button"
              onClick={() => editDb(p)}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface/[0.06] px-3 py-1.5 text-xs font-medium text-ink-100"
            >
              <Pencil size={12} /> {t('admin.edit')}
            </button>
            <button
              type="button"
              onClick={() => remove(p.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-crimson-500/10 px-3 py-1.5 text-xs font-medium text-crimson-400"
            >
              <Trash2 size={12} /> {t('admin.delete')}
            </button>
          </div>
        ))}

        {remainingStatic.map((p) => (
          <div key={p.slug} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-4 opacity-85">
            {p.image && <img src={p.image} alt="" className="h-12 w-16 rounded-xl object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-100">
                {t(`projects.items.${p.slug}.title`)}
              </p>
              <p className="text-xs text-ink-300">
                {p.categoryKey} · {p.year} · {p.client}
              </p>
            </div>
            <button
              type="button"
              onClick={() => editStatic(p)}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface/[0.06] px-3 py-1.5 text-xs font-medium text-ink-100"
            >
              <Pencil size={12} /> {isAr ? 'تعديل' : 'Edit'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-xs uppercase tracking-wider text-ink-300">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink-100">{value}</p>
    </div>
  );
}