import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Project } from '@/types'
import { useUserStore } from './user'
import { slugify } from '@/utils/slugify'

const STORAGE_KEY_PREFIX = 'platform-projects'

export const useProjectStore = defineStore('project', () => {
  const projects = ref<Project[]>([])

  // Get user-specific storage key
  const getStorageKey = () => {
    const userStore = useUserStore()
    return `${STORAGE_KEY_PREFIX}-${userStore.username}`
  }

  // Load from localStorage
  const loadFromStorage = () => {
    const userStore = useUserStore()
    if (!userStore.username) {
      projects.value = []
      return
    }

    const stored = localStorage.getItem(getStorageKey())
    if (stored) {
      projects.value = JSON.parse(stored)
    } else {
      projects.value = []
    }
  }

  // Save to localStorage
  const saveToStorage = () => {
    const userStore = useUserStore()
    if (!userStore.username) return

    localStorage.setItem(getStorageKey(), JSON.stringify(projects.value))
  }

  // Create project
  const createProject = (name: string, organizationId: string): Project => {
    // Check if project with this name already exists in this organization
    const normalizedName = name.toLowerCase().trim()
    const exists = projects.value.some(
      p => p.organizationId === organizationId && p.name.toLowerCase().trim() === normalizedName
    )
    if (exists) {
      throw new Error(`Project "${name}" already exists in this organization`)
    }

    const project: Project = {
      id: crypto.randomUUID(),
      name,
      slug: slugify(name),
      organizationId,
      sshKeys: [],
      created: new Date().toISOString()
    }
    projects.value.push(project)
    saveToStorage()
    return project
  }

  // Get projects by organization
  const getProjectsByOrganization = (organizationId: string): Project[] => {
    return projects.value.filter(p => p.organizationId === organizationId)
  }

  // Get project by ID
  const getProjectById = (id: string): Project | undefined => {
    return projects.value.find(p => p.id === id)
  }

  // Get project by slug and organization slug
  const getProjectBySlug = (organizationId: string, projectSlug: string): Project | undefined => {
    return projects.value.find(p => p.organizationId === organizationId && p.slug === projectSlug)
  }

  // Add SSH key to project
  const addSshKey = (projectId: string, sshKey: string) => {
    const project = projects.value.find(p => p.id === projectId)
    if (project && !project.sshKeys.includes(sshKey)) {
      project.sshKeys.push(sshKey)
      saveToStorage()
    }
  }

  // Remove SSH key from project
  const removeSshKey = (projectId: string, sshKey: string) => {
    const project = projects.value.find(p => p.id === projectId)
    if (project) {
      project.sshKeys = project.sshKeys.filter(key => key !== sshKey)
      saveToStorage()
    }
  }

  // Delete project
  const deleteProject = (id: string) => {
    projects.value = projects.value.filter(p => p.id !== id)
    saveToStorage()
  }

  // Update project
  const updateProject = (id: string, name: string) => {
    const project = projects.value.find(p => p.id === id)
    if (project) {
      project.name = name
      saveToStorage()
    }
  }

  // Initialize
  loadFromStorage()

  return {
    projects,
    createProject,
    getProjectsByOrganization,
    getProjectById,
    getProjectBySlug,
    addSshKey,
    removeSshKey,
    deleteProject,
    updateProject,
    loadFromStorage
  }
})
