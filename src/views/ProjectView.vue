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
  orgId: string
  projectId: string
}>()

const router = useRouter()
const projectStore = useProjectStore()
const organizationStore = useOrganizationStore()
const providerStore = useProviderStore()
const resourceStore = useResourceStore()

const organization = computed(() => organizationStore.getOrganizationById(props.orgId))
const project = computed(() => projectStore.getProjectById(props.projectId))
const resources = computed(() => resourceStore.getResourcesByProject(props.projectId))

const activeTab = ref<'resources' | 'ssh' | 'providers'>('resources')
const showProvisioner = ref(false)
const selectedProviderId = ref<string>()

onMounted(async () => {
  if (providerStore.providers.length === 0) {
    await providerStore.discoverProviders()
  }
})

const goBack = () => {
  router.push(`/org/${props.orgId}`)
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
        <button
          v-if="activeTab === 'resources'"
          @click="openProvisioner"
          class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          Provision Resource
        </button>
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
        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ResourceCard
            v-for="resource in resources"
            :key="resource.id"
            :resource="resource"
          />
        </div>
      </div>

      <!-- SSH Keys Tab -->
      <div v-if="activeTab === 'ssh'">
        <SSHKeyManager :project-id="projectId" />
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
        v-if="showProvisioner"
        :project-id="projectId"
        :preselected-provider-id="selectedProviderId"
        @close="closeProvisioner"
      />
    </div>
  </div>
</template>
