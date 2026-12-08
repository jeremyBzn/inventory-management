<template>
  <div class="language-switcher">
    <button
      class="language-button"
      @click="toggleDropdown"
      @blur="handleBlur"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        class="globe-icon"
      >
        <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5"/>
        <path d="M3 10H17" stroke="currentColor" stroke-width="1.5"/>
        <path d="M10 3C10 3 7.5 5.5 7.5 10C7.5 14.5 10 17 10 17" stroke="currentColor" stroke-width="1.5"/>
        <path d="M10 3C10 3 12.5 5.5 12.5 10C12.5 14.5 10 17 10 17" stroke="currentColor" stroke-width="1.5"/>
      </svg>
      <span class="language-label">{{ localeName }}</span>
      <svg
        class="chevron"
        :class="{ 'chevron-open': isDropdownOpen }"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
      >
        <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </button>

    <div v-if="isDropdownOpen" class="dropdown-menu">
      <button
        v-for="locale in availableLocales"
        :key="locale"
        class="dropdown-item"
        :class="{ active: currentLocale === locale }"
        @mousedown.prevent="selectLanguage(locale)"
      >
        <span class="language-name">{{ getLanguageName(locale) }}</span>
        <svg
          v-if="currentLocale === locale"
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          class="check-icon"
        >
          <path d="M4 9L7.5 12.5L14 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '../composables/useI18n'

const { currentLocale, setLocale, availableLocales, localeName } = useI18n()

const isDropdownOpen = ref(false)

const languageNames = {
  en: 'English',
  ja: '日本語'
}

const getLanguageName = (locale) => {
  return languageNames[locale] || locale
}

const toggleDropdown = () => {
  isDropdownOpen.value = !isDropdownOpen.value
}

const handleBlur = () => {
  // Delay to allow mousedown events on dropdown items to fire first
  setTimeout(() => {
    isDropdownOpen.value = false
  }, 200)
}

const selectLanguage = (locale) => {
  setLocale(locale)
  isDropdownOpen.value = false
}
</script>

<style scoped>
.language-switcher {
  position: relative;
}

/* Dark sidebar footer button; icon-only in the collapsed rail */
.language-button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--duration) var(--ease);
  font-family: inherit;
  font-size: var(--text-sm);
  color: var(--color-sidebar-text);
}

.language-button:hover {
  background: var(--color-sidebar-hover);
  color: var(--color-sidebar-text-active);
}

.globe-icon {
  flex-shrink: 0;
  margin: 0 var(--space-1);
}

.language-label {
  flex: 1;
  text-align: left;
  font-weight: var(--weight-medium);
}

.chevron {
  color: var(--color-sidebar-text);
  /* Popover opens upward: chevron points up when closed */
  transform: rotate(180deg);
  transition: transform var(--duration) var(--ease);
  flex-shrink: 0;
}

.chevron-open {
  transform: rotate(0deg);
}

/* Whole selector inside :global(): Vue's scoped compiler drops the descendant part of
   `:global(.x) .y`, so the rail rules never matched. Rail only applies above the mobile drawer. */
@media (min-width: 769px) {
  :global(.is-collapsed .language-switcher .language-label),
  :global(.is-collapsed .language-switcher .chevron) { display: none; }
  :global(.is-collapsed .language-switcher .language-button) { justify-content: center; padding: var(--space-2) 0; }
}

/* Popover opens upward and outward (right of the sidebar) so it is never clipped */
.dropdown-menu {
  position: absolute;
  bottom: 0;
  left: calc(100% + var(--space-3));
  min-width: 160px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  z-index: var(--z-drawer);
  overflow: hidden;
}

/* In the mobile drawer there is no room to the right: open above instead */
@media (max-width: 768px) {
  .dropdown-menu {
    bottom: calc(100% + var(--space-2));
    left: 0;
    width: calc(var(--sidebar-w) - 2 * var(--space-3));
  }
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
  transition: background var(--duration) var(--ease);
  font-family: inherit;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text);
}

.dropdown-item:hover {
  background: var(--color-surface-muted);
}

.dropdown-item.active {
  background: var(--color-accent-soft);
  color: var(--color-accent);
}

.language-name {
  flex: 1;
}

.check-icon {
  color: var(--color-accent);
  flex-shrink: 0;
}
</style>
