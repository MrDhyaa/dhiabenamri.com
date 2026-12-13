import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Languages } from 'lucide-react';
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
  const { t } = useTranslation();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<(typeof LANG_FILTERS)[number]>('all');
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    fetchPublishedPosts()
      .then(setPosts)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (filter === 'all' ? posts : posts.filter((p) => p.lang === filter)),
    [posts, filter],
  );
  const shown = filtered.slice(0, visible);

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

        <div className="mt-14 space-y-5">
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

          {shown.map((post, i) => (
            <Reveal key={post.id} delay={Math.min(i * 0.05, 0.3)}>
              <Link to={`/blog/${post.slug}`} className="group block">
                <article className="glass rounded-3xl p-7 transition-all hover:border-electric-500/30 sm:p-8">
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
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-electric-300">
                    {t('blog.readMore')} <ArrowRight size={13} className="rtl-flip" />
                  </span>
                </article>
              </Link>
            </Reveal>
          ))}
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
