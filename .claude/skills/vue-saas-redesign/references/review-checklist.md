# Review checklist

Run after step 6 of the workflow. Fix failures before reporting the redesign as done.

## Structure
- [ ] The top nav markup and its CSS (`.top-nav`, `.nav-container`, `.nav-tabs`, sticky offsets) are gone; no dead styles remain
- [ ] Layout uses CSS Grid for the shell; content is not offset with `margin-left` hacks
- [ ] Nav items come from a single array, rendered with `v-for` keyed by route path (never index)
- [ ] Every route that was reachable before is still reachable from the sidebar (or the omission is intentional and reported)
- [ ] Global controls (filters, language, profile, shell modals) work exactly as before

## Tokens and spacing
- [ ] Tokens file imported once in the entry file
- [ ] New or touched code uses `--space-*`, `--color-*`, `--radius-*`, `--shadow-*`, `--text-*`; no new hard-coded hex values or off-scale paddings
- [ ] Sibling spacing uses `gap`, not stacked margins
- [ ] Cards, page headers, badges and tables look the same across all views

## Navigation behavior
- [ ] Active item highlighted on every route; `/` is not active on other routes
- [ ] Collapse toggle works; state persists across a page reload
- [ ] Collapsed rail: each link still has an accessible name (`aria-label`, `title`)
- [ ] At 375px: sidebar is a drawer, opens from the hamburger, closes on backdrop click, Escape, and route change
- [ ] Body does not scroll behind the open drawer

## Accessibility
- [ ] `<nav aria-label="Main">` present; `aria-current="page"` on the active link
- [ ] Toggles are real `<button>`s with `aria-expanded`
- [ ] Keyboard: Tab order is logical, `:focus-visible` ring visible on every interactive element
- [ ] Text contrast at least 4.5:1 (check sidebar text on the dark surface and muted text on white)

## Content and conventions
- [ ] No emojis anywhere in the UI
- [ ] i18n intact: all nav labels go through the translation function; any new strings have keys in every locale
- [ ] No data-logic, API or route changes slipped into the diff
- [ ] Composition API and scoped styles used in new components
- [ ] No new dependencies added

## Runtime
- [ ] Browser console is clean on every route at 1440px, 1024px and 375px
- [ ] No horizontal page scroll at 375px
- [ ] Production build succeeds (`npm run build`)
