<script setup lang="ts">
import { ref, computed } from 'vue'
import { useProviderStore } from '@/stores/provider'
import { useResourceStore } from '@/stores/resource'
import { useProjectStore } from '@/stores/project'
import type { ProvisionRequest } from '@/types'

const props = defineProps<{
  projectId: string
}>()

const emit = defineEmits<{
  close: []
}>()

const providerStore = useProviderStore()
const resourceStore = useResourceStore()
const projectStore = useProjectStore()

const project = computed(() => projectStore.getProjectById(props.projectId))

const selectedProviderId = ref('')
const resourceType = ref('')
const resourceName = ref('')
const configFields = ref<Record<string, string>>({})

const loading = ref(false)
const error = ref<string | null>(null)
const success = ref(false)

const addConfigField = () => {
  const key = prompt('Enter configuration key:')
  if (key && key.trim()) {
    configFields.value[key.trim()] = ''
  }
}

const removeConfigField = (key: string) => {
  delete configFields.value[key]
}

const provision = async () => {
  if (!selectedProviderId.value || !resourceType.value || !resourceName.value) {
    error.value = 'Please fill in all required fields'
    return
  }

  loading.value = true
  error.value = null
  success.value = false

  try {
    const configuration: Record<string, any> = { ...configFields.value }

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
    success.value = true

    // Reset form
    setTimeout(() => {
      emit('close')
    }, 1500)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to provision resource'
  } finally {
    loading.value = false
  }
}

const cancel = () => {
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
      <div class="p-6">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-2xl font-bold">Provision New Resource</h2>
          <button
            @click="cancel"
            class="text-gray-500 hover:text-gray-700 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <form @submit.prevent="provision" class="space-y-6">
          <!-- Provider Selection -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Provider *
            </label>
            <select
              v-model="selectedProviderId"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a provider</option>
              <option
                v-for="provider in providerStore.providers"
                :key="provider.id"
                :value="provider.id"
              >
                {{ provider.name }} ({{ provider.version }})
              </option>
            </select>
          </div>

          <!-- Resource Type -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Resource Type *
            </label>
            <input
              v-model="resourceType"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., vm, container, database"
            />
          </div>

          <!-- Resource Name -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Resource Name *
            </label>
            <input
              v-model="resourceName"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., my-web-server"
            />
          </div>

          <!-- Configuration -->
          <div>
            <div class="flex justify-between items-center mb-2">
              <label class="block text-sm font-medium text-gray-700">
                Configuration
              </label>
              <button
                type="button"
                @click="addConfigField"
                class="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition"
              >
                Add Field
              </button>
            </div>

            <div v-if="Object.keys(configFields).length === 0" class="text-sm text-gray-500 p-3 bg-gray-50 rounded">
              No configuration fields added. Click "Add Field" to add custom configuration.
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="(_value, key) in configFields"
                :key="key"
                class="flex gap-2"
              >
                <input
                  type="text"
                  :value="key"
                  disabled
                  class="w-1/3 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                />
                <input
                  v-model="configFields[key]"
                  type="text"
                  class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  :placeholder="`Value for ${key}`"
                />
                <button
                  type="button"
                  @click="removeConfigField(key)"
                  class="px-3 py-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>

          <!-- SSH Keys Info -->
          <div v-if="project && project.sshKeys.length > 0" class="p-3 bg-blue-50 rounded">
            <p class="text-sm text-blue-800">
              <span class="font-medium">{{ project.sshKeys.length }} SSH key(s)</span> will be automatically included in the resource configuration.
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
              class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {{ loading ? 'Provisioning...' : 'Provision Resource' }}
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
