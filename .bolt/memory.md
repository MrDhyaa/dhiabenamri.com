# Project memory

## Product intent & audience

- Vite + React web app with a hero section and links to Medium articles (writer/creator-oriented content). Specific audience still unspecified.
- Multi-page site with a shared top navigation, language switcher, and forms (implied by theme/system work covering menus and forms).

## Brand personality & voice

- Not explicitly established; brand is carried primarily through a blue accent palette.

## Visual design & UX direction

- Site was originally dark-themed ("sombre"); now supports full-site light/dark mode.
- Dark look built on a single shared color palette plus white-based overlays; light theme uses soft off-white backgrounds, dark slate text, same blue accents.
- Theme implemented via CSS variables switched with a `light` class on the page; sun/moon toggle lives in the navbar next to the language switcher, visible on both desktop and mobile.
- New theme choices persist (localStorage-style) and default to device `prefers-color-scheme` for first-time visitors.
- Icons use `lucide-react`; `react-icons` is not installed.
- Site supports Arabic right-to-left layout; UI labels are internationalized (toggle label follows user language).

## Decisions, constraints & rationale

- Implemented theme switching by making the central palette variable-driven rather than restyling pages individually — one class flip changes the whole site.
- Replaced a broken `SiMedium` import with the existing `PenLine` icon instead of adding `react-icons`.
- Verification workflow: typecheck + production build must pass before considering work complete; both currently green.
- No `.bolt/prompt` instructions exist; no auth or secure-storage requirements identified.

## Open questions & assumptions

- Light-mode visual polish unverified: user should spot-check pages (e.g., card borders too faint) for fine-tuning.
- Unknown whether Medium icon fidelity matters (would need `react-icons` or custom SVG).
- Assumed persistence + system-preference default for theme were acceptable without explicit request.