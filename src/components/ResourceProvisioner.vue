<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useProviderStore } from '@/stores/provider'
import { useResourceStore } from '@/stores/resource'
import { useProjectStore } from '@/stores/project'
import type { ProvisionRequest } from '@/types'

const props = defineProps<{
  projectId: string
  preselectedProviderId?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const providerStore = useProviderStore()
const resourceStore = useResourceStore()
const projectStore = useProjectStore()

const project = computed(() => projectStore.getProjectById(props.projectId))

const selectedProviderId = ref(props.preselectedProviderId || '')
const resourceName = ref('')

const loading = ref(false)
const error = ref<string | null>(null)
const success = ref(false)

// Get provider info
const provider = computed(() =>
  selectedProviderId.value ? providerStore.getProviderById(selectedProviderId.value) : null
)

// Auto-detect resource type from provider
const resourceType = computed(() => {
  if (provider.value) {
    // First try to get from resourceType property (if provider has it)
    if ((provider.value as any).resourceType) {
      return (provider.value as any).resourceType.typeId
    }
    // Fallback to first capability
    if (provider.value.capabilities && provider.value.capabilities.length > 0) {
      return provider.value.capabilities[0]
    }
  }
  return ''
})

const provision = async () => {
  if (!selectedProviderId.value) {
    error.value = 'Please select a provider'
    return
  }

  if (!resourceType.value) {
    error.value = 'Provider has no resource type configured'
    return
  }

  if (!resourceName.value.trim()) {
    error.value = 'Please enter a resource name'
    return
  }

  loading.value = true
  error.value = null
  success.value = false

  try {
    const configuration: Record<string, any> = {}

    // Add SSH keys to configuration if available
    if (project.value && project.value.sshKeys.length > 0) {
      configuration.sshKeys = project.value.sshKeys
    }

    const request: ProvisionRequest = {
      projectId: props.projectId,
      providerId: selectedProviderId.value,
      type: resourceType.value,
      name: resourceName.value,
      configuration
    }

    await resourceStore.provisionResource(request)

    // Close immediately and show the new resource
    emit('close')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to provision resource'
  } finally {
    loading.value = false
  }
}

const cancel = () => {
  emit('close')
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    cancel()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div class="bg-white rounded-lg shadow-xl max-w-md w-full">
      <div class="p-6">
        <div class="flex justify-between items-center mb-6">
          <div>
            <h2 class="text-2xl font-bold">Provision Resource</h2>
            <p v-if="provider" class="text-sm text-gray-600 mt-1">{{ provider.name }}</p>
          </div>
          <button
            @click="cancel"
            class="text-gray-500 hover:text-gray-700 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <form @submit.prevent="provision" class="space-y-4">
          <!-- Resource Name -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Resource Name *
            </label>
            <input
              v-model="resourceName"
              type="text"
              required
              autofocus
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., my-web-server"
            />
          </div>

          <!-- SSH Keys Info -->
          <div v-if="project && project.sshKeys.length > 0" class="p-3 bg-blue-50 rounded text-xs">
            <p class="text-blue-800">
              <span class="font-medium">{{ project.sshKeys.length }} SSH key(s)</span> will be automatically included.
            </p>
          </div>

          <!-- Error Message -->
          <div v-if="error" class="p-3 bg-red-100 text-red-700 text-sm rounded">
            {{ error }}
          </div>

          <!-- Success Message -->
          <div v-if="success" class="p-3 bg-green-100 text-green-700 text-sm rounded">
            Resource provisioned successfully!
          </div>

          <!-- Actions -->
          <div class="flex gap-2 pt-4">
            <button
              type="submit"
              :disabled="loading || success"
              class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              {{ loading ? 'Provisioning...' : 'Create' }}
            </button>
            <button
              type="button"
              @click="cancel"
              :disabled="loading"
              class="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition disabled:cursor-not-allowed"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
