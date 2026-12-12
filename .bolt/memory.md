# Project memory

## Product intent & audience

- Vite + React web app with a homepage featuring a hero section; includes a link to Medium articles (writer/creator-oriented content). Audience details not yet specified.

## Brand personality & voice

- Not yet established; no explicit tone or brand guidance given so far.

## Visual design & UX direction

- Hero section includes a Medium articles link rendered with the `PenLine` icon (Lucide-style icon set assumed). No other visual direction inferred yet.

## Decisions, constraints & rationale

- Project depends on `lucide-react` (or equivalent) for icons; `react-icons` is NOT installed and should not be used unless explicitly added.
- Removed unused/broken `SiMedium` import from `Hero.tsx` to fix typecheck; Medium link intentionally uses the existing `PenLine` icon.
- Verification workflow: run typecheck and production build before considering fixes complete; both currently pass.

## Open questions & assumptions

- Assumed the user wanted the build/typecheck fully green ("RECORRECT ALL") rather than installing `react-icons`.
- Unknown: whether Medium icon fidelity matters (would require adding `react-icons` or an SVG).
- No `.bolt/prompt` instructions provided; no auth/secure-storage requirements identified yet.