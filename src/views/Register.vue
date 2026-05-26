<template>
  <div class="auth-page">
    <section class="auth-card" aria-label="注册表单">
      <div class="card-heading">
        <h2>注册</h2>
        <p>填写基本信息创建账号。</p>
      </div>

      <form class="auth-form" @submit.prevent="handleRegister">
        <label class="form-group">
          <span>用户名</span>
          <input v-model="username" type="text" class="form-input" autocomplete="username" placeholder="请输入用户名" />
        </label>

        <label class="form-group">
          <span>邮箱</span>
          <input v-model="email" type="email" class="form-input" autocomplete="email" placeholder="请输入邮箱" />
        </label>

        <label class="form-group">
          <span>密码</span>
          <input v-model="password" type="password" class="form-input" autocomplete="new-password" placeholder="请输入密码" />
        </label>

        <button type="submit" class="btn-primary auth-submit">注册</button>
      </form>

      <p class="auth-switch">
        已有账号？
        <router-link to="/login">立即登录</router-link>
      </p>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { register } from '../services/authService'

const router = useRouter()
const username = ref('')
const email = ref('')
const password = ref('')

const handleRegister = async () => {
  try {
    const result = await register(username.value, password.value, email.value)
    localStorage.setItem('user', JSON.stringify(result.user))
    localStorage.setItem('token', result.token)
    ElMessage.success('注册成功')
    router.push('/dashboard')
  } catch (error) {
    ElMessage.error(error.message || '注册失败，请稍后重试')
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

.auth-switch {
  margin: 18px 0 0;
  color: #64748b;
  text-align: center;
}

.auth-switch a {
  color: #2563eb;
  font-weight: 700;
  text-decoration: none;
}

.auth-switch a:hover {
  text-decoration: underline;
}
</style>
