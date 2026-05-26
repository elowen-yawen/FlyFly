<template>
  <div class="app-shell" :class="{ 'app-shell-auth': isAuthPage }">
    <header v-if="isDashboardPage" class="top-nav">
      <nav class="nav-menu" aria-label="主导航">
        <router-link to="/dashboard" class="nav-item" :class="{ active: route.path === '/dashboard' }">仪表盘</router-link>
        <router-link to="/plans" class="nav-item" :class="{ active: route.path === '/plans' }">套餐</router-link>
      </nav>

      <div class="nav-actions">
        <span v-if="currentUser" class="user-name">{{ currentUser }}</span>
        <button class="btn-secondary" type="button" @click="handleLogout">退出</button>
      </div>
    </header>

    <main class="main-content" :class="{ 'main-content-auth': isAuthPage }">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { clearSession, readSession } from './services/session'

const route = useRoute()
const router = useRouter()
const currentUser = ref('')

const isAuthPage = computed(() => ['/login', '/register'].includes(route.path))
const isDashboardPage = computed(() => ['/dashboard', '/plans'].includes(route.path))

const syncCurrentUser = () => {
  const session = readSession()
  currentUser.value = session?.user?.username || ''
}

const handleLogout = () => {
  clearSession()
  currentUser.value = ''
  router.push('/login')
}

watch(
  () => route.fullPath,
  syncCurrentUser,
  { immediate: true }
)
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
  background: #f5f7fb;
}

.app-shell-auth {
  background: linear-gradient(180deg, #f7fbff 0%, #eef3f9 100%);
}

.top-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 60px;
  padding: 0 clamp(20px, 5vw, 56px);
  background: #fff;
  border-bottom: 1px solid #e5e7eb;
}

.nav-menu {
  display: flex;
  gap: 8px;
}

.nav-item {
  display: inline-flex;
  align-items: center;
  height: 40px;
  padding: 0 24px;
  color: #64748b;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  border-bottom: 3px solid transparent;
}

.nav-item.active {
  color: #2563eb;
  border-bottom-color: #2563eb;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-name {
  max-width: 180px;
  overflow: hidden;
  color: #64748b;
  font-size: 14px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.main-content {
  min-height: calc(100vh - 60px);
  padding: 24px clamp(20px, 5vw, 56px) 48px;
}

.main-content-auth {
  min-height: 100vh;
  padding: 0;
}

@media (max-width: 720px) {
  .top-nav {
    padding: 0 16px;
  }

  .nav-item {
    padding: 0 16px;
  }

  .user-name {
    display: none;
  }

  .main-content {
    padding: 20px 16px 36px;
  }
}
</style>
