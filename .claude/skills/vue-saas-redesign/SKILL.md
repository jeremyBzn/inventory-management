---
name: vue-saas-redesign
description: Redesign a Vue 3 application's UI into a modern SaaS-style interface with a collapsible vertical sidebar on the left instead of a top nav bar, consistent spacing via design tokens, and a polished professional look. Use this skill when asked to redesign, modernize, restyle or "make it look like a SaaS app", to replace a top navigation bar with a sidebar, or to make spacing and styling consistent across views.
---

# Vue 3 SaaS Redesign

Turn a Vue 3 app with a top nav into a SaaS-style interface: left sidebar, slim top bar, token-based spacing and color, consistent cards and page headers. This is a presentation-layer change only. Data logic, API calls and routes stay as they are.

Reference files (read them when you reach the matching step):
- [references/design-tokens.css](references/design-tokens.css) - CSS variables to copy into the app
- [references/app-shell.vue.md](references/app-shell.vue.md) - sidebar + top bar + content layout, `useSidebar` composable
- [references/review-checklist.md](references/review-checklist.md) - QA checklist for step 7

## Ground rules

- **Do not change** data loading, API calls, routes, props, emitted events, or composable behavior.
- **Keep i18n working.** Nav labels keep using the app's translation function (`t('nav.x')` in this repo). Do not hard-code new visible strings; add translation keys for any new ones (and fix hard-coded labels you touch).
- **Follow the app's existing design language** (in this repo: slate/gray neutrals, green/blue/yellow/red status colors, custom SVG charts, **no emojis in UI**). Map existing colors onto tokens instead of inventing a palette.
- **No new dependencies.** Use inline SVG icons and plain CSS (variables, Grid, Flexbox).
- **Follow the project's component conventions** (in this repo: Composition API, scoped styles, unique `v-for` keys, never array index). If the project defines a specialist agent for `.vue` work (here: `vue-expert`), delegate creating or significantly editing `.vue` files to it.
- **Work in small, reviewable steps:** tokens, then shell, then views one at a time.
- **Out of scope** unless asked: dark mode, UI framework migration, new features.

## Workflow

### 1. Audit (read-only)

Before editing, find and note:
- The app shell (usually `App.vue`): current nav markup, header, where global filters or controls live, the main content wrapper.
- Routes (`main.js` or `router/`): paths and which are linked in the nav (some routes may exist but not be linked, or vice versa).
- Nav labels and how they are translated; any hard-coded labels.
- Global styles and the most repeated hard-coded colors, font sizes and paddings (grep for `#` hex values and `padding:`).
- Shared controls that must be relocated (language switcher, profile menu, filter bar, modals mounted in the shell).
- Whether an icon set or UI library exists (if not, inline SVG).

Summarize the findings to the user in a few lines before step 2.

### 2. Tokens first

Copy [references/design-tokens.css](references/design-tokens.css) into the app (e.g. `src/styles/tokens.css`) and import it once in the entry file (`main.js`). Adjust the neutral and accent values to the app's existing palette. Rules:
- Spacing uses the 4px scale only: `--space-1` (4px) through `--space-12` (48px).
- Colors, radii, shadows and font sizes come from variables. No new hard-coded hex values in code you write.
- Do not mass-rewrite existing views yet; that happens in step 6.

### 3. App shell

Replace the top nav with the layout in [references/app-shell.vue.md](references/app-shell.vue.md):
- CSS Grid: sidebar column (`--sidebar-w` 240px, `--sidebar-w-collapsed` 64px) and a main column.
- Sidebar: brand at the top, nav list in the middle, secondary controls (language, profile) in the footer.
- Main column: slim sticky top bar (page context, global filters or actions), then a centered content container with a max width and consistent padding.
- Remove the old top-nav CSS and markup. Leave no dead styles behind.

### 4. Navigation

- Define the nav as one array: `{ to, labelKey, icon }`. Render with `v-for` keyed by `to`.
- Use `router-link` with `active-class`. Match nested routes with prefix matching, but treat `/` as exact.
- Icons are inline SVG (`currentColor`, 20px, stroke style). Never emojis.
- Collapse state lives in a `useSidebar` composable, persisted in `localStorage`. When collapsed, show icons only, keep an accessible name (`aria-label` plus a `title` tooltip) on each link.
- Below 768px the sidebar becomes an overlay drawer: hamburger button in the top bar, backdrop, closes on backdrop click, Escape, and route change.
- Accessibility: `<nav aria-label="Main">`, `aria-current="page"` on the active link, visible `:focus-visible` ring, buttons for the collapse and drawer toggles with `aria-expanded`.

### 5. Relocate global controls

Move the filter bar, language switcher, profile menu and any shell-level modals into the new layout without changing their props, events or composables. Typical placement: language and profile in the sidebar footer (or top bar right side), global filters in the top bar or directly under it. Confirm each still works after the move.

### 6. Page polish pass

For each view, one at a time:
- **Page header:** title, optional subtitle, optional actions on the right, using one shared pattern (a small `PageHeader` component is fine if several views repeat it).
- **Cards:** one surface style: `--color-surface`, 1px `--color-border`, `--radius-lg`, `--space-6` padding, `--shadow-sm`.
- **Tables and lists:** consistent row height, header style, hover state, and numeric columns right-aligned.
- **Status badges:** shared pill style mapped to the status colors.
- **Spacing:** replace ad hoc paddings and margins with tokens; use `gap` in Grid/Flex layouts rather than margins between siblings.
- **Loading, empty and error states** keep their existing logic but use the shared styling.

Leave script sections alone except where a template change strictly requires it.

### 7. Verify

Run [references/review-checklist.md](references/review-checklist.md). Then check the running app at 1440px, 1024px and 375px widths (in this repo, use the Playwright MCP tools against http://localhost:3000). Confirm: every route renders, the active item is highlighted, collapse persists across reload, the drawer works on mobile, filters and profile controls still behave, and the browser console is clean.

Report to the user: what changed, anything intentionally left alone, and any existing issues noticed (for example nav links to routes that do not exist, or API calls the backend does not serve).

## Common pitfalls

- Leaving the old `.top-nav` / `.nav-container` rules or `position: sticky` offsets that no longer apply.
- Content hidden behind the fixed sidebar; use the grid column, not `margin-left` hacks.
- Using `100vh` on mobile without accounting for browser chrome; prefer `100dvh` with a `100vh` fallback.
- Nav active state stuck on `/` because of prefix matching.
- Tooltip-only labels on the collapsed rail, with no accessible name.
- Introducing a second spacing scale or a one-off color "just for this view".
