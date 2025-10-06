import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Organization } from '@/types'

const STORAGE_KEY = 'platform-organizations'

export const useOrganizationStore = defineStore('organization', () => {
  const organizations = ref<Organization[]>([])

  // Load from localStorage on initialization
  const loadFromStorage = () => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      organizations.value = JSON.parse(stored)
    }
  }

  // Save to localStorage
  const saveToStorage = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(organizations.value))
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
    updateOrganization
  }
})
