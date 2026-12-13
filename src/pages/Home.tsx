import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowRight, Clock, Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Hero from '../sections/Hero';
import Reveal from '../components/Reveal';
import SectionHeading from '../components/SectionHeading';
import { projects } from '../data/projects';
import { services } from '../data/services';
import { fetchPublishedPosts, readingTimeMinutes, type BlogPost } from '../lib/blog';

const LANG_LABEL: Record<string, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
};

const BLOG_SECTION_COPY = {
  ar: {
    eyebrow: 'المدونة',
    title: 'أحدث التدوينات',
    description: 'أفكار ومقالات جديدة بالعربية والإنجليزية والفرنسية.',
    viewAll: 'تصفح كل التدوينات',
    readTime: 'دقائق للقراءة',
  },
  en: {
    eyebrow: 'Blog',
    title: 'Latest Articles',
    description: 'Recent writing and notes in Arabic, English, and French.',
    viewAll: 'Browse all posts',
    readTime: 'min read',
  },
  fr: {
    eyebrow: 'Blog',
    title: 'Derniers articles',
    description: 'Réflexions et articles récents en arabe, anglais et français.',
    viewAll: 'Voir tous les articles',
    readTime: 'min de lecture',
  },
} as const;

function formatDate(iso: string | null, lang: string): string {
  if (!iso) return '';
  const locale = lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr-FR' : 'en-US';
  return new Date(iso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const featured = projects.slice(0, 4);
  const [latestPosts, setLatestPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    fetchPublishedPosts()
      .then((list) => setLatestPosts(list.slice(0, 3)))
      .catch(() => {});
  }, []);

  const uiLang = (i18n.language?.slice(0, 2) as 'ar' | 'en' | 'fr') || 'en';
  const blogCopy = BLOG_SECTION_COPY[uiLang] ?? BLOG_SECTION_COPY.en;

  return (
    <>
      <Hero />

      {/* Featured work preview */}
      <section className="section-pad relative py-20 sm:py-28">
        <div className="container-wide">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading
              align="left"
              eyebrow={t('home.featuredEyebrow')}
              title={t('home.featuredTitle')}
              description={t('home.featuredDesc')}
            />
            <Reveal>
              <Link
                to="/portfolio"
                className="inline-flex items-center gap-2 rounded-full border border-surface/10 bg-surface/[0.03] px-5 py-2.5 text-sm font-medium text-ink-100 transition-colors hover:border-surface/20 hover:bg-surface/[0.06]"
              >
                {t('home.viewAll')} <ArrowRight size={15} />
              </Link>
            </Reveal>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {featured.map((p, i) => (
              <Reveal key={p.slug} delay={(i % 2) * 0.08}>
                <Link to={`/portfolio/${p.slug}`} className="group block">
                  <motion.article
                    whileHover={{ y: -6 }}
                    className="overflow-hidden rounded-3xl border border-surface/[0.06] bg-surface/[0.02] backdrop-blur-md"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden">
                      <img
                        src={p.image}
                        alt={t(`projects.items.${p.slug}.title`)}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
                      <span className="absolute left-4 top-4 rounded-full border border-surface/10 bg-ink-950/60 px-3 py-1 text-xs font-medium text-electric-300 backdrop-blur-md">
                        {t(`projects.categories.${p.categoryKey}`)}
                      </span>
                    </div>
                    <div className="p-6">
                      <h3 className="font-display text-xl font-bold">
                        {t(`projects.items.${p.slug}.title`)}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-200">
                        {t(`projects.items.${p.slug}.description`)}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {p.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-surface/5 bg-surface/[0.03] px-2 py-1 font-mono text-[11px] text-ink-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.article>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Latest blog posts preview */}
      {latestPosts.length > 0 && (
        <section className="section-pad relative py-20 sm:py-24">
          <div className="container-wide">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                align="left"
                eyebrow={blogCopy.eyebrow}
                title={blogCopy.title}
                description={blogCopy.description}
              />
              <Reveal>
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-2 rounded-full border border-surface/10 bg-surface/[0.03] px-5 py-2.5 text-sm font-medium text-ink-100 transition-colors hover:border-surface/20 hover:bg-surface/[0.06]"
                >
                  {blogCopy.viewAll} <ArrowRight size={15} className="rtl-flip" />
                </Link>
              </Reveal>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {latestPosts.map((post, i) => {
                const rtl = post.lang === 'ar';
                return (
                  <Reveal key={post.id} delay={i * 0.08}>
                    <Link to={`/blog/${post.slug}`} className="group block h-full">
                      <motion.article
                        whileHover={{ y: -6 }}
                        dir={rtl ? 'rtl' : 'ltr'}
                        style={{ textAlign: rtl ? 'right' : 'left' }}
                        className="flex h-full flex-col overflow-hidden rounded-3xl border border-surface/[0.06] bg-surface/[0.02] backdrop-blur-md transition-colors hover:border-electric-500/30"
                      >
                        {post.cover_image && (
                          <div className="aspect-[16/9] w-full overflow-hidden">
                            <img
                              src={post.cover_image}
                              alt={post.title}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-6">
                          <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-300">
                            <span className="inline-flex items-center gap-1 rounded-full bg-electric-500/10 px-2.5 py-0.5 font-medium text-electric-300">
                              <Languages size={11} />
                              {LANG_LABEL[post.lang]}
                            </span>
                            <span>{formatDate(post.published_at, post.lang)}</span>
                          </div>
                          <h3 className="mt-4 font-display text-lg font-bold leading-snug text-ink-100 transition-colors group-hover:text-electric-300">
                            {post.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-200">
                            {post.content_md.replace(/[#>*`[\]()!-]/g, ' ').slice(0, 140)}
                          </p>
                          {post.tags && post.tags.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {post.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full bg-surface/[0.05] px-2.5 py-0.5 text-[11px] text-ink-300"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="mt-4 flex items-center gap-1.5 text-xs text-ink-300">
                            <Clock size={12} />
                            <span>
                              {readingTimeMinutes(post.content_md)} {blogCopy.readTime}
                            </span>
                          </div>
                        </div>
                      </motion.article>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Services preview */}
      <section className="section-pad relative bg-ink-900/40 py-20 sm:py-28">
        <div className="container-wide">
          <SectionHeading
            eyebrow={t('home.servicesEyebrow')}
            title={t('home.servicesTitle')}
            description={t('home.servicesDesc')}
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((s, i) => (
              <Reveal key={s.key} delay={(i % 3) * 0.08}>
                <motion.div
                  whileHover={{ y: -6 }}
                  className="group h-full rounded-3xl border border-surface/[0.06] bg-surface/[0.02] p-7 backdrop-blur-md transition-colors hover:border-electric-500/30"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-electric-500/15 to-electric-700/10 text-electric-300 ring-1 ring-inset ring-surface/10 transition-all duration-500 group-hover:shadow-glow-sm">
                    <s.icon size={24} strokeWidth={1.75} />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold">
                    {t(`servicesData.items.${s.key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-200">
                    {t(`servicesData.items.${s.key}.description`)}
                  </p>
                </motion.div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.1}>
            <div className="mt-10 text-center">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 rounded-full border border-surface/10 bg-surface/[0.03] px-5 py-2.5 text-sm font-medium text-ink-100 transition-colors hover:border-surface/20 hover:bg-surface/[0.06]"
              >
                {t('home.viewAll')} <ArrowUpRight size={15} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}