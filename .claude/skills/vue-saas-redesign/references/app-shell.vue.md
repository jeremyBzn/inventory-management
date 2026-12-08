# App shell template

Annotated reference for step 3-5. Adapt names, routes, translation keys and the relocated components to the target app. Written in the style this repo uses (`export default { setup() }`, scoped styles); switch to `<script setup>` if the target app uses it.

Layout:

```
+-----------+--------------------------------------+
| Sidebar   | Top bar (hamburger, filters/actions) |
| brand     +--------------------------------------+
| nav items |                                      |
|           |   <router-view /> in .content        |
| footer    |   (max-width, padded)                |
+-----------+--------------------------------------+
```

## `composables/useSidebar.js`

```js
import { ref, watch } from 'vue'

const STORAGE_KEY = 'sidebar-collapsed'

// Module-level refs so every component shares one sidebar state (same singleton
// pattern as useFilters in this repo).
const collapsed = ref(localStorage.getItem(STORAGE_KEY) === 'true')
const drawerOpen = ref(false)

// Persist only the desktop collapse preference. The mobile drawer always starts closed.
watch(collapsed, (value) => localStorage.setItem(STORAGE_KEY, String(value)))

export function useSidebar() {
  const toggleCollapsed = () => { collapsed.value = !collapsed.value }
  const openDrawer = () => { drawerOpen.value = true }
  const closeDrawer = () => { drawerOpen.value = false }

  return { collapsed, drawerOpen, toggleCollapsed, openDrawer, closeDrawer }
}
```

## `App.vue` (shell)

```vue
<template>
  <div class="shell" :class="{ 'is-collapsed': collapsed }">
    <!-- Backdrop only exists on mobile, where the sidebar is an overlay drawer -->
    <div v-if="drawerOpen" class="backdrop" @click="closeDrawer" />

    <aside class="sidebar" :class="{ 'is-open': drawerOpen }">
      <div class="sidebar-brand">
        <span class="brand-mark" aria-hidden="true">{{ brandInitial }}</span>
        <span class="brand-name">{{ t('nav.companyName') }}</span>
      </div>

      <nav class="sidebar-nav" aria-label="Main">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
          :aria-label="t(item.labelKey)"
          :title="collapsed ? t(item.labelKey) : undefined"
        >
          <!-- Icons: inline SVG, stroke style, currentColor. No emojis, no icon library. -->
          <svg class="nav-icon" viewBox="0 0 24 24" width="20" height="20" fill="none"
               stroke="currentColor" stroke-width="1.75" stroke-linecap="round"
               stroke-linejoin="round" aria-hidden="true">
            <path :d="item.icon" />
          </svg>
          <span class="nav-label">{{ t(item.labelKey) }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <!-- Relocated shell controls: keep their props and events unchanged -->
        <LanguageSwitcher />
        <ProfileMenu
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
        <button
          class="collapse-btn"
          type="button"
          :aria-expanded="String(!collapsed)"
          :aria-label="collapsed ? t('nav.expand') : t('nav.collapse')"
          @click="toggleCollapsed"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
               stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'" />
          </svg>
        </button>
      </div>
    </aside>

    <div class="main">
      <header class="topbar">
        <button
          class="menu-btn"
          type="button"
          :aria-expanded="String(drawerOpen)"
          :aria-label="t('nav.openMenu')"
          @click="openDrawer"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
               stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <FilterBar />
      </header>

      <main class="content">
        <router-view />
      </main>
    </div>

    <!-- Shell-level modals stay mounted here, exactly as before -->
    <ProfileDetailsModal :is-open="showProfileDetails" @close="showProfileDetails = false" />
    <TasksModal :is-open="showTasks" :tasks="tasks" @close="showTasks = false" />
  </div>
</template>

<script>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useSidebar } from './composables/useSidebar'
import { useI18n } from './composables/useI18n'
// ...existing component imports and task logic stay as they are

export default {
  name: 'App',
  components: { /* FilterBar, ProfileMenu, ProfileDetailsModal, TasksModal, LanguageSwitcher */ },
  setup() {
    const route = useRoute()
    const { t } = useI18n()
    const { collapsed, drawerOpen, toggleCollapsed, openDrawer, closeDrawer } = useSidebar()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)

    // One source of truth for navigation. `icon` is an SVG path "d" string.
    const navItems = [
      { to: '/',          labelKey: 'nav.overview',       icon: 'M3 12l9-9 9 9M5 10v10h14V10' },
      { to: '/inventory', labelKey: 'nav.inventory',      icon: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8' },
      { to: '/orders',    labelKey: 'nav.orders',         icon: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
      { to: '/spending',  labelKey: 'nav.finance',        icon: 'M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6' },
      { to: '/demand',    labelKey: 'nav.demandForecast', icon: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
      { to: '/reports',   labelKey: 'nav.reports',        icon: 'M4 20V10M10 20V4M16 20v-8M22 20H2' }
    ]

    // "/" must match exactly, otherwise it would be highlighted on every route.
    // Other items use prefix matching so nested routes (e.g. /orders/123) keep the parent active.
    const isActive = (to) => (to === '/' ? route.path === '/' : route.path.startsWith(to))

    // Close the mobile drawer whenever the user navigates.
    watch(() => route.path, closeDrawer)

    // Escape closes the drawer; listener is removed on unmount to avoid leaks.
    const onKeydown = (e) => { if (e.key === 'Escape') closeDrawer() }
    onMounted(() => window.addEventListener('keydown', onKeydown))
    onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

    return {
      t, navItems, isActive, collapsed, drawerOpen,
      toggleCollapsed, openDrawer, closeDrawer,
      showProfileDetails, showTasks
      // ...plus whatever the shell already returned (tasks, handlers, ...)
    }
  }
}
</script>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: var(--sidebar-w) minmax(0, 1fr); /* minmax(0,...) stops wide tables from forcing page scroll */
  min-height: 100vh;
  min-height: 100dvh;
  transition: grid-template-columns var(--duration) var(--ease);
}
.shell.is-collapsed { grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr); }

/* Sidebar */
.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--color-sidebar-bg);
  color: var(--color-sidebar-text);
  border-right: 1px solid var(--color-sidebar-border);
  z-index: var(--z-sidebar);
  overflow: hidden;
}
.sidebar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-h);
  padding: 0 var(--space-4);
  color: var(--color-sidebar-text-active);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
}
.brand-mark {
  flex: none;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  background: var(--color-accent);
  font-size: var(--text-sm);
}
.sidebar-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4) var(--space-3);
  overflow-y: auto;
}
.nav-link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 40px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
  transition: background var(--duration) var(--ease), color var(--duration) var(--ease);
}
.nav-link:hover { background: var(--color-sidebar-hover); }
.nav-link.active { background: var(--color-sidebar-active); color: var(--color-sidebar-text-active); }
.nav-icon { flex: none; }
.sidebar-footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-top: 1px solid var(--color-sidebar-border);
}
.collapse-btn, .menu-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.collapse-btn:hover { background: var(--color-sidebar-hover); }

/* Collapsed rail: hide text, keep icons centered */
.is-collapsed .brand-name,
.is-collapsed .nav-label { display: none; }
.is-collapsed .nav-link { justify-content: center; padding: 0; }

/* Main column */
.main { min-width: 0; display: flex; flex-direction: column; }
.topbar {
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-height: var(--topbar-h);
  padding: 0 var(--space-6);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}
.menu-btn { display: none; color: var(--color-text); }
.content {
  width: 100%;
  max-width: var(--content-max-w);
  margin: 0 auto;
  padding: var(--space-8) var(--space-6);
}

/* Mobile: sidebar becomes an overlay drawer. 768px must match --breakpoint-mobile. */
@media (max-width: 768px) {
  .shell, .shell.is-collapsed { grid-template-columns: minmax(0, 1fr); }
  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    width: var(--sidebar-w);
    transform: translateX(-100%);
    transition: transform var(--duration) var(--ease);
    z-index: var(--z-drawer);
  }
  .sidebar.is-open { transform: translateX(0); box-shadow: var(--shadow-lg); }
  /* The collapsed (icon-only) style makes no sense in a drawer, so always show labels there */
  .is-collapsed .brand-name,
  .is-collapsed .nav-label { display: inline; }
  .is-collapsed .nav-link { justify-content: flex-start; padding: 0 var(--space-3); }
  .collapse-btn { display: none; }
  .menu-btn { display: grid; }
  .backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); z-index: var(--z-backdrop); }
  .content { padding: var(--space-6) var(--space-4); }
}
</style>
```

## Notes

- **Body scroll lock:** while the drawer is open, optionally toggle `overflow: hidden` on `document.body` from a `watch(drawerOpen, ...)`.
- **Translation keys:** `nav.expand`, `nav.collapse`, `nav.openMenu` and `nav.reports` are new; add them to every locale file. (In this repo "Reports" is currently hard-coded in the template.)
- **Brand initial:** derive `brandInitial` from the translated company name (first character) or replace the mark with the app's logo SVG.
- **Profile menu and dropdowns** that open upward or sideways may need their popover position adjusted now that they live in the sidebar footer; verify they are not clipped by `overflow: hidden` on `.sidebar`.
- **Modals** keep their own `z-index` (`--z-modal`), above the drawer.
