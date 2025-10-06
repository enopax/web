import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Provider } from '@/types'
import { providerConfigs } from '@/config/providers'

export const useProviderStore = defineStore('provider', () => {
  const providers = ref<Provider[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Discover providers from configured APIs
  const discoverProviders = async () => {
    loading.value = true
    error.value = null
    providers.value = []

    try {
      const promises = providerConfigs.map(async (config) => {
        const headers: HeadersInit = {
          'Content-Type': 'application/json'
        }
        if (config.apiKey && config.apiKey.trim() !== '') {
          headers['X-API-Key'] = config.apiKey
        }

        const response = await fetch(`${config.url}/providers/info`, {
          headers
        })

        if (!response.ok) {
          throw new Error(`Failed to fetch from ${config.url}: ${response.statusText}`)
        }

        const data = await response.json()

        // API returns {providers: [...]} - extract and transform each provider
        if (data.providers && Array.isArray(data.providers)) {
          return data.providers.map((p: any) => ({
            id: `${config.url}/${p.providerId}`,
            name: p.providerName || p.name,
            version: p.version,
            description: p.description,
            capabilities: p.resourceType ? [p.resourceType.typeId] : [],
            customEndpoints: p.customEndpoints || [],
            resourceType: p.resourceType,
            _config: config,
            _providerId: p.providerId,
            _endpoint: p.endpoint
          }))
        }

        return []
      })

      const results = await Promise.allSettled(promises)

      results.forEach((result) => {
        if (result.status === 'fulfilled') {
          // Flatten the array of provider arrays
          providers.value.push(...result.value)
        } else {
          console.error('Provider discovery failed:', result.reason)
        }
      })

      if (providers.value.length === 0) {
        error.value = 'No providers could be discovered'
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error occurred'
    } finally {
      loading.value = false
    }
  }

  // Get provider by ID
  const getProviderById = (id: string): Provider | undefined => {
    return providers.value.find(p => p.id === id)
  }

  // Get provider config
  const getProviderConfig = (providerId: string) => {
    // Provider ID is now in format: "http://localhost:3001/example-provider"
    // Extract the base URL
    const provider = providers.value.find(p => p.id === providerId)
    if (provider && (provider as any)._config) {
      return (provider as any)._config
    }
    // Fallback: try to match by URL prefix
    return providerConfigs.find(config => providerId.startsWith(config.url))
  }

  return {
    providers,
    loading,
    error,
    discoverProviders,
    getProviderById,
    getProviderConfig
  }
})
