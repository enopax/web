import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Organization } from '@/types'
import { useUserStore } from './user'

const STORAGE_KEY_PREFIX = 'platform-organizations'

export const useOrganizationStore = defineStore('organization', () => {
  const organizations = ref<Organization[]>([])

  // Get user-specific storage key
  const getStorageKey = () => {
    const userStore = useUserStore()
    return `${STORAGE_KEY_PREFIX}-${userStore.username}`
  }

  // Load from localStorage on initialization
  const loadFromStorage = () => {
    const userStore = useUserStore()
    if (!userStore.username) {
      organizations.value = []
      return
    }

    const stored = localStorage.getItem(getStorageKey())
    if (stored) {
      organizations.value = JSON.parse(stored)
    } else {
      organizations.value = []
    }
  }

  // Save to localStorage
  const saveToStorage = () => {
    const userStore = useUserStore()
    if (!userStore.username) return

    localStorage.setItem(getStorageKey(), JSON.stringify(organizations.value))
  }

  // Create organization
  const createOrganization = (name: string): Organization => {
    const org: Organization = {
      id: crypto.randomUUID(),
      name,
      created: new Date().toISOString()
    }
    organizations.value.push(org)
    saveToStorage()
    return org
  }

  // Get organization by ID
  const getOrganizationById = (id: string): Organization | undefined => {
    return organizations.value.find(org => org.id === id)
  }

  // Delete organization
  const deleteOrganization = (id: string) => {
    organizations.value = organizations.value.filter(org => org.id !== id)
    saveToStorage()
  }

  // Update organization
  const updateOrganization = (id: string, name: string) => {
    const org = organizations.value.find(org => org.id === id)
    if (org) {
      org.name = name
      saveToStorage()
    }
  }

  // Initialize on store creation
  loadFromStorage()

  return {
    organizations,
    createOrganization,
    getOrganizationById,
    deleteOrganization,
    updateOrganization,
    loadFromStorage
  }
})
