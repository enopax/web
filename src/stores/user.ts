import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const STORAGE_KEY = 'platform-username'

export const useUserStore = defineStore('user', () => {
  const username = ref<string>('')

  // Load from localStorage on initialization
  const loadFromStorage = () => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      username.value = stored
    }
  }

  // Save to localStorage
  const saveToStorage = () => {
    if (username.value) {
      localStorage.setItem(STORAGE_KEY, username.value)
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  // Reload all user-specific data stores
  const reloadDataStores = () => {
    // Import stores dynamically to avoid circular dependencies
    import('./organization').then(({ useOrganizationStore }) => {
      const orgStore = useOrganizationStore()
      orgStore.loadFromStorage()
    })
    import('./project').then(({ useProjectStore }) => {
      const projectStore = useProjectStore()
      projectStore.loadFromStorage()
    })
    import('./resource').then(({ useResourceStore }) => {
      const resourceStore = useResourceStore()
      resourceStore.loadFromStorage()
    })
  }

  // Set username
  const setUsername = (name: string) => {
    username.value = name.trim()
    saveToStorage()
    // Reload data for the new user
    reloadDataStores()
  }

  // Clear username (logout)
  const clearUsername = () => {
    username.value = ''
    localStorage.removeItem(STORAGE_KEY)
    // Clear all data
    reloadDataStores()
  }

  // Check if user is logged in
  const isLoggedIn = computed(() => username.value.length > 0)

  // Initialize on store creation
  loadFromStorage()

  return {
    username,
    isLoggedIn,
    setUsername,
    clearUsername
  }
})
