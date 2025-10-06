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
        if (config.apiKey) {
          headers['Authorization'] = `Bearer ${config.apiKey}`
        }

        const response = await fetch(`${config.url}/providers/info`, {
          headers
        })

        if (!response.ok) {
          throw new Error(`Failed to fetch from ${config.url}: ${response.statusText}`)
        }

        const data = await response.json()
        return {
          ...data,
          id: config.url, // Use URL as unique ID
          _config: config // Store config for later use
        }
      })

      const results = await Promise.allSettled(promises)

      results.forEach((result) => {
        if (result.status === 'fulfilled') {
          providers.value.push(result.value)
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
    return providerConfigs.find(config => config.url === providerId)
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
