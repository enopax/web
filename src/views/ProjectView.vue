<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useProjectStore } from '@/stores/project'
import { useOrganizationStore } from '@/stores/organization'
import { useProviderStore } from '@/stores/provider'
import { useResourceStore } from '@/stores/resource'
import ProviderCard from '@/components/ProviderCard.vue'
import ResourceCard from '@/components/ResourceCard.vue'
import SSHKeyManager from '@/components/SSHKeyManager.vue'
import ResourceProvisioner from '@/components/ResourceProvisioner.vue'

const props = defineProps<{
  orgSlug: string
  projectSlug: string
}>()

const router = useRouter()
const projectStore = useProjectStore()
const organizationStore = useOrganizationStore()
const providerStore = useProviderStore()
const resourceStore = useResourceStore()

const organization = computed(() => organizationStore.getOrganizationBySlug(props.orgSlug))
const project = computed(() => {
  const org = organization.value
  return org ? projectStore.getProjectBySlug(org.id, props.projectSlug) : undefined
})
const resources = computed(() => {
  const proj = project.value
  return proj ? resourceStore.getResourcesByProject(proj.id) : []
})

const sortField = ref<'name' | 'status' | 'type'>('name')
const sortDirection = ref<'asc' | 'desc'>('asc')

const sortedResources = computed(() => {
  const sorted = [...resources.value].sort((a, b) => {
    let aVal = a[sortField.value]
    let bVal = b[sortField.value]

    if (typeof aVal === 'string') aVal = aVal.toLowerCase()
    if (typeof bVal === 'string') bVal = bVal.toLowerCase()

    if (aVal < bVal) return sortDirection.value === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection.value === 'asc' ? 1 : -1
    return 0
  })
  return sorted
})

const sortBy = (field: 'name' | 'status' | 'type') => {
  if (sortField.value === field) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = field
    sortDirection.value = 'asc'
  }
}

const activeTab = ref<'resources' | 'ssh' | 'providers'>('resources')
const showProvisioner = ref(false)
const selectedProviderId = ref<string>()

onMounted(async () => {
  if (providerStore.providers.length === 0) {
    await providerStore.discoverProviders()
  }
})

const goBack = () => {
  router.push(`/${props.orgSlug}`)
}

const openProvisioner = (providerId?: string) => {
  if (providerId && typeof providerId === 'string') {
    selectedProviderId.value = providerId
    showProvisioner.value = true
  } else {
    // No provider selected - switch to providers tab to choose one
    activeTab.value = 'providers'
  }
}

const closeProvisioner = () => {
  showProvisioner.value = false
  selectedProviderId.value = undefined
}

const refreshResources = async () => {
  if (project.value) {
    try {
      await resourceStore.refreshResourcesFromProvider(project.value.id)
    } catch (err) {
      console.error('Failed to refresh resources:', err)
    }
  }
}
</script>

<template>
  <div class="max-w-6xl mx-auto">
    <div v-if="!organization || !project" class="text-center py-12">
      <p class="text-lg text-red-600">Project not found</p>
      <button @click="goBack" class="mt-4 px-4 py-2 bg-gray-600 text-white rounded-lg">
        Back
      </button>
    </div>

    <div v-else>
      <div class="flex items-center gap-4 mb-8">
        <button
          @click="goBack"
          class="px-3 py-2 text-gray-600 hover:text-gray-800 transition"
        >
          ← Back
        </button>
        <div class="flex-1">
          <h1 class="text-3xl font-bold">{{ project.name }}</h1>
          <p class="text-gray-500">{{ organization.name }}</p>
        </div>
        <div v-if="activeTab === 'resources'" class="flex items-center gap-2">
          <button
            @click="refreshResources"
            :disabled="resourceStore.loading"
            class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            title="Refresh resources from provider"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            @click="openProvisioner"
            class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            Provision Resource
          </button>
        </div>
      </div>

      <!-- Tabs -->
      <div class="border-b border-gray-200 mb-6">
        <nav class="flex gap-8">
          <button
            @click="activeTab = 'resources'"
            :class="[
              'pb-4 px-1 border-b-2 font-medium text-sm transition',
              activeTab === 'resources'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Resources ({{ resources.length }})
          </button>
          <button
            @click="activeTab = 'ssh'"
            :class="[
              'pb-4 px-1 border-b-2 font-medium text-sm transition',
              activeTab === 'ssh'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            SSH Keys ({{ project.sshKeys.length }})
          </button>
          <button
            @click="activeTab = 'providers'"
            :class="[
              'pb-4 px-1 border-b-2 font-medium text-sm transition',
              activeTab === 'providers'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Providers ({{ providerStore.providers.length }})
          </button>
        </nav>
      </div>

      <!-- Resources Tab -->
      <div v-if="activeTab === 'resources'">
        <div v-if="resources.length === 0" class="text-center py-12 text-gray-500">
          <p class="text-lg">No resources provisioned yet.</p>
          <button
            @click="openProvisioner"
            class="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            Provision Your First Resource
          </button>
        </div>
        <div v-else class="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div class="border-b border-gray-200 bg-gray-50 py-2 px-4 flex items-center gap-4 text-xs font-medium text-gray-600 uppercase tracking-wider">
            <button @click="sortBy('name')" class="flex-shrink-0 w-32 flex items-center gap-1 hover:text-gray-900">
              Name
              <svg v-if="sortField === 'name'" class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path :d="sortDirection === 'asc' ? 'M5 10l5-5 5 5H5z' : 'M5 10l5 5 5-5H5z'" />
              </svg>
            </button>
            <button @click="sortBy('status')" class="flex items-center gap-1 hover:text-gray-900">
              Status
              <svg v-if="sortField === 'status'" class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path :d="sortDirection === 'asc' ? 'M5 10l5-5 5 5H5z' : 'M5 10l5 5 5-5H5z'" />
              </svg>
            </button>
            <div class="flex-1 flex items-center gap-2">
              <button @click="sortBy('type')" class="flex items-center gap-1 hover:text-gray-900 w-48 flex-shrink-0">
                Type
                <svg v-if="sortField === 'type'" class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path :d="sortDirection === 'asc' ? 'M5 10l5-5 5 5H5z' : 'M5 10l5 5 5-5H5z'" />
                </svg>
              </button>
              <span class="flex-1">Access</span>
            </div>
            <div class="flex-shrink-0">Actions</div>
          </div>
          <ResourceCard
            v-for="resource in sortedResources"
            :key="resource.id"
            :resource="resource"
          />
        </div>
      </div>

      <!-- SSH Keys Tab -->
      <div v-if="activeTab === 'ssh' && project">
        <SSHKeyManager :project-id="project.id" />
      </div>

      <!-- Providers Tab -->
      <div v-if="activeTab === 'providers'">
        <div v-if="providerStore.loading" class="text-center py-12">
          <p class="text-lg text-gray-500">Loading providers...</p>
        </div>
        <div v-else-if="providerStore.error" class="text-center py-12">
          <p class="text-lg text-red-600">{{ providerStore.error }}</p>
          <button
            @click="providerStore.discoverProviders()"
            class="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Retry
          </button>
        </div>
        <div v-else-if="providerStore.providers.length === 0" class="text-center py-12 text-gray-500">
          <p class="text-lg">No providers available.</p>
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ProviderCard
            v-for="provider in providerStore.providers"
            :key="provider.id"
            :provider="provider"
            @provision="openProvisioner"
          />
        </div>
      </div>

      <!-- Resource Provisioner Modal -->
      <ResourceProvisioner
        v-if="showProvisioner && project"
        :project-id="project.id"
        :preselected-provider-id="selectedProviderId"
        @close="closeProvisioner"
      />
    </div>
  </div>
</template>
