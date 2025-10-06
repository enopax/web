<script setup lang="ts">
import type { Provider } from '@/types'

const props = defineProps<{
  provider: Provider
}>()

const emit = defineEmits<{
  provision: [providerId: string]
}>()

const provisionResource = () => {
  emit('provision', props.provider.id)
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

    <!-- Provision Resource Button -->
    <button
      @click="provisionResource"
      class="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
    >
      Provision Resource
    </button>
  </div>
</template>
