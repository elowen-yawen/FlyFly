<template>
  <div class="payment-container">
    <header class="payment-header">
      <h1>付款中心</h1>
      <div class="header-actions">
        <span class="user-info">欢迎, {{ user?.username }}</span>
        <button class="btn-logout" @click="handleLogout">退出登录</button>
      </div>
    </header>
    
    <nav class="payment-nav">
      <router-link to="/dashboard" class="nav-link">数据监测</router-link>
      <router-link to="/payment" class="nav-link active">付款中心</router-link>
    </nav>

    <main class="payment-main">
      <div class="plans-section">
        <h2>选择套餐</h2>
        <div class="plans-grid">
          <div 
            v-for="plan in plans" 
            :key="plan.id" 
            class="plan-card"
            :class="{ selected: selectedPlan?.id === plan.id }"
            @click="selectPlan(plan)"
          >
            <div class="plan-header">
              <h3>{{ plan.name }}</h3>
              <div class="plan-price">
                <span class="price-symbol">¥</span>
                <span class="price-value">{{ plan.price }}</span>
                <span class="price-period">/月</span>
              </div>
            </div>
            <ul class="plan-features">
              <li v-for="(feature, index) in plan.features" :key="index">✓ {{ feature }}</li>
            </ul>
            <button class="btn-select" :class="{ active: selectedPlan?.id === plan.id }">
              {{ selectedPlan?.id === plan.id ? '已选择' : '选择套餐' }}
            </button>
          </div>
        </div>
      </div>

      <div class="payment-section">
        <h2>支付信息</h2>
        <div class="payment-form">
          <div class="form-row">
            <div class="form-group">
              <label>持卡人姓名</label>
              <input type="text" v-model="cardName" placeholder="请输入持卡人姓名" />
            </div>
            <div class="form-group">
              <label>银行卡号</label>
              <input type="text" v-model="cardNumber" placeholder="请输入银行卡号" maxlength="19" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>有效期</label>
              <input type="text" v-model="expiryDate" placeholder="MM/YY" maxlength="5" />
            </div>
            <div class="form-group">
              <label>CVV码</label>
              <input type="text" v-model="cvv" placeholder="***" maxlength="4" />
            </div>
          </div>
          <div class="form-group">
            <label>联系电话</label>
            <input type="text" v-model="phone" placeholder="请输入联系电话" maxlength="11" />
          </div>
        </div>
      </div>

      <div class="summary-section">
        <h2>订单摘要</h2>
        <div class="summary-content">
          <div class="summary-row">
            <span class="summary-label">选择套餐</span>
            <span class="summary-value">{{ selectedPlan?.name || '未选择' }}</span>
          </div>
          <div class="summary-row">
            <span class="summary-label">套餐价格</span>
            <span class="summary-value">¥{{ selectedPlan?.price || 0 }}/月</span>
          </div>
          <div class="summary-row total">
            <span class="summary-label">应付金额</span>
            <span class="summary-value">¥{{ selectedPlan?.price || 0 }}</span>
          </div>
        </div>
        <button 
          class="btn-pay" 
          :disabled="!selectedPlan"
          @click="handlePayment"
        >
          立即支付
        </button>
        <div v-if="paymentMessage" :class="paymentMessageClass" class="payment-message">
          {{ paymentMessage }}
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'

const router = useRouter()
const plans = ref([])
const user = ref(null)
const selectedPlan = ref(null)
const cardName = ref('')
const cardNumber = ref('')
const expiryDate = ref('')
const cvv = ref('')
const phone = ref('')
const paymentMessage = ref('')
const paymentMessageClass = ref('')

const selectPlan = (plan) => {
  selectedPlan.value = plan
  paymentMessage.value = ''
}

const handleLogout = () => {
  localStorage.removeItem('user')
  router.push('/login')
}

const handlePayment = () => {
  if (!selectedPlan.value) return
  
  paymentMessage.value = '正在处理支付...'
  paymentMessageClass.value = 'processing'
  
  setTimeout(() => {
    paymentMessage.value = '支付成功！感谢您的购买。'
    paymentMessageClass.value = 'success'
    cardName.value = ''
    cardNumber.value = ''
    expiryDate.value = ''
    cvv.value = ''
    phone.value = ''
  }, 1500)
}

const fetchPlans = async () => {
  try {
    const response = await axios.get('/api/plans')
    if (response.data.success) {
      plans.value = response.data.data
    }
  } catch (error) {
    console.error('获取套餐失败:', error)
  }
}

onMounted(() => {
  const storedUser = localStorage.getItem('user')
  if (storedUser) {
    user.value = JSON.parse(storedUser)
  } else {
    router.push('/login')
  }
  fetchPlans()
})
</script>

<style scoped>
.payment-container {
  min-height: 100vh;
  background: #f5f0ff;
}

.payment-header {
  background: white;
  padding: 20px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 10px rgba(147, 51, 234, 0.08);
}

.payment-header h1 {
  color: #7c3aed;
  font-size: 24px;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.user-info {
  color: #6b7280;
}

.btn-logout {
  padding: 8px 20px;
  background: #fee2e2;
  color: #dc2626;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.3s;
}

.btn-logout:hover {
  background: #fecaca;
}

.payment-nav {
  background: white;
  padding: 15px 30px;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  gap: 30px;
}

.nav-link {
  text-decoration: none;
  color: #6b7280;
  font-weight: 500;
  padding: 8px 16px;
  border-radius: 6px;
  transition: all 0.3s;
}

.nav-link:hover,
.nav-link.active {
  color: #8b5cf6;
  background: #f3e8ff;
}

.payment-main {
  padding: 30px;
  max-width: 1200px;
  margin: 0 auto;
}

.plans-section,
.payment-section,
.summary-section {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(147, 51, 234, 0.08);
  margin-bottom: 30px;
}

.plans-section h2,
.payment-section h2,
.summary-section h2 {
  color: #374151;
  font-size: 18px;
  margin: 0 0 20px 0;
}

.plans-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.plan-card {
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  padding: 24px;
  cursor: pointer;
  transition: all 0.3s;
}

.plan-card:hover {
  border-color: #a78bfa;
  box-shadow: 0 4px 15px rgba(139, 92, 246, 0.15);
}

.plan-card.selected {
  border-color: #8b5cf6;
  background: #faf5ff;
}

.plan-header {
  text-align: center;
  margin-bottom: 20px;
}

.plan-header h3 {
  color: #374151;
  font-size: 20px;
  margin: 0 0 12px 0;
}

.plan-price {
  display: flex;
  align-items: baseline;
  justify-content: center;
}

.price-symbol {
  font-size: 20px;
  color: #7c3aed;
}

.price-value {
  font-size: 48px;
  font-weight: 700;
  color: #7c3aed;
}

.price-period {
  color: #9ca3af;
  margin-left: 4px;
}

.plan-features {
  list-style: none;
  padding: 0;
  margin: 0 0 20px 0;
}

.plan-features li {
  padding: 8px 0;
  color: #4b5563;
  border-bottom: 1px solid #f3f4f6;
}

.plan-features li:last-child {
  border-bottom: none;
}

.btn-select {
  width: 100%;
  padding: 12px;
  background: #f3e8ff;
  color: #7c3aed;
  border: 1px solid #a78bfa;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-select:hover {
  background: #e9d5ff;
}

.btn-select.active {
  background: #8b5cf6;
  color: white;
  border-color: #8b5cf6;
}

.payment-form {
  max-width: 600px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #6b7280;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #a78bfa;
}

.summary-content {
  margin-bottom: 20px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #f3f4f6;
}

.summary-row:last-child {
  border-bottom: none;
}

.summary-row.total {
  padding-top: 20px;
}

.summary-row.total .summary-value {
  font-size: 24px;
  font-weight: 700;
  color: #7c3aed;
}

.summary-label {
  color: #6b7280;
}

.summary-value {
  color: #374151;
  font-weight: 500;
}

.btn-pay {
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.btn-pay:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
}

.btn-pay:disabled {
  background: #d1d5db;
  cursor: not-allowed;
}

.payment-message {
  text-align: center;
  padding: 16px;
  border-radius: 8px;
  margin-top: 20px;
}

.processing {
  background-color: #fef3c7;
  color: #d97706;
}

.success {
  background-color: #dcfce7;
  color: #16a34a;
}
</style>
