<template>
  <div class="auth-page">
    <section class="auth-card" aria-label="登录表单">
      <div class="card-heading">
        <h2>登录</h2>
        <p>输入账号密码后进入流量仪表盘。</p>
      </div>

      <form class="auth-form" @submit.prevent="handleLogin">
        <label class="form-group">
          <span>用户名</span>
          <input v-model="username" type="text" class="form-input" autocomplete="username" placeholder="请输入用户名" />
        </label>

        <label class="form-group">
          <span>密码</span>
          <input v-model="password" type="password" class="form-input" autocomplete="current-password" placeholder="请输入密码" />
        </label>

        <button type="submit" class="btn-primary auth-submit" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login } from '../services/authService'
import { saveSession } from '../services/session'

const router = useRouter()
const username = ref('')
const password = ref('')
const loading = ref(false)

const handleLogin = async () => {
  if (!username.value || !password.value) {
    ElMessage.error('请输入用户名和密码')
    return
  }

  loading.value = true
  try {
    const result = await login(username.value, password.value)
    saveSession(result.user, result.token)
    ElMessage.success('登录成功')
    router.push('/dashboard')
  } catch (error) {
    ElMessage.error(error.message || '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: linear-gradient(180deg, #f7fbff 0%, #eef3f9 100%);
}

.auth-card {
  width: 100%;
  max-width: 420px;
  padding: 40px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
}

.card-heading {
  margin-bottom: 24px;
  text-align: center;
}

.card-heading h2 {
  margin: 0 0 8px;
  font-size: 24px;
}

.card-heading p {
  margin: 0;
  color: #64748b;
}

.auth-form {
  display: grid;
  gap: 16px;
}

.form-group {
  display: grid;
  gap: 8px;
  color: #0f172a;
  font-weight: 600;
}

.auth-submit {
  width: 100%;
  margin-top: 8px;
}

.auth-submit:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}
</style>
