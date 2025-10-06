<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Resource } from '@/types'
import { useResourceStore } from '@/stores/resource'
import { useProviderStore } from '@/stores/provider'

const props = defineProps<{
  resource: Resource
}>()

const resourceStore = useResourceStore()
const providerStore = useProviderStore()

const provider = computed(() => providerStore.getProviderById(props.resource.providerId))
const hasCustomEndpoints = computed(() =>
  provider.value?.customEndpoints && provider.value.customEndpoints.length > 0
)

const loading = ref(false)
const error = ref<string | null>(null)
const showDetails = ref(false)

const callEndpoint = async (endpointName: string) => {
  loading.value = true
  error.value = null

  try {
    const url = await resourceStore.callCustomEndpoint(
      props.resource.providerId,
      props.resource.id,
      endpointName
    )
    window.open(url, '_blank')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to call endpoint'
  } finally {
    loading.value = false
  }
}

const deleteResource = async () => {
  if (confirm(`Are you sure you want to delete resource "${props.resource.name}"?`)) {
    try {
      await resourceStore.deleteResource(props.resource.id)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to delete resource'
    }
  }
}

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    running: 'bg-green-100 text-green-800',
    provisioning: 'bg-yellow-100 text-yellow-800',
    stopped: 'bg-gray-100 text-gray-800',
    error: 'bg-red-100 text-red-800'
  }
  return colors[status] || 'bg-blue-100 text-blue-800'
}
</script>

<template>
  <div class="bg-white rounded-lg shadow-md p-6">
    <div class="flex justify-between items-start mb-4">
      <div>
        <h3 class="text-xl font-semibold mb-1">{{ resource.name }}</h3>
        <p class="text-sm text-gray-600">Type: {{ resource.type }}</p>
      </div>
      <span :class="['px-2 py-1 text-xs rounded font-medium', getStatusColor(resource.status)]">
        {{ resource.status }}
      </span>
    </div>

    <p class="text-sm text-gray-500 mb-4">
      Created: {{ new Date(resource.created).toLocaleDateString() }}
    </p>

    <div class="space-y-2">
      <button
        @click="showDetails = !showDetails"
        class="w-full px-3 py-2 bg-gray-100 text-gray-700 text-sm rounded hover:bg-gray-200 transition"
      >
        {{ showDetails ? 'Hide Details' : 'Show Details' }}
      </button>

      <div v-if="showDetails" class="p-3 bg-gray-50 rounded text-xs">
        <p class="font-medium mb-2">Configuration:</p>
        <pre class="whitespace-pre-wrap overflow-auto">{{ JSON.stringify(resource.configuration, null, 2) }}</pre>
      </div>

      <div v-if="hasCustomEndpoints" class="space-y-2">
        <p class="text-sm font-medium text-gray-700">Actions:</p>
        <button
          v-for="endpoint in provider?.customEndpoints"
          :key="endpoint.name"
          @click="callEndpoint(endpoint.name)"
          :disabled="loading"
          class="w-full px-3 py-2 bg-purple-600 text-white text-sm rounded hover:bg-purple-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {{ endpoint.title || endpoint.description || endpoint.name }}
        </button>
      </div>

      <button
        @click="deleteResource"
        class="w-full px-3 py-2 bg-red-100 text-red-600 text-sm rounded hover:bg-red-200 transition"
      >
        Delete Resource
      </button>
    </div>

    <div v-if="error" class="mt-4 p-3 bg-red-100 text-red-700 text-sm rounded">
      {{ error }}
    </div>
  </div>
</template>
