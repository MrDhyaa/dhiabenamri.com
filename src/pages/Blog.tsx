import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, Flame, Languages, Tag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Reveal from '../components/Reveal';
import { fetchPublishedPosts, readingTimeMinutes, type BlogPost } from '../lib/blog';

const LANG_FILTERS = ['all', 'ar', 'en', 'fr'] as const;
const PAGE_SIZE = 6;

const LANG_LABEL: Record<string, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
};

function formatDate(iso: string | null, lang: string): string {
  if (!iso) return '';
  const locale = lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr-FR' : 'en-US';
  return new Date(iso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function Blog() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<(typeof LANG_FILTERS)[number]>('all');
  const [selectedTag, setSelectedTag] = useState<string>(searchParams.get('tag') || 'all');
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    fetchPublishedPosts()
      .then(setPosts)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const tagParam = searchParams.get('tag') || 'all';
    setSelectedTag(tagParam);
  }, [searchParams]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => (p.tags ?? []).forEach((tag) => set.add(tag)));
    return Array.from(set);
  }, [posts]);

  const mostRead = useMemo(
    () => [...posts].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, 3),
    [posts],
  );

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (filter !== 'all' && p.lang !== filter) return false;
      if (selectedTag !== 'all' && !(p.tags ?? []).includes(selectedTag)) return false;
      return true;
    });
  }, [posts, filter, selectedTag]);

  const shown = filtered.slice(0, visible);
  const uiLang = (i18n.language?.slice(0, 2) as 'ar' | 'en' | 'fr') || 'en';
  const mostReadLabel =
    uiLang === 'ar' ? 'الأكثر قراءة' : uiLang === 'fr' ? 'Les plus lus' : 'Most Read';
  const allTopicsLabel =
    uiLang === 'ar' ? 'كل المواضيع' : uiLang === 'fr' ? 'Tous les sujets' : 'All topics';

  const selectTag = (tag: string) => {
    setSelectedTag(tag);
    setVisible(PAGE_SIZE);
    if (tag === 'all') searchParams.delete('tag');
    else searchParams.set('tag', tag);
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <section className="section-pad relative py-24 pt-32 sm:py-32">
      <div className="container-narrow">
        <div className="flex flex-col items-center text-center">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-electric-500/20 bg-electric-500/5 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-electric-300">
              <span className="h-1.5 w-1.5 rounded-full bg-electric-400 animate-pulse-glow" />
              {t('blog.eyebrow')}
            </span>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.1] sm:text-5xl">
              {t('blog.title')}
            </h1>
          </Reveal>
        </div>

        {/* Language filters */}
        <Reveal delay={0.1}>
          <div className="mt-10 flex flex-wrap justify-center gap-2">
            {LANG_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFilter(f);
                  setVisible(PAGE_SIZE);
                }}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-all ${
                  filter === f
                    ? 'bg-electric-500 text-white shadow-glow-sm'
                    : 'border border-surface/10 bg-surface/[0.03] text-ink-200 hover:text-ink-100'
                }`}
              >
                {f === 'all' ? t('blog.all') : LANG_LABEL[f]}
              </button>
            ))}
          </div>
        </Reveal>

        {/* Topic Tag filters */}
        {allTags.length > 0 && (
          <Reveal delay={0.12}>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => selectTag('all')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs transition-all ${
                  selectedTag === 'all'
                    ? 'bg-surface/15 text-ink-100'
                    : 'text-ink-300 hover:text-ink-100'
                }`}
              >
                <Tag size={11} />
                {allTopicsLabel}
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => selectTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs transition-all ${
                    selectedTag === tag
                      ? 'bg-electric-500/20 text-electric-300 ring-1 ring-electric-500/40'
                      : 'border border-surface/10 bg-surface/[0.02] text-ink-300 hover:text-ink-100'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </Reveal>
        )}

        {/* Most Read section */}
        {!loading && mostRead.length > 0 && filter === 'all' && selectedTag === 'all' && (
          <Reveal delay={0.14}>
            <div className="mt-10 rounded-3xl border border-surface/[0.06] bg-surface/[0.02] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-electric-300">
                <Flame size={14} />
                {mostReadLabel}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {mostRead.map((p, idx) => (
                  <Link
                    key={p.id}
                    to={`/blog/${p.slug}`}
                    dir={p.lang === 'ar' ? 'rtl' : 'ltr'}
                    className="group rounded-2xl border border-surface/[0.05] bg-surface/[0.02] p-3.5 transition-colors hover:border-electric-500/30"
                  >
                    <div className="flex items-center justify-between text-[11px] text-ink-400">
                      <span className="font-mono">0{idx + 1}</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye size={11} /> {p.views}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-ink-100 group-hover:text-electric-300">
                      {p.title}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        )}

        <div className="mt-12 space-y-5">
          {loading && (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-3xl bg-surface/[0.04]" />
              ))}
            </div>
          )}

          {error && <p className="text-center text-sm text-crimson-400">{t('blog.loadError')}</p>}

          {!loading && !error && shown.length === 0 && (
            <p className="py-16 text-center text-sm text-ink-300">{t('blog.empty')}</p>
          )}

          {shown.map((post, i) => {
            const rtl = post.lang === 'ar';
            return (
              <Reveal key={post.id} delay={Math.min(i * 0.05, 0.3)}>
                <Link to={`/blog/${post.slug}`} className="group block">
                  <article
                    dir={rtl ? 'rtl' : 'ltr'}
                    style={{ textAlign: rtl ? 'right' : 'left' }}
                    className="glass flex flex-col gap-5 rounded-3xl p-6 transition-all hover:border-electric-500/30 sm:flex-row sm:items-center sm:p-7"
                  >
                    {post.cover_image && (
                      <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl sm:w-44">
                        <img
                          src={post.cover_image}
                          alt={post.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-ink-300">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-electric-500/10 px-2.5 py-1 font-medium text-electric-300">
                          <Languages size={11} />
                          {LANG_LABEL[post.lang]}
                        </span>
                        <span>{formatDate(post.published_at, post.lang)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {readingTimeMinutes(post.content_md)} {t('blog.readTime')}
                        </span>
                      </div>
                      <h2 className="mt-3 font-display text-xl font-bold leading-snug transition-colors group-hover:text-electric-300 sm:text-2xl">
                        {post.title}
                      </h2>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-200">
                        {post.content_md.replace(/[#>*`[\]()!-]/g, ' ').slice(0, 180)}
                      </p>
                      {post.tags && post.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {post.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-surface/[0.05] px-2.5 py-0.5 text-[11px] text-ink-300"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-electric-300">
                        {t('blog.readMore')} <ArrowRight size={13} className="rtl-flip" />
                      </span>
                    </div>
                  </article>
                </Link>
              </Reveal>
            );
          })}
        </div>

        {!loading && visible < filtered.length && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
              className="btn-ghost"
            >
              {t('blog.loadMore')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}