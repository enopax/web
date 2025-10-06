<script setup lang="ts">
import { ref, computed } from 'vue'
import { useProjectStore } from '@/stores/project'

const props = defineProps<{
  projectId: string
}>()

const projectStore = useProjectStore()
const project = computed(() => projectStore.getProjectById(props.projectId))

const newSshKey = ref('')
const showAddForm = ref(false)

const addSshKey = () => {
  if (newSshKey.value.trim()) {
    projectStore.addSshKey(props.projectId, newSshKey.value.trim())
    newSshKey.value = ''
    showAddForm.value = false
  }
}

const removeSshKey = (key: string) => {
  if (confirm('Are you sure you want to remove this SSH key?')) {
    projectStore.removeSshKey(props.projectId, key)
  }
}

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text)
}
</script>

<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-xl font-semibold">SSH Keys</h2>
      <button
        @click="showAddForm = !showAddForm"
        class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
      >
        Add SSH Key
      </button>
    </div>

    <div v-if="showAddForm" class="bg-white rounded-lg shadow-md p-6 mb-6">
      <h3 class="text-lg font-semibold mb-4">Add New SSH Key</h3>
      <form @submit.prevent="addSshKey" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            SSH Public Key
          </label>
          <textarea
            v-model="newSshKey"
            required
            rows="4"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            placeholder="ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABAQC..."
          ></textarea>
          <p class="text-xs text-gray-500 mt-1">
            Paste your SSH public key (usually found in ~/.ssh/id_rsa.pub)
          </p>
        </div>
        <div class="flex gap-2">
          <button
            type="submit"
            class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Add Key
          </button>
          <button
            type="button"
            @click="showAddForm = false"
            class="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>

    <div v-if="!project || project.sshKeys.length === 0" class="text-center py-12 text-gray-500">
      <p class="text-lg">No SSH keys configured yet.</p>
      <p class="text-sm mt-2">Add SSH keys to enable secure access to provisioned resources.</p>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="(key, index) in project.sshKeys"
        :key="index"
        class="bg-white rounded-lg shadow-md p-4"
      >
        <div class="flex items-start gap-4">
          <div class="flex-1 overflow-hidden">
            <p class="text-sm font-medium text-gray-700 mb-2">Key {{ index + 1 }}</p>
            <code class="text-xs text-gray-600 break-all">{{ key }}</code>
          </div>
          <div class="flex gap-2">
            <button
              @click="copyToClipboard(key)"
              class="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition"
              title="Copy to clipboard"
            >
              Copy
            </button>
            <button
              @click="removeSshKey(key)"
              class="px-3 py-1 text-sm bg-red-100 text-red-600 rounded hover:bg-red-200 transition"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
