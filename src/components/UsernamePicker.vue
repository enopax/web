<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const username = ref('')
const error = ref('')
const usernameInput = ref<HTMLInputElement>()

const handleSubmit = () => {
  const trimmed = username.value.trim()

  if (!trimmed) {
    error.value = 'Please enter a username'
    return
  }

  if (trimmed.length < 2) {
    error.value = 'Username must be at least 2 characters'
    return
  }

  if (trimmed.length > 50) {
    error.value = 'Username must be less than 50 characters'
    return
  }

  // Only allow alphanumeric characters, underscores, and hyphens
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    error.value = 'Username can only contain letters, numbers, underscores, and hyphens'
    return
  }

  userStore.setUsername(trimmed)
  router.push('/')
}

onMounted(async () => {
  await nextTick()
  usernameInput.value?.focus()
})
</script>

<template>
  <div class="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50">
    <div class="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
      <div class="text-center mb-6">
        <h2 class="text-3xl font-bold text-gray-900 mb-2">Welcome to Platform Simple</h2>
        <p class="text-gray-600">Please choose a username to get started</p>
      </div>

      <form @submit.prevent="handleSubmit">
        <div class="mb-4">
          <label for="username" class="block text-sm font-medium text-gray-700 mb-2">
            Username
          </label>
          <input
            ref="usernameInput"
            id="username"
            v-model="username"
            type="text"
            placeholder="Enter your username"
            class="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
          <p v-if="error" class="mt-2 text-sm text-red-600">{{ error }}</p>
          <p class="mt-2 text-xs text-gray-500">
            Letters, numbers, underscores, and hyphens only
          </p>
        </div>

        <button
          type="submit"
          class="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition font-medium"
        >
          Continue
        </button>
      </form>
    </div>
  </div>
</template>
