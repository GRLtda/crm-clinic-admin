import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const COLLAPSED_KEY = 'admin_sidebar_collapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Estado da UI do layout: sidebar mobile e sidebar recolhida (240px ↔ 72px).
 * A preferência de recolher fica salva no navegador.
 */
export const useLayoutStore = defineStore('layout', () => {
  const isSidebarOpen = ref(false)
  const isSidebarCollapsed = ref(readCollapsed())

  watch(isSidebarCollapsed, (value) => {
    try {
      localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0')
    } catch {
      /* navegador sem armazenamento: vale só nesta aba */
    }
  })

  function openSidebar() {
    isSidebarOpen.value = true
  }

  function closeSidebar() {
    isSidebarOpen.value = false
  }

  function toggleSidebar() {
    isSidebarOpen.value = !isSidebarOpen.value
  }

  function toggleSidebarCollapsed() {
    isSidebarCollapsed.value = !isSidebarCollapsed.value
  }

  return { isSidebarOpen, isSidebarCollapsed, openSidebar, closeSidebar, toggleSidebar, toggleSidebarCollapsed }
})
