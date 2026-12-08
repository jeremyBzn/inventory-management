<template>
  <div class="shell" :class="{ 'is-collapsed': effectiveCollapsed, 'is-overlay': tabletOverlay }">
    <!-- Backdrop only shown on mobile, where the sidebar is an overlay drawer -->
    <div v-if="drawerOpen" class="backdrop" @click="closeDrawer" />

    <aside class="sidebar" :class="{ 'is-open': drawerOpen }">
      <div class="sidebar-brand">
        <span class="brand-mark" aria-hidden="true">{{ brandInitial }}</span>
        <div class="brand-text">
          <span class="brand-name">{{ t('nav.companyName') }}</span>
          <span class="brand-sub">{{ t('nav.subtitle') }}</span>
        </div>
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
          :title="effectiveCollapsed ? t(item.labelKey) : undefined"
        >
          <svg class="nav-icon" viewBox="0 0 24 24" width="20" height="20" fill="none"
               stroke="currentColor" stroke-width="1.75" stroke-linecap="round"
               stroke-linejoin="round" aria-hidden="true">
            <path :d="item.icon" />
          </svg>
          <span class="nav-label">{{ t(item.labelKey) }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <LanguageSwitcher />
        <ProfileMenu
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
        <button
          class="collapse-btn"
          type="button"
          :aria-expanded="String(!effectiveCollapsed)"
          :aria-label="effectiveCollapsed ? t('nav.expand') : t('nav.collapse')"
          :title="effectiveCollapsed ? t('nav.expand') : t('nav.collapse')"
          @click="toggleCollapsed"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
               stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="effectiveCollapsed ?'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'" />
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

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, watch, onMounted, onBeforeUnmount, computed } from 'vue'
import { useRoute } from 'vue-router'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import { useSidebar } from './composables/useSidebar'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const route = useRoute()
    // effectiveCollapsed = saved preference on desktop, automatic rail on tablet
    const { effectiveCollapsed, isTablet, drawerOpen, toggleCollapsed, openDrawer, closeDrawer } = useSidebar()
    // Tablet only: rail was manually expanded, so the sidebar overlays the content
    const tabletOverlay = computed(() => isTablet.value && !effectiveCollapsed.value)
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        console.error('Failed to add task:', err)
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some(t => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(t => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(t => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find(t => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(t => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    // One source of truth for navigation; `icon` is an SVG path "d" string.
    const navItems = [
      { to: '/', labelKey: 'nav.overview', icon: 'M3 12l9-9 9 9M5 10v10h14V10' },
      { to: '/inventory', labelKey: 'nav.inventory', icon: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8' },
      { to: '/orders', labelKey: 'nav.orders', icon: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
      { to: '/spending', labelKey: 'nav.finance', icon: 'M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6' },
      { to: '/demand', labelKey: 'nav.demandForecast', icon: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
      { to: '/reports', labelKey: 'nav.reports', icon: 'M4 20V10M10 20V4M16 20v-8M22 20H2' }
    ]

    // "/" must match exactly; other items use prefix matching for nested routes.
    const isActive = (to) => (to === '/' ? route.path === '/' : route.path.startsWith(to))

    const brandInitial = computed(() => t('nav.companyName').charAt(0))

    // Close the mobile drawer on navigation and on Escape.
    watch(() => route.path, closeDrawer)
    const onKeydown = (e) => { if (e.key === 'Escape') closeDrawer() }
    onMounted(() => window.addEventListener('keydown', onKeydown))
    onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

    onMounted(loadTasks)

    return {
      t,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask,
      navItems,
      isActive,
      brandInitial,
      effectiveCollapsed,
      tabletOverlay,
      drawerOpen,
      toggleCollapsed,
      openDrawer,
      closeDrawer
    }
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.page-header {
  margin-bottom: 1.5rem;
}

.page-header h2 {
  font-size: 1.875rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 0.375rem;
  letter-spacing: -0.025em;
}

.page-header p {
  color: #64748b;
  font-size: 0.938rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 1.25rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: white;
  padding: 1.25rem;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  transition: all 0.2s ease;
}

.stat-card:hover {
  border-color: #cbd5e1;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.stat-label {
  color: #64748b;
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 0.625rem;
}

.stat-value {
  font-size: 2.25rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.025em;
}

.stat-card.warning .stat-value {
  color: #ea580c;
}

.stat-card.success .stat-value {
  color: #059669;
}

.stat-card.danger .stat-value {
  color: #dc2626;
}

.stat-card.info .stat-value {
  color: #2563eb;
}

.card {
  background: white;
  border-radius: 10px;
  padding: 1.25rem;
  border: 1px solid #e2e8f0;
  margin-bottom: 1.25rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.875rem;
  border-bottom: 1px solid #e2e8f0;
}

.card-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.025em;
}

.table-container {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

thead {
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
}

th {
  text-align: left;
  padding: 0.5rem 0.75rem;
  font-weight: 600;
  color: #475569;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

td {
  padding: 0.5rem 0.75rem;
  border-top: 1px solid #f1f5f9;
  color: #334155;
  font-size: 0.875rem;
}

tbody tr {
  transition: background-color 0.15s ease;
}

tbody tr:hover {
  background: #f8fafc;
}

.badge {
  display: inline-block;
  padding: 0.313rem 0.75rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.badge.success {
  background: #d1fae5;
  color: #065f46;
}

.badge.warning {
  background: #fed7aa;
  color: #92400e;
}

.badge.danger {
  background: #fecaca;
  color: #991b1b;
}

.badge.info {
  background: #dbeafe;
  color: #1e40af;
}

.badge.increasing {
  background: #d1fae5;
  color: #065f46;
}

.badge.decreasing {
  background: #fecaca;
  color: #991b1b;
}

.badge.stable {
  background: #e0e7ff;
  color: #3730a3;
}

.badge.high {
  background: #fecaca;
  color: #991b1b;
}

.badge.medium {
  background: #fed7aa;
  color: #92400e;
}

.badge.low {
  background: #dbeafe;
  color: #1e40af;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #64748b;
  font-size: 0.938rem;
}

.error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  padding: 1rem;
  border-radius: 8px;
  margin: 1rem 0;
  font-size: 0.938rem;
}
</style>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: var(--sidebar-w) minmax(0, 1fr);
  min-height: 100vh;
  min-height: 100dvh;
  transition: grid-template-columns var(--duration) var(--ease);
}
.shell.is-collapsed { grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr); }

/* No overflow:hidden on the sidebar so footer popovers can extend outside it */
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
}
.sidebar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-h);
  flex: none;
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--color-sidebar-border);
  color: var(--color-sidebar-text-active);
  white-space: nowrap;
  overflow: hidden;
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
  font-weight: var(--weight-semibold);
}
.brand-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.2; }
.brand-name {
  font-weight: var(--weight-semibold);
  font-size: var(--text-sm);
  overflow: hidden;
  text-overflow: ellipsis;
}
.brand-sub {
  font-size: var(--text-xs);
  color: var(--color-sidebar-text);
  overflow: hidden;
  text-overflow: ellipsis;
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
  font-weight: var(--weight-medium);
  white-space: nowrap;
  transition: background var(--duration) var(--ease), color var(--duration) var(--ease);
}
.nav-link:hover { background: var(--color-sidebar-hover); color: var(--color-sidebar-text-active); }
.nav-link.active {
  background: var(--color-sidebar-active);
  color: var(--color-sidebar-text-active);
  box-shadow: inset 2px 0 0 var(--color-accent);
}
.nav-icon { flex: none; }
.sidebar-footer {
  flex: none;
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
.collapse-btn { align-self: flex-end; }
.collapse-btn:hover { background: var(--color-sidebar-hover); color: var(--color-sidebar-text-active); }

/* Collapsed rail: icons only, centered */
.is-collapsed .brand-text,
.is-collapsed .nav-label { display: none; }
.is-collapsed .sidebar-brand { justify-content: center; padding: 0; }
.is-collapsed .nav-link { justify-content: center; padding: 0; }
.is-collapsed .collapse-btn { align-self: center; }

.main { min-width: 0; display: flex; flex-direction: column; }
.topbar {
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-height: var(--topbar-h);
  padding: var(--space-2) var(--space-6);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}
.menu-btn { display: none; color: var(--color-text); }
.menu-btn:hover { background: var(--color-surface-muted); }
.content {
  flex: 1;
  width: 100%;
  max-width: var(--content-max-w);
  margin: 0 auto;
  padding: var(--space-8) var(--space-6);
}

/*
 * Tablet (769px-1024px): the grid column stays at the 64px rail width. When the user
 * expands the sidebar it grows to full width and overlaps the content (sticky item
 * wider than its grid cell) so the page never reflows or gets squeezed.
 */
@media (min-width: 769px) and (max-width: 1024px) {
  .shell, .shell.is-collapsed { grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr); }
  .sidebar { width: var(--sidebar-w-collapsed); transition: width var(--duration) var(--ease); }
  .shell.is-overlay .sidebar { width: var(--sidebar-w); box-shadow: var(--shadow-lg); }
}

/* Mobile: sidebar becomes an overlay drawer (768px matches --breakpoint-mobile) */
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
  /* Icon-only rail makes no sense in a drawer: always show labels */
  .is-collapsed .brand-text { display: flex; }
  .is-collapsed .nav-label { display: inline; }
  .is-collapsed .sidebar-brand { justify-content: flex-start; padding: 0 var(--space-4); }
  .is-collapsed .nav-link { justify-content: flex-start; padding: 0 var(--space-3); }
  .collapse-btn { display: none; }
  .menu-btn { display: grid; }
  .backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); z-index: var(--z-backdrop); }
  .content { padding: var(--space-6) var(--space-4); }
  .topbar { padding: var(--space-2) var(--space-4); }
}
</style>
