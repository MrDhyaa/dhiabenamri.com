# Project memory

## Product intent & audience

- Vite + React multi-page site: hero, Medium article links, Blog, and a private admin dashboard (posts CRUD + analytics). Writer/creator-oriented; audience still unspecified.
- Blog supports trilingual posts (ar/en/fr); site UI is internationalized (labels follow visitor language).
- Analytics track daily site visits and per-post views; public blog shows newest-first listing with language filter tabs (All / العربية / English / Français) and "Load more" pagination.

## Brand personality & voice

- Not explicitly established; brand carried by blue accent palette and a clean, minimalist reading aesthetic.

## Visual design & UX direction

- Full-site light/dark mode via CSS variables toggled with a `light` class; single shared palette. Dark uses white-based overlays; light uses soft off-white backgrounds with dark slate text; same blue accents both themes. Sun/moon toggle in navbar beside language switcher (desktop + mobile). Theme persists and defaults to `prefers-color-scheme`.
- Blog article pages: oktob.io-inspired, distraction-free single column, max-width 720px, centered, clean light background, crisp typography; show only title, date, reading time, language badge, content, Previous/Next post links. No sidebars.
- RTL support: Arabic posts get `dir="rtl"`, right-aligned Arabic typography; en/fr get `dir="ltr"` left-aligned. Arabic font applied to Arabic posts.
- Icons use `lucide-react` (`react-icons` not installed; existing `PenLine` icon serves Medium links).

## Decisions, constraints & rationale

- Supabase is the data layer (posts table: id, title, slug, excerpt, content, language, published, created_at, views; plus visits tracking). Supabase client creation was made fail-safe so a missing/unreachable config can never crash the app on load — an earlier startup error was fixed this way.
- Admin at `/admin`: no member accounts; a single hashed admin password (set on first visit) gates every mutating action. Password stored only as hash — never store plaintext credentials in memory or code.
- Admin dashboard tabs: Posts (list, publish/unpublish, edit, delete), Editor (title, slug, language, Markdown area with live reading-time estimate), Analytics (totals, 30-day daily bar chart, top posts by views).
- Blog link added to main navigation and footer without altering existing pages.
- i18n: blog/admin keys added to all three locale files; French text with apostrophes breaks inline shell scripts — write locale files directly instead.
- Verification workflow: typecheck + production build must pass before work is considered complete; currently green.

## Open questions & assumptions

- Security scanner notes admin endpoints are technically reachable without sign-in — accepted by design since password gates all actions; confirm user is comfortable.
- Light-mode polish still unspot-checked (e.g., card borders may be too faint); new blog pages also not visually verified in light/dark.
- Unknown whether Medium icon fidelity matters (would need `react-icons` or custom SVG).
- Database setup was assumed available (Supabase chosen); JSON/localStorage fallback not needed.
- Reading-time estimation method and Markdown rendering choices were inferred, not user-specified.