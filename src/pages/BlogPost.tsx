import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Languages,
  MessageSquare,
  Share2,
  Star,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Reveal from '../components/Reveal';
import Markdown from '../components/Markdown';
import {
  addPostComment,
  fetchPostBySlug,
  fetchPostComments,
  fetchPublishedPosts,
  ratePost,
  readingTimeMinutes,
  type BlogComment,
  type BlogPost,
} from '../lib/blog';

const LANG_LABEL: Record<string, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
};

const UI_COPY = {
  ar: {
    rateTitle: 'قيّم هذا المقال',
    ratedThanks: 'شكراً لتقييمك!',
    ratingsLabel: 'تقييم',
    noRatings: 'كن أول من يقيّم',
    share: 'مشاركة',
    copied: 'تم نسخ الرابط!',
    commentsTitle: 'التعليقات',
    namePlaceholder: 'اسمك',
    commentPlaceholder: 'اكتب تعليقك هنا…',
    submitComment: 'إرسال التعليق',
    sending: 'جارٍ الإرسال…',
    noComments: 'لا توجد تعليقات بعد. كن أول من يشارك رأيه!',
    commentError: 'تعذر إرسال التعليق، يرجى المحاولة مجدداً.',
  },
  en: {
    rateTitle: 'Rate this article',
    ratedThanks: 'Thanks for rating!',
    ratingsLabel: 'ratings',
    noRatings: 'Be the first to rate',
    share: 'Share',
    copied: 'Link copied!',
    commentsTitle: 'Comments',
    namePlaceholder: 'Your name',
    commentPlaceholder: 'Write a comment…',
    submitComment: 'Post comment',
    sending: 'Posting…',
    noComments: 'No comments yet. Be the first to share your thoughts!',
    commentError: 'Could not post comment. Please try again.',
  },
  fr: {
    rateTitle: 'Évaluez cet article',
    ratedThanks: 'Merci pour votre avis !',
    ratingsLabel: 'avis',
    noRatings: 'Soyez le premier à noter',
    share: 'Partager',
    copied: 'Lien copié !',
    commentsTitle: 'Commentaires',
    namePlaceholder: 'Votre nom',
    commentPlaceholder: 'Écrivez un commentaire…',
    submitComment: 'Publier',
    sending: 'Envoi…',
    noComments: 'Aucun commentaire pour le moment.',
    commentError: 'Impossible de publier le commentaire.',
  },
} as const;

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

  // Rating & share state
  const [ratingSum, setRatingSum] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const [userRating, setUserRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Comments state
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    Promise.all([fetchPostBySlug(slug), fetchPublishedPosts()])
      .then(([p, all]) => {
        if (cancelled) return;
        setPost(p);
        if (!p) {
          setNotFound(true);
        } else {
          setRatingSum(p.rating_sum ?? 0);
          setRatingCount(p.rating_count ?? 0);
          const stored = Number(localStorage.getItem(`rated_post_${p.slug}`) || '0');
          setUserRating(stored);

          const idx = all.findIndex((x) => x.id === p.id);
          setNeighbors({
            prev: idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null,
            next: idx > 0 ? all[idx - 1] : null,
          });

          fetchPostComments(p.id)
            .then((list) => {
              if (!cancelled) setComments(list);
            })
            .catch(() => {});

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
  const copy = UI_COPY[post?.lang ?? 'en'];
  const avgRating = ratingCount > 0 ? (ratingSum / ratingCount).toFixed(1) : null;

  const handleRate = async (stars: number) => {
    if (!post || userRating > 0 || ratingBusy) return;
    setRatingBusy(true);
    try {
      const res = await ratePost(post.slug, stars);
      if (res) {
        setRatingSum(res.rating_sum);
        setRatingCount(res.rating_count);
      } else {
        setRatingSum((s) => s + stars);
        setRatingCount((c) => c + 1);
      }
      setUserRating(stars);
      localStorage.setItem(`rated_post_${post.slug}`, String(stars));
    } catch {
      // ignore silently
    } finally {
      setRatingBusy(false);
    }
  };

  const handleShare = async () => {
    if (!post) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: post.title, url });
        return;
      } catch {
        // user cancelled or unsupported; fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || !authorName.trim() || !commentBody.trim() || commentBusy) return;
    setCommentBusy(true);
    setCommentError('');
    try {
      const created = await addPostComment(post.id, authorName, commentBody);
      setComments((prev) => [created, ...prev]);
      setCommentBody('');
    } catch {
      setCommentError(copy.commentError);
    } finally {
      setCommentBusy(false);
    }
  };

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

            {/* Rating & Share Bar */}
            <Reveal delay={0.18}>
              <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-surface/[0.08] bg-surface/[0.02] px-5 py-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-medium text-ink-200">
                    {userRating > 0 ? copy.ratedThanks : copy.rateTitle}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = (hoverRating || userRating) >= n;
                      return (
                        <button
                          key={n}
                          type="button"
                          disabled={userRating > 0 || ratingBusy}
                          onMouseEnter={() => userRating === 0 && setHoverRating(n)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => handleRate(n)}
                          className="p-0.5 transition-transform hover:scale-110 disabled:cursor-default disabled:hover:scale-100"
                          aria-label={`${n} stars`}
                        >
                          <Star
                            size={18}
                            className={
                              active
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-ink-400 hover:text-amber-300'
                            }
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs text-ink-300">
                    {avgRating ? `${avgRating} (${ratingCount} ${copy.ratingsLabel})` : copy.noRatings}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 rounded-full border border-surface/10 bg-surface/[0.04] px-4 py-1.5 text-xs font-medium text-ink-100 transition-colors hover:border-electric-500/40 hover:text-electric-300"
                >
                  {copied ? <Check size={14} /> : <Share2 size={14} />}
                  {copied ? copy.copied : copy.share}
                </button>
              </div>
            </Reveal>

            {/* Smooth Name + Comment Section */}
            <Reveal delay={0.19}>
              <div className="mt-10 border-t border-surface/[0.08] pt-8">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-100">
                  <MessageSquare size={17} />
                  {copy.commentsTitle} ({comments.length})
                </h2>

                <form onSubmit={handleCommentSubmit} className="mt-4 space-y-3">
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    maxLength={80}
                    required
                    className="w-full rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-2.5 text-sm text-ink-100 outline-none placeholder:text-ink-400 focus:border-electric-500/40"
                  />
                  <textarea
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder={copy.commentPlaceholder}
                    rows={3}
                    maxLength={1500}
                    required
                    className="w-full resize-y rounded-2xl border border-surface/[0.06] bg-surface/[0.02] px-4 py-3 text-sm text-ink-100 outline-none placeholder:text-ink-400 focus:border-electric-500/40"
                  />
                  {commentError && <p className="text-xs text-crimson-400">{commentError}</p>}
                  <button
                    type="submit"
                    disabled={commentBusy}
                    className="btn-primary text-xs disabled:opacity-50"
                  >
                    {commentBusy ? copy.sending : copy.submitComment}
                  </button>
                </form>

                <div className="mt-6 space-y-3">
                  {comments.length === 0 && (
                    <p className="text-xs text-ink-400">{copy.noComments}</p>
                  )}
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-surface/[0.06] bg-surface/[0.02] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink-100">{c.author_name}</span>
                        <span className="text-[11px] text-ink-400">
                          {new Date(c.created_at).toLocaleDateString(
                            post.lang === 'ar' ? 'ar' : post.lang === 'fr' ? 'fr-FR' : 'en-US',
                          )}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-200">
                        {c.content}
                      </p>
                    </div>
                  ))}
                </div>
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