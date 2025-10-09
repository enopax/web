<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import UsernamePicker from '@/components/UsernamePicker.vue'

const router = useRouter()
const userStore = useUserStore()

const goHome = () => {
  router.push('/')
}

const logout = () => {
  userStore.clearUsername()
  router.push('/')
}
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Username Picker Modal -->
    <UsernamePicker v-if="!userStore.isLoggedIn" />

    <!-- Header -->
    <header class="bg-white shadow-sm border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between">
          <button @click="goHome" class="flex items-center gap-2 hover:opacity-80 transition">
            <h1 class="text-2xl font-bold text-blue-600">Platform Simple</h1>
          </button>
          <nav class="flex gap-4 items-center">
            <span class="text-sm text-gray-500">Resource API Integration</span>
            <div v-if="userStore.isLoggedIn" class="flex items-center gap-3 border-l border-gray-300 pl-4">
              <span class="text-sm font-medium text-gray-700">{{ userStore.username }}</span>
              <button
                @click="logout"
                class="text-xs px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition"
              >
                Logout
              </button>
            </div>
          </nav>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <RouterView />
    </main>

    <!-- Footer -->
    <footer class="bg-white border-t border-gray-200 mt-12">
      <div class="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <p class="text-center text-sm text-gray-500">
          Built with Vue 3 + TypeScript + Tailwind CSS + Pinia
        </p>
      </div>
    </footer>
  </div>
</template>
