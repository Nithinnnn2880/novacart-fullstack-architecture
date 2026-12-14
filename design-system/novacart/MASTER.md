# NovaCart Design System (`MASTER.md`)

Generated and verified with `ui-ux-pro-max` for `apps/web` (Next.js App Router).

## Pattern & Structure
- **Pattern:** Feature-Rich Showcase (Hero value proposition + Featured Spotlight > Category/Sort Toolbar + Product Grid/List > Quick-View Modal + Slide-Over Cart Drawer > Collapsible Developer Inspector).
- **Primary CTA:** Hero (`Shop Catalog`) + Card (`Add to Cart`) + Drawer (`Checkout Now`).

## Color & Contrast Tokens
- Supports both **Dark** (`[data-theme="dark"]`) and **Light** (`[data-theme="light"]`) modes via CSS custom properties in `apps/web/src/app/globals.css`.
- Body text contrast `>= 4.5:1` and icon/border contrast `>= 3:1` in both themes.
- Focus indicator: `2px solid var(--primary)` with `2px` offset (`:focus-visible`).

## Accessibility & UX Rules Applied
- **Server/Client Boundary (Next.js):** `src/app/page.tsx` is a Server Component passing `initialProducts` to `StorefrontClient.tsx`.
- **Focus Not Obscured:** `html { scroll-padding-top: 84px; }` offsets the sticky header during keyboard focus and anchor jumps.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables skeleton shimmer and hover transform motion.
- **Icon & Control Semantics:** Decorative icons beside visible text carry `aria-hidden="true"`; toggles expose `aria-pressed` or `aria-expanded`; dialogs and drawers support `Escape` close and initial keyboard focus.
