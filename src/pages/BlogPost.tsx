import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Languages, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Reveal from '../components/Reveal';
import Markdown from '../components/Markdown';
import { fetchPublishedPosts, fetchPostBySlug, readingTimeMinutes, type BlogPost } from '../lib/blog';

const LANG_LABEL: Record<string, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
};

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [neighbors, setNeighbors] = useState<{ prev: BlogPost | null; next: BlogPost | null }>({
    prev: null,
    next: null,
  });

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    Promise.all([fetchPostBySlug(slug), fetchPublishedPosts()])
      .then(([p, all]) => {
        if (cancelled) return;
        setPost(p);
        if (!p) setNotFound(true);
        else {
          const idx = all.findIndex((x) => x.id === p.id);
          setNeighbors({
            prev: idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null,
            next: idx > 0 ? all[idx - 1] : null,
          });
          import('../lib/blog').then(({ recordPostView }) =>
            recordPostView(p.slug).catch(() => {}),
          );
        }
      })
      .catch(() => !cancelled && setNotFound(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (post) {
      document.documentElement.dir = post.lang === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = post.lang;
    }
    return () => {
      const current = localStorage.getItem('mrdyan_lang') || 'en';
      document.documentElement.dir = current === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = current;
    };
  }, [post]);

  const dateLabel = useMemo(() => {
    if (!post?.published_at) return '';
    const locale = post.lang === 'ar' ? 'ar' : post.lang === 'fr' ? 'fr-FR' : 'en-US';
    return new Date(post.published_at).toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, [post]);

  if (notFound) return <Navigate to="/blog" replace />;

  const rtl = post?.lang === 'ar';

  return (
    <section className="section-pad relative py-16 pt-28 sm:py-24">
      <div className="mx-auto w-full max-w-[720px] px-5 sm:px-0">
        {loading && (
          <div className="space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded-xl bg-surface/[0.05]" />
            <div className="h-4 w-1/3 animate-pulse rounded-lg bg-surface/[0.04]" />
            <div className="mt-10 space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-4 animate-pulse rounded bg-surface/[0.03]" />
              ))}
            </div>
          </div>
        )}

        {post && (
          <article dir={rtl ? 'rtl' : 'ltr'} style={{ textAlign: rtl ? 'right' : 'left' }}>
            <Reveal>
              <Link
                to="/blog"
                className="inline-flex items-center gap-2 text-sm text-ink-300 transition-colors hover:text-ink-100"
              >
                {rtl ? <ArrowRight size={15} /> : <ArrowLeft size={15} />} {t('blog.back')}
              </Link>
            </Reveal>

            <Reveal delay={0.05}>
              <h1 className="mt-8 text-balance text-3xl font-bold leading-tight sm:text-4xl">
                {post.title}
              </h1>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-ink-300">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-electric-500/10 px-2.5 py-1 font-medium text-electric-300">
                  <Languages size={11} />
                  {LANG_LABEL[post.lang]}
                </span>
                <span>{dateLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={11} />
                  {readingTimeMinutes(post.content_md)} {t('blog.readTime')}
                </span>
              </div>
            </Reveal>

            <Reveal delay={0.15}>
              <div dir={rtl ? 'rtl' : 'ltr'} className="mt-10">
                <Markdown content={post.content_md} />
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <div className="mt-14 flex items-stretch justify-between gap-4 border-t border-surface/[0.08] pt-8">
                {neighbors.prev ? (
                  <Link
                    to={`/blog/${neighbors.prev.slug}`}
                    className="group flex-1 rounded-2xl border border-surface/[0.06] bg-surface/[0.02] p-4 transition-colors hover:border-electric-500/30"
                  >
                    <span className="flex items-center gap-1.5 text-xs text-ink-300">
                      {rtl ? <ArrowRight size={13} /> : <ArrowLeft size={13} />}
                      {t('blog.prevPost')}
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold leading-snug group-hover:text-electric-300">
                      {neighbors.prev.title}
                    </span>
                  </Link>
                ) : (
                  <span className="flex-1" />
                )}
                {neighbors.next ? (
                  <Link
                    to={`/blog/${neighbors.next.slug}`}
                    className="group flex-1 rounded-2xl border border-surface/[0.06] bg-surface/[0.02] p-4 text-end transition-colors hover:border-electric-500/30"
                  >
                    <span className="flex items-center justify-end gap-1.5 text-xs text-ink-300">
                      {t('blog.nextPost')}
                      {rtl ? <ArrowLeft size={13} /> : <ArrowRight size={13} />}
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold leading-snug group-hover:text-electric-300">
                      {neighbors.next.title}
                    </span>
                  </Link>
                ) : (
                  <span className="flex-1" />
                )}
              </div>
            </Reveal>
          </article>
        )}
      </div>
    </section>
  );
}
