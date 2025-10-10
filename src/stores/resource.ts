import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Resource, ProvisionRequest } from '@/types'
import { useProviderStore } from './provider'
import { useUserStore } from './user'
import { useProjectStore } from './project'
import { useOrganizationStore } from './organization'

const STORAGE_KEY_PREFIX = 'platform-resources'

export const useResourceStore = defineStore('resource', () => {
  const resources = ref<Resource[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Get user-specific storage key
  const getStorageKey = () => {
    const userStore = useUserStore()
    return `${STORAGE_KEY_PREFIX}-${userStore.username}`
  }

  // Load from localStorage
  const loadFromStorage = () => {
    const userStore = useUserStore()
    if (!userStore.username) {
      resources.value = []
      return
    }

    const stored = localStorage.getItem(getStorageKey())
    if (stored) {
      resources.value = JSON.parse(stored)
    } else {
      resources.value = []
    }
  }

  // Save to localStorage
  const saveToStorage = () => {
    const userStore = useUserStore()
    if (!userStore.username) return

    localStorage.setItem(getStorageKey(), JSON.stringify(resources.value))
  }

  // Provision a new resource
  const provisionResource = async (request: ProvisionRequest): Promise<Resource> => {
    loading.value = true
    error.value = null

    try {
      const providerStore = useProviderStore()
      const userStore = useUserStore()
      const projectStore = useProjectStore()
      const config = providerStore.getProviderConfig(request.providerId)

      if (!config) {
        throw new Error('Provider configuration not found')
      }

      // Get project and organization to populate metadata
      const project = projectStore.getProjectById(request.projectId)
      const organizationStore = useOrganizationStore()
      const organization = project ? organizationStore.getOrganizationById(project.organizationId) : null

      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      }
      if (config.apiKey && config.apiKey.trim() !== '') {
        headers['X-API-Key'] = config.apiKey
      }

      // Get the provider to access endpoint info
      const provider = providerStore.getProviderById(request.providerId)
      const baseEndpoint = (provider as any)?._endpoint || '/resources'
      const endpoint = `/v1${baseEndpoint}`

      const response = await fetch(`${config.url}${endpoint}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: request.name,
          sshKeys: project?.sshKeys || [],
          userId: userStore.username || 'anonymous',
          projectId: project?.slug,
          projectName: project?.name,
          organizationId: organization?.slug,
          organisationName: organization?.name
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }))
        throw new Error(errorData.message || 'Failed to provision resource')
      }

      const data = await response.json()

      const resource: Resource = {
        id: data.id,
        projectId: request.projectId,
        providerId: request.providerId,
        type: request.type,
        name: request.name,
        status: data.status || 'provisioning',
        configuration: request.configuration,
        access: data.access,
        message: data.message,
        created: new Date().toISOString()
      }

      resources.value.push(resource)
      saveToStorage()

      return resource
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error occurred'
      throw err
    } finally {
      loading.value = false
    }
  }

  // Get resources by project
  const getResourcesByProject = (projectId: string): Resource[] => {
    return resources.value.filter(r => r.projectId === projectId)
  }

  // Get resource by ID
  const getResourceById = (id: string): Resource | undefined => {
    return resources.value.find(r => r.id === id)
  }

  // Delete resource
  const deleteResource = async (id: string) => {
    const resource = resources.value.find(r => r.id === id)
    if (!resource) return

    try {
      const providerStore = useProviderStore()
      const config = providerStore.getProviderConfig(resource.providerId)
      const provider = providerStore.getProviderById(resource.providerId)

      if (config && provider) {
        const headers: HeadersInit = {
          'Content-Type': 'application/json'
        }
        if (config.apiKey) {
          headers['Authorization'] = `Bearer ${config.apiKey}`
        }

        const baseEndpoint = (provider as any)?._endpoint || '/resources'
        const endpoint = `/v1${baseEndpoint}`

        await fetch(`${config.url}${endpoint}/${resource.id}`, {
          method: 'DELETE',
          headers
        })
      }
    } catch (err) {
      console.error('Failed to delete resource from provider:', err)
    }

    // Remove from local storage regardless of API success
    resources.value = resources.value.filter(r => r.id !== id)
    saveToStorage()
  }

  // Call custom endpoint with token
  const callCustomEndpoint = async (
    providerId: string,
    resourceId: string,
    endpointName: string
  ): Promise<string> => {
    const providerStore = useProviderStore()
    const config = providerStore.getProviderConfig(providerId)
    const provider = providerStore.getProviderById(providerId)

    if (!config) {
      throw new Error('Provider configuration not found')
    }

    if (!provider) {
      throw new Error('Provider not found')
    }

    // Get the endpoint path from provider configuration
    const baseEndpoint = (provider as any)._endpoint || '/resources'
    const endpoint = `/v1${baseEndpoint}`

    const headers: HeadersInit = {
      'Content-Type': 'application/json'
    }
    if (config.apiKey) {
      headers['Authorization'] = `Bearer ${config.apiKey}`
    }

    // Call: POST /v1/{endpoint}/:id/{custom}/token
    const tokenUrl = `${config.url}${endpoint}/${resourceId}/${endpointName}/token`

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers
    })

    if (!response.ok) {
      throw new Error(`Failed to get token: ${response.statusText}`)
    }

    const data = await response.json()
    return data.url || data.token
  }

  // Refresh resources from provider
  const refreshResourcesFromProvider = async (projectId: string) => {
    loading.value = true
    error.value = null

    try {
      const projectStore = useProjectStore()
      const organizationStore = useOrganizationStore()
      const providerStore = useProviderStore()

      const project = projectStore.getProjectById(projectId)
      if (!project) {
        throw new Error('Project not found')
      }

      const organization = organizationStore.getOrganizationById(project.organizationId)
      if (!organization) {
        throw new Error('Organization not found')
      }

      // Get existing resources for this project (for comparison)
      const projectResources = getResourcesByProject(projectId)

      // Refresh from ALL available providers (not just ones with existing resources)
      for (const provider of providerStore.providers) {
        const config = providerStore.getProviderConfig(provider.id)

        if (!config) continue

        const headers: HeadersInit = {
          'Content-Type': 'application/json'
        }
        if (config.apiKey && config.apiKey.trim() !== '') {
          headers['X-API-Key'] = config.apiKey
        }

        const baseEndpoint = (provider as any)?._endpoint || '/resources'
        const endpoint = `/v1${baseEndpoint}`

        // Call list with org and project filtering
        const response = await fetch(
          `${config.url}${endpoint}?org=${encodeURIComponent(organization.name)}&project=${encodeURIComponent(project.name)}`,
          { method: 'GET', headers }
        )

        if (!response.ok) {
          console.error(`Failed to refresh from provider ${provider.id}`)
          continue
        }

        const data = await response.json()

        // Handle different response formats (resources, agents, etc.)
        // Find the array property in the response
        const resourceList = data.resources || data.agents || data.items || []

        const providerResourceIds = new Set(
          resourceList.map((r: any) => r.id)
        )

        // Remove resources that no longer exist on provider
        const providerResources = projectResources.filter(r => r.providerId === provider.id)
        for (const resource of providerResources) {
          if (!providerResourceIds.has(resource.id)) {
            // Resource no longer exists on provider, remove from platform
            resources.value = resources.value.filter(r => r.id !== resource.id)
          }
        }

        // Add or update resources from provider
        for (const providerResource of resourceList) {
          const existingResource = resources.value.find(r => r.id === providerResource.id)

          if (!existingResource) {
            // New resource found on provider, add to platform
            const newResource: Resource = {
              id: providerResource.id,
              projectId: projectId,
              providerId: provider.id,
              type: (provider as any).resourceType?.typeId || 'unknown',
              name: providerResource.name || providerResource.id,
              status: providerResource.status || 'active',
              configuration: {},
              access: providerResource.access,
              message: providerResource.message,
              created: new Date().toISOString()
            }

            resources.value.push(newResource)
          } else {
            // Update existing resource with fresh data from provider
            existingResource.type = (provider as any).resourceType?.typeId || existingResource.type
            existingResource.name = providerResource.name || existingResource.name
            existingResource.status = providerResource.status || existingResource.status
            existingResource.access = providerResource.access || existingResource.access
            existingResource.message = providerResource.message
          }
        }
      }

      saveToStorage()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error occurred'
      throw err
    } finally {
      loading.value = false
    }
  }

  // Initialize
  loadFromStorage()

  return {
    resources,
    loading,
    error,
    provisionResource,
    getResourcesByProject,
    getResourceById,
    deleteResource,
    callCustomEndpoint,
    refreshResourcesFromProvider,
    loadFromStorage
  }
})
