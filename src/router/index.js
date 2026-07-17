import { createRouter, createWebHistory } from 'vue-router'
import { readSession } from '@/services/session'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: () => import('@/views/Login.vue') },
  { path: '/register', component: () => import('@/views/Register.vue') },
  { path: '/dashboard', component: () => import('@/views/Dashboard.vue') },
  { path: '/payment', component: () => import('@/views/Payment.vue') },
  { path: '/plans', component: () => import('@/views/Plans.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const isAuthRoute = ['/login', '/register'].includes(to.path)
  const isAuthed = Boolean(readSession())

  if (!isAuthed && !isAuthRoute) {
    return '/login'
  }

  if (isAuthed && isAuthRoute) {
    return '/dashboard'
  }

  return true
})

export default router
