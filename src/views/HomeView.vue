<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useOrganizationStore } from '@/stores/organization'

const router = useRouter()
const organizationStore = useOrganizationStore()

const newOrgName = ref('')
const showCreateForm = ref(false)
const errorMessage = ref('')
const orgNameInput = ref<HTMLInputElement>()

const toggleCreateForm = async () => {
  showCreateForm.value = !showCreateForm.value
  errorMessage.value = ''
  if (showCreateForm.value) {
    await nextTick()
    orgNameInput.value?.focus()
  }
}

const createOrganization = () => {
  if (newOrgName.value.trim()) {
    try {
      const org = organizationStore.createOrganization(newOrgName.value.trim())
      newOrgName.value = ''
      showCreateForm.value = false
      errorMessage.value = ''
      router.push(`/${org.slug}`)
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Failed to create organization'
    }
  }
}

const goToOrganization = (orgSlug: string) => {
  router.push(`/${orgSlug}`)
}

const deleteOrg = (orgId: string, event: Event) => {
  event.stopPropagation()
  if (confirm('Are you sure you want to delete this organization?')) {
    organizationStore.deleteOrganization(orgId)
  }
}
</script>

<template>
  <div class="max-w-4xl mx-auto">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold">Organizations</h1>
      <button
        @click="toggleCreateForm"
        class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
      >
        Create Organization
      </button>
    </div>

    <div v-if="showCreateForm" class="bg-white rounded-lg shadow-md p-6 mb-6">
      <h2 class="text-xl font-semibold mb-4">New Organization</h2>
      <div v-if="errorMessage" class="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">
        {{ errorMessage }}
      </div>
      <form @submit.prevent="createOrganization" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Organization Name
          </label>
          <input
            ref="orgNameInput"
            v-model="newOrgName"
            type="text"
            required
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter organization name"
          />
        </div>
        <div class="flex gap-2">
          <button
            type="submit"
            class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Create
          </button>
          <button
            type="button"
            @click="showCreateForm = false"
            class="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>

    <div v-if="organizationStore.organizations.length === 0" class="text-center py-12 text-gray-500">
      <p class="text-lg">No organizations yet. Create one to get started!</p>
    </div>

    <div v-else class="grid gap-4">
      <div
        v-for="org in organizationStore.organizations"
        :key="org.id"
        @click="goToOrganization(org.slug)"
        class="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition cursor-pointer"
      >
        <div class="flex justify-between items-start">
          <div>
            <h3 class="text-xl font-semibold mb-2">{{ org.name }}</h3>
            <p class="text-sm text-gray-500">
              Created: {{ new Date(org.created).toLocaleDateString() }}
            </p>
          </div>
          <button
            @click="deleteOrg(org.id, $event)"
            class="px-3 py-1 text-sm bg-red-100 text-red-600 rounded hover:bg-red-200 transition"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
