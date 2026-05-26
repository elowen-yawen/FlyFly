import { createRouter, createWebHistory } from 'vue-router'
import Login from '@/views/Login.vue'
import Register from '@/views/Register.vue'
import Dashboard from '@/views/Dashboard.vue'
import Payment from '@/views/Payment.vue'
import Plans from '@/views/Plans.vue'
import { readSession } from '@/services/session'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: Login },
  { path: '/register', component: Register },
  { path: '/dashboard', component: Dashboard },
  { path: '/payment', component: Payment },
  { path: '/plans', component: Plans }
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
