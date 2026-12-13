import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Github,
  Linkedin,
  Instagram,
  Facebook,
  Twitter,
  PenLine,
  ArrowDown,
  ArrowUpRight,
  Mail,
  Palette,
  Code2,
  Rocket,
} from 'lucide-react';

import MagneticButton from '../components/MagneticButton';
import { fetchPublishedPosts, type BlogPost } from '../lib/blog';

const socials = [
  { Icon: Github, href: 'https://github.com/mrdhyaa', label: 'GitHub' },
  { Icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
  { Icon: Twitter, href: 'https://x.com/MrDhyaa', label: 'X / Twitter' },
  { Icon: Instagram, href: 'https://instagram.com/benlamri_91', label: 'Instagram' },
  { Icon: Facebook, href: 'https://facebook.com/MrDhyaa', label: 'Facebook' },
  {
  Icon: PenLine,
  href: 'https://medium.com/@MrDhyaa',
  label: 'My Articles',
},
  
];
 
const professions = [
  { Icon: Palette, key: 'profession1' },
  { Icon: Code2, key: 'profession2' },
  { Icon: Rocket, key: 'profession3' },
];

export default function Hero() {
  const { t, i18n } = useTranslation();
  const [latestPost, setLatestPost] = useState<BlogPost | null>(null);

  useEffect(() => {
    fetchPublishedPosts()
      .then((list) => {
        if (list.length > 0) setLatestPost(list[0]);
      })
      .catch(() => {});
  }, []);

  const uiLang = (i18n.language?.slice(0, 2) as 'ar' | 'en' | 'fr') || 'en';
  const dockCopy =
    uiLang === 'ar'
      ? { newTag: 'جديد المدونة', readAll: 'تصفح تدويناتي', explore: 'استكشف الأعمال' }
      : uiLang === 'fr'
        ? { newTag: 'Nouveau', readAll: 'Lire le blog', explore: 'Explorer' }
        : { newTag: 'Latest Post', readAll: 'Read my blog', explore: 'Explore work' };

  return (
    <section
      id="home"
      className="relative flex min-h-[88svh] items-center justify-center overflow-hidden pb-14 pt-28"
    >
      {/* ambient glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/3 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-electric-600/15 blur-[140px]" />
        <div className="absolute right-1/4 top-1/2 h-72 w-72 rounded-full bg-cyan-400/8 blur-[120px]" />
      </div>

      <div className="container-narrow section-pad flex flex-col items-center text-center">
        {/* floating profile picture */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          {/* soft glow ring */}
          <div className="absolute -inset-4 rounded-full bg-electric-500/20 blur-2xl animate-pulse-glow" />
          <motion.div
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            className="relative rounded-full border-4 border-ink-950 bg-ink-800 p-1 shadow-soft-lg"
          >
            <div className="h-28 w-28 overflow-hidden rounded-full bg-gradient-to-br from-electric-500 to-electric-800 sm:h-32 sm:w-32">
              <img
                src="/images/PROFILE.jpg"
                alt="@MrDhyaa"
                loading="eager"
                className="h-full w-full object-cover"
              />
            </div>
          </motion.div>
        </motion.div>

     {/* Full Name */}
<motion.p
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.1, duration: 0.6 }}
  className="mt-4 text-sm font-medium tracking-[0.18em] text-ink-400"
>
  {t('hero.fullName')}
</motion.p>

{/* Brand Name */}
<motion.h1
  initial={{ opacity: 0, y: 16 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.15, duration: 0.6 }}
  dir="ltr"
  className="mt-2 whitespace-nowrap font-display text-[clamp(2.5rem,9vw,5.5rem)] font-extrabold leading-none tracking-tight text-ink-100"
>
  A. DIA'A ED
</motion.h1> 

        {/* roles — icon-prefixed, translated, separators kept */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
className="mt-3 flex items-center justify-center gap-x-2 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.04em] text-ink-200 sm:gap-x-3 sm:text-sm sm:tracking-[0.12em]"
          >
          {professions.map((p, i) => (
            <span key={p.key} className="flex items-center gap-3">
              <span className="flex items-center gap-2">
                <p.Icon size={14} className="text-electric-300" strokeWidth={2} />
                {t(`hero.${p.key}`)}
              </span>
              {i < professions.length - 1 && (
                <span className="text-ink-500" aria-hidden="true">
                  ·
                </span>
              )}
            </span>
          ))}
        </motion.div>

        {/* bio */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="mt-5 max-w-xl text-balance text-base leading-relaxed text-ink-200 sm:text-lg"
        >
          {t('hero.bio')}
        </motion.p>

        {/* social icons — single row, circular glass */}
        <motion.ul
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.6 }}
          className="mt-7 flex flex-wrap items-center justify-center gap-3"
        >
          {socials.map((s) => (
            <li key={s.label}>
              <motion.a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
whileHover={{
    scale: 1.15,
    rotate: 8,
    y: -4,
}}
                whileTap={{ scale: 0.95 }}
                className="group flex h-11 w-11 items-center justify-center rounded-full border border-surface/10 bg-surface/[0.04] text-ink-200 backdrop-blur-md transition-all hover:border-electric-500/40 hover:bg-electric-500/10 hover:text-electric-300 hover:shadow-glow-sm"
              >
                <s.Icon size={18} strokeWidth={1.75} />
              </motion.a>
            </li>
          ))}
        </motion.ul>

        {/* CTAs — magnetic primary */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.6 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <MagneticButton to="/contact" variant="primary">
            <Mail size={16} /> {t('hero.cta')}
          </MagneticButton>
          <MagneticButton to="/portfolio" variant="ghost">
            {t('hero.ctaSecondary')} <ArrowUpRight size={16} />
          </MagneticButton>
        </motion.div>

        {/* Merged interactive dock: Latest Blog Post + Smooth Scroll */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75, duration: 0.5 }}
          className="mt-10 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-surface/10 bg-surface/[0.03] p-1.5 backdrop-blur-md shadow-soft-lg"
        >
          <Link
            to={latestPost ? `/blog/${latestPost.slug}` : '/blog'}
            className="group inline-flex max-w-[260px] items-center gap-2 rounded-full bg-electric-500/15 px-4 py-1.5 text-xs font-medium text-electric-300 transition-all hover:bg-electric-500/25 sm:max-w-xs"
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-electric-400 animate-pulse" />
            <span className="shrink-0 font-semibold">{dockCopy.newTag}:</span>
            <span className="truncate text-ink-100 group-hover:text-white">
              {latestPost ? latestPost.title : dockCopy.readAll}
            </span>
            <ArrowUpRight size={13} className="shrink-0 rtl-flip transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>

          <span className="hidden h-4 w-px bg-surface/10 sm:inline-block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => window.scrollTo({ top: window.innerHeight * 0.85, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-300 transition-colors hover:bg-surface/[0.06] hover:text-ink-100"
          >
            <span>{dockCopy.explore}</span>
            <motion.span
              animate={{ y: [0, 3, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex"
            >
              <ArrowDown size={13} />
            </motion.span>
          </button>
        </motion.div>
      </div>
    </section>
  );
}