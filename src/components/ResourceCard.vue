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
  try {
    await resourceStore.deleteResource(props.resource.id)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to delete resource'
  }
}

const copyAccess = async () => {
  if (props.resource.access) {
    try {
      await navigator.clipboard.writeText(props.resource.access)
    } catch (err) {
      error.value = 'Failed to copy to clipboard'
    }
  }
}

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    active: 'bg-green-100 text-green-800',
    running: 'bg-green-100 text-green-800',
    provisioning: 'bg-yellow-100 text-yellow-800',
    stopped: 'bg-gray-100 text-gray-800',
    error: 'bg-red-100 text-red-800'
  }
  return colors[status] || 'bg-blue-100 text-blue-800'
}
</script>

<template>
  <div class="border-b border-gray-200 py-3 px-4 hover:bg-gray-50 transition flex items-center gap-4">
    <div class="flex-1 min-w-0 flex items-center gap-4">
      <div class="flex-shrink-0 w-32">
        <h3 class="font-medium text-sm truncate">{{ resource.name }}</h3>
      </div>

      <span :class="['px-2 py-0.5 text-xs rounded-full font-medium whitespace-nowrap flex-shrink-0', getStatusColor(resource.status)]">
        {{ resource.status }}
      </span>

      <div class="flex-1 min-w-0 flex items-center gap-2 text-sm text-gray-600">
        <span class="truncate w-48 flex-shrink-0">{{ resource.type }}</span>
        <code v-if="resource.access" class="text-xs font-mono truncate flex-1">{{ resource.access }}</code>
        <span v-else class="flex-1"></span>
      </div>
    </div>

    <div class="flex items-center gap-2 flex-shrink-0">
      <button
        v-if="resource.access"
        @click="copyAccess"
        class="p-1.5 text-gray-400 hover:text-gray-600 transition"
        title="Copy access info"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </button>

      <button
        v-for="endpoint in provider?.customEndpoints"
        :key="endpoint.name"
        @click="callEndpoint(endpoint.name)"
        :disabled="loading"
        :title="endpoint.title || endpoint.description || endpoint.name"
        class="p-1.5 text-purple-600 hover:bg-purple-50 rounded transition disabled:opacity-50"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>

      <button
        @click="deleteResource"
        title="Delete resource"
        class="p-1.5 text-red-600 hover:bg-red-50 rounded transition"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  </div>
</template>
