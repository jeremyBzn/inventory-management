import { ref, computed, watch, getCurrentScope, onScopeDispose } from 'vue'

const STORAGE_KEY = 'sidebar-collapsed'

// Keep in sync with the tablet media query in App.vue (769px-1024px)
const tabletQuery = window.matchMedia('(min-width: 769px) and (max-width: 1024px)')

// Module-level refs so every component shares one sidebar state (same singleton
// pattern as useFilters).
const collapsed = ref(localStorage.getItem(STORAGE_KEY) === 'true') // saved desktop preference
const drawerOpen = ref(false)
const isTablet = ref(tabletQuery.matches)
// Session-only expansion on tablet. Kept separate from `collapsed` so the
// automatic tablet rail never overwrites the saved desktop preference.
const tabletExpanded = ref(false)

// Persist only the manual desktop preference; the mobile drawer always starts closed.
watch(collapsed, (value) => localStorage.setItem(STORAGE_KEY, String(value)))

// What the UI should render: tablet defaults to the rail unless temporarily expanded,
// otherwise the saved preference applies.
const effectiveCollapsed = computed(() => (isTablet.value ? !tabletExpanded.value : collapsed.value))

const onTabletChange = (e) => {
  isTablet.value = e.matches
  // Leaving or re-entering tablet width always starts from the rail again
  tabletExpanded.value = false
}

// Reference-counted listener: attached while at least one consumer is alive.
let consumers = 0
const subscribe = () => {
  if (consumers++ === 0) {
    isTablet.value = tabletQuery.matches // resync in case it changed while unsubscribed
    tabletQuery.addEventListener('change', onTabletChange)
  }
}
const unsubscribe = () => {
  if (--consumers === 0) tabletQuery.removeEventListener('change', onTabletChange)
}

export function useSidebar() {
  if (getCurrentScope()) {
    subscribe()
    onScopeDispose(unsubscribe)
  }

  const toggleCollapsed = () => {
    if (isTablet.value) tabletExpanded.value = !tabletExpanded.value
    else collapsed.value = !collapsed.value
  }
  const openDrawer = () => { drawerOpen.value = true }
  // Also folds a temporarily expanded tablet sidebar (called on navigation / Escape)
  const closeDrawer = () => {
    drawerOpen.value = false
    tabletExpanded.value = false
  }

  return {
    collapsed: effectiveCollapsed, // existing API name now reflects the effective state
    effectiveCollapsed,
    isTablet,
    drawerOpen,
    toggleCollapsed,
    openDrawer,
    closeDrawer
  }
}
