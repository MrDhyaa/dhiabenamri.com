import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  Check,
  Eye,
  EyeOff,
  FilePlus2,
  KeyRound,
  List,
  Lock,
  Pencil,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  adminDeletePost,
  adminIsConfigured,
  adminSetupPassword,
  adminVerifyPassword,
  fetchAnalytics,
  adminUpsertPost,
  readingTimeMinutes,
  type AnalyticsData,
  type BlogPost,
} from '../lib/blog';

type Tab = 'posts' | 'editor' | 'analytics';

const emptyDraft = {
  id: undefined as string | undefined,
  slug: '',
  title: '',
  content_md: '',
  lang: 'en' as 'ar' | 'en' | 'fr',
  published: false,
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export default function Admin() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [authed, setAuthed] = useState(false);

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

  if (!authed) {
    return (
      <AdminLogin
        needsSetup={configured === false}
        onSuccess={() => setAuthed(true)}
      />
    );
  }

  return <AdminDashboard onSignOut={() => setAuthed(false)} />;
}

function AdminLogin({ needsSetup, onSuccess }: { needsSetup: boolean; onSuccess: () => void }) {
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
        onSuccess();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error');
      } finally {
        setBusy(false);
      }
    } else {
      setBusy(true);
      try {
        const ok = await adminVerifyPassword(password);
        if (ok) onSuccess();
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

        <button type="submit" disabled={busy} className="btn-primary mt-6 w-full justify-center disabled:opacity-50">
          {busy ? '…' : needsSetup ? t('admin.createPassword') : t('admin.signIn')}
        </button>
      </form>
    </section>
  );
}

function AdminDashboard({ onSignOut }: { onSignOut: () => void }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('posts');
  const [password, setPassword] = useState('');
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [draft, setDraft] = useState<typeof emptyDraft | null>(null);

  const signOut = () => {
    setPassword('');
    onSignOut();
  };

  return (
    <section className="section-pad relative py-24 pt-32 sm:py-32">
      <div className="container-narrow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold">{t('admin.title')}</h1>
          <button type="button" onClick={signOut} className="btn-ghost text-sm">
            {t('admin.signOut')}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['posts', t('admin.tabPosts'), <List key="l" size={15} />],
              ['editor', t('admin.tabEditor'), <Pencil key="p" size={15} />],
              ['analytics', t('admin.tabAnalytics'), <BarChart3 key="b" size={15} />],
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

        {!password && (
          <PasswordGate onUnlock={setPassword} />
        )}

        {password && posts === null && (
          <p className="mt-10 text-sm text-ink-300">{t('admin.loading')}</p>
        )}

        {password && posts !== null && tab === 'posts' && (
          <PostsTab
            password={password}
            posts={posts}
            setPosts={setPosts}
            onEdit={(p) => {
              setDraft({
                id: p.id,
                slug: p.slug,
                title: p.title,
                content_md: p.content_md,
                lang: p.lang,
                published: p.published,
              });
              setTab('editor');
            }}
            onNew={() => {
              setDraft({ ...emptyDraft });
              setTab('editor');
            }}
          />
        )}

        {password && tab === 'editor' && draft && (
          <EditorTab
            password={password}
            draft={draft}
            onSaved={(p) => {
              setDraft(null);
              setTab('posts');
              setPosts((prev) =>
                prev ? [p, ...prev.filter((x) => x.id !== p.id)] : prev,
              );
            }}
            onCancel={() => {
              setDraft(null);
              setTab('posts');
            }}
          />
        )}

        {password && tab === 'analytics' && <AnalyticsTab password={password} />}
      </div>
    </section>
  );
}

function PasswordGate({ onUnlock }: { onUnlock: (pw: string) => void }) {
  const { t } = useTranslation();
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const ok = await adminVerifyPassword(pw);
      if (ok) onUnlock(pw);
      else setError(t('admin.wrongPassword'));
    } catch {
      setError(t('admin.wrongPassword'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="glass mt-8 max-w-sm rounded-3xl p-6">
      <p className="text-sm text-ink-300">{t('admin.confirmToContinue')}</p>
      <input
        type="password"
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        placeholder={t('admin.password')}
        className="mt-4 w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 text-sm text-ink-100 outline-none transition-colors placeholder:text-ink-400 focus:border-electric-500/40"
      />
      {error && <p className="mt-2 text-xs text-crimson-400">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary mt-4 w-full justify-center disabled:opacity-50">
        {t('admin.unlock')}
      </button>
    </form>
  );
}

function PostsTab({
  password,
  posts,
  setPosts,
  onEdit,
  onNew,
}: {
  password: string;
  posts: BlogPost[];
  setPosts: React.Dispatch<React.SetStateAction<BlogPost[] | null>>;
  onEdit: (p: BlogPost) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();

  const load = () => {
    import('../lib/blog').then(async ({ supabase }) => {
      const { data } = await supabase
        .from('blog_posts')
        .select('*')
        .order('updated_at', { ascending: false });
      setPosts((data ?? []) as BlogPost[]);
    });
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async (id: string) => {
    if (!window.confirm(t('admin.confirmDelete'))) return;
    await adminDeletePost(password, id);
    setPosts((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
  };

  const togglePublish = async (p: BlogPost) => {
    const updated = await adminUpsertPost(password, {
      id: p.id,
      slug: p.slug,
      title: p.title,
      content_md: p.content_md,
      lang: p.lang,
      published: !p.published,
    });
    setPosts((prev) => (prev ? prev.map((x) => (x.id === updated.id ? updated : x)) : prev));
  };

  return (
    <div className="mt-8">
      <button type="button" onClick={onNew} className="btn-primary">
        <FilePlus2 size={16} /> {t('admin.newPost')}
      </button>

      <div className="mt-6 space-y-3">
        {posts.length === 0 && (
          <p className="py-12 text-center text-sm text-ink-300">{t('admin.noPosts')}</p>
        )}
        {posts.map((p) => (
          <div key={p.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-100">{p.title}</p>
              <p className="mt-0.5 text-xs text-ink-300">
                /blog/{p.slug} · {p.lang.toUpperCase()} ·{' '}
                {p.published ? t('admin.published') : t('admin.draft')} · {p.views} {t('admin.views')}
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
  draft: typeof emptyDraft;
  onSaved: (p: BlogPost) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (publish: boolean) => {
    setBusy(true);
    setError('');
    try {
      const slug = form.slug.trim() || slugify(form.title);
      const saved = await adminUpsertPost(password, {
        id: form.id,
        slug,
        title: form.title.trim(),
        content_md: form.content_md,
        lang: form.lang,
        published: publish,
      });
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
      setBusy(false);
    }
  };

  return (
    <div className="mt-8 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-ink-300">
            {t('admin.postTitle')}
          </label>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="mt-2 w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 text-sm text-ink-100 outline-none focus:border-electric-500/40"
            dir="auto"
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

      <div>
        <label className="text-xs font-medium uppercase tracking-wider text-ink-300">
          {t('admin.postLang')}
        </label>
        <div className="mt-2 flex gap-2">
          {(
            [
              ['en', 'English'],
              ['fr', 'Français'],
              ['ar', 'العربية'],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setForm({ ...form, lang: code })}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-all ${
                form.lang === code
                  ? 'bg-electric-500 text-white'
                  : 'border border-surface/10 bg-surface/[0.03] text-ink-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-wider text-ink-300">
          {t('admin.postContent')}
        </label>
        <textarea
          value={form.content_md}
          onChange={(e) => setForm({ ...form, content_md: e.target.value })}
          rows={16}
          dir="auto"
          className="mt-2 w-full resize-y rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 font-mono text-sm leading-relaxed text-ink-100 outline-none focus:border-electric-500/40"
          placeholder={'# Heading\n\nWrite in **Markdown**…'}
        />
        <p className="mt-2 text-xs text-ink-300">
          {t('admin.readingTime')}: {readingTimeMinutes(form.content_md)} {t('blog.readTime')}
        </p>
      </div>

      {error && <p className="text-xs text-crimson-400">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => save(true)} className="btn-primary disabled:opacity-50">
          <Check size={16} /> {t('admin.savePublish')}
        </button>
        <button type="button" disabled={busy} onClick={() => save(false)} className="btn-ghost disabled:opacity-50">
          {t('admin.saveDraft')}
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost">
          <X size={16} /> {t('admin.cancel')}
        </button>
      </div>
    </div>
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
  const topPosts = [...data.posts].sort((a, b) => b.views - a.views).slice(0, 5);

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
              <Link to={`/blog/${p.slug}`} className="min-w-0 flex-1 truncate text-sm text-ink-100 hover:text-electric-300">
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

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-xs uppercase tracking-wider text-ink-300">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink-100">{value}</p>
    </div>
  );
}
