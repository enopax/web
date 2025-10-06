import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import OrganizationView from '@/views/OrganizationView.vue'
import ProjectView from '@/views/ProjectView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/org/:orgId',
      name: 'organization',
      component: OrganizationView,
      props: true
    },
    {
      path: '/org/:orgId/project/:projectId',
      name: 'project',
      component: ProjectView,
      props: true
    }
  ]
})

export default router
