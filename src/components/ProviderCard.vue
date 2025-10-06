<script setup lang="ts">
import { ref } from 'vue'
import type { Provider } from '@/types'
import { useResourceStore } from '@/stores/resource'

const props = defineProps<{
  provider: Provider
}>()

const resourceStore = useResourceStore()
const loading = ref(false)
const error = ref<string | null>(null)

const callEndpoint = async (endpoint: string) => {
  loading.value = true
  error.value = null

  try {
    const url = await resourceStore.callCustomEndpoint(props.provider.id, endpoint)
    window.open(url, '_blank')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to call endpoint'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="bg-white rounded-lg shadow-md p-6">
    <h3 class="text-xl font-semibold mb-2">{{ provider.name }}</h3>
    <p class="text-sm text-gray-600 mb-1">Version: {{ provider.version }}</p>
    <p class="text-sm text-gray-600 mb-4">{{ provider.description }}</p>

    <div v-if="provider.capabilities && provider.capabilities.length > 0" class="mb-4">
      <h4 class="text-sm font-medium text-gray-700 mb-2">Capabilities:</h4>
      <div class="flex flex-wrap gap-2">
        <span
          v-for="capability in provider.capabilities"
          :key="capability"
          class="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
        >
          {{ capability }}
        </span>
      </div>
    </div>

    <div v-if="provider.customEndpoints && provider.customEndpoints.length > 0" class="space-y-2">
      <h4 class="text-sm font-medium text-gray-700 mb-2">Custom Endpoints:</h4>
      <button
        v-for="endpoint in provider.customEndpoints"
        :key="endpoint.path"
        @click="callEndpoint(endpoint.path)"
        :disabled="loading"
        class="w-full px-3 py-2 bg-purple-600 text-white text-sm rounded hover:bg-purple-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {{ endpoint.description || endpoint.path }}
      </button>
    </div>

    <div v-if="error" class="mt-4 p-3 bg-red-100 text-red-700 text-sm rounded">
      {{ error }}
    </div>
  </div>
</template>
