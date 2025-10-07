<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useOrganizationStore } from '@/stores/organization'
import { useProjectStore } from '@/stores/project'

const props = defineProps<{
  orgSlug: string
}>()

const router = useRouter()
const organizationStore = useOrganizationStore()
const projectStore = useProjectStore()

const organization = computed(() => organizationStore.getOrganizationBySlug(props.orgSlug))
const projects = computed(() => {
  const org = organization.value
  return org ? projectStore.getProjectsByOrganization(org.id) : []
})

const newProjectName = ref('')
const showCreateForm = ref(false)
const errorMessage = ref('')
const projectNameInput = ref<HTMLInputElement>()

const toggleCreateForm = async () => {
  showCreateForm.value = !showCreateForm.value
  errorMessage.value = ''
  if (showCreateForm.value) {
    await nextTick()
    projectNameInput.value?.focus()
  }
}

const createProject = () => {
  if (newProjectName.value.trim() && organization.value) {
    try {
      const project = projectStore.createProject(newProjectName.value.trim(), organization.value.id)
      newProjectName.value = ''
      showCreateForm.value = false
      errorMessage.value = ''
      router.push(`/${props.orgSlug}/${project.slug}`)
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Failed to create project'
    }
  }
}

const goToProject = (projectSlug: string) => {
  router.push(`/${props.orgSlug}/${projectSlug}`)
}

const deleteProject = (projectId: string, event: Event) => {
  event.stopPropagation()
  if (confirm('Are you sure you want to delete this project?')) {
    projectStore.deleteProject(projectId)
  }
}

const goBack = () => {
  router.push('/')
}
</script>

<template>
  <div class="max-w-4xl mx-auto">
    <div v-if="!organization" class="text-center py-12">
      <p class="text-lg text-red-600">Organization not found</p>
      <button @click="goBack" class="mt-4 px-4 py-2 bg-gray-600 text-white rounded-lg">
        Back to Home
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
        <h1 class="text-3xl font-bold flex-1">{{ organization.name }}</h1>
        <button
          @click="toggleCreateForm"
          class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Create Project
        </button>
      </div>

      <div v-if="showCreateForm" class="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4">New Project</h2>
        <div v-if="errorMessage" class="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">
          {{ errorMessage }}
        </div>
        <form @submit.prevent="createProject" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Project Name
            </label>
            <input
              ref="projectNameInput"
              v-model="newProjectName"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter project name"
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

      <div v-if="projects.length === 0" class="text-center py-12 text-gray-500">
        <p class="text-lg">No projects yet. Create one to get started!</p>
      </div>

      <div v-else class="grid gap-4">
        <div
          v-for="project in projects"
          :key="project.id"
          @click="goToProject(project.slug)"
          class="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition cursor-pointer"
        >
          <div class="flex justify-between items-start">
            <div>
              <h3 class="text-xl font-semibold mb-2">{{ project.name }}</h3>
              <p class="text-sm text-gray-500">
                Created: {{ new Date(project.created).toLocaleDateString() }}
              </p>
              <p class="text-sm text-gray-500 mt-1">
                SSH Keys: {{ project.sshKeys.length }}
              </p>
            </div>
            <button
              @click="deleteProject(project.id, $event)"
              class="px-3 py-1 text-sm bg-red-100 text-red-600 rounded hover:bg-red-200 transition"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
