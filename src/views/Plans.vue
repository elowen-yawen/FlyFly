<template>
  <div class="plans-page">
    <div class="page-header">
      <h1>套餐选择</h1>
      <p>选择适合您的流量监测套餐</p>
    </div>

    <div class="tab-nav">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'monthly' }"
        @click="activeTab = 'monthly'"
      >
        按月订阅
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'traffic' }"
        @click="activeTab = 'traffic'"
      >
        按流量购买
      </button>
    </div>

    <div class="plans-grid" v-if="activeTab === 'monthly'">
      <div 
        v-for="plan in monthlyPlans" 
        :key="plan.id" 
        class="plan-card" 
        :class="{ popular: plan.popular, selected: selectedPlan === plan.id }"
        @click="selectPlan(plan.id)"
      >
        <div v-if="plan.popular" class="popular-badge">推荐</div>
        
        <div class="plan-header">
          <h3>{{ plan.name }}</h3>
          <div class="plan-price">
            <span class="price-symbol">¥</span>
            <span class="price-value">{{ plan.price }}</span>
            <span class="price-period" v-if="plan.period">/{{ plan.period }}</span>
          </div>
          <p class="plan-traffic">{{ plan.traffic }}</p>
          <div v-if="plan.multiplier > 1" class="multiplier-tag">{{ plan.multiplier }}x倍率</div>
        </div>

        <ul class="plan-features">
          <li v-for="(feature, index) in plan.features" :key="index">
            <span class="check-icon">✓</span>
            {{ feature }}
          </li>
        </ul>

        <button v-if="selectedPlan === plan.id" class="pay-button" @click.stop="handlePay(plan)">
          支付
        </button>
      </div>
    </div>

    <div class="plans-grid" v-if="activeTab === 'traffic'">
      <div 
        v-for="plan in trafficPlans" 
        :key="plan.id" 
        class="plan-card" 
        :class="{ popular: plan.popular, selected: selectedPlan === plan.id }"
        @click="selectPlan(plan.id)"
      >
        <div v-if="plan.popular" class="popular-badge">推荐</div>
        
        <div class="plan-header">
          <h3>{{ plan.name }}</h3>
          <div class="plan-price">
            <span class="price-symbol">¥</span>
            <span class="price-value">{{ plan.price }}</span>
          </div>
          <p class="plan-traffic">{{ plan.traffic }}</p>
          <div v-if="plan.multiplier > 1" class="multiplier-tag">{{ plan.multiplier }}x倍率</div>
        </div>

        <ul class="plan-features">
          <li v-for="(feature, index) in plan.features" :key="index">
            <span class="check-icon">✓</span>
            {{ feature }}
          </li>
        </ul>

        <button v-if="selectedPlan === plan.id" class="pay-button" @click.stop="handlePay(plan)">
          支付
        </button>
      </div>
    </div>
  </div>

  <div v-if="showPayDialog" class="pay-dialog-overlay" @click.self="closePayDialog">
    <div class="pay-dialog">
      <div class="pay-dialog-header">
        <h3>确认支付</h3>
        <button class="close-btn" @click="closePayDialog">×</button>
      </div>

      <div class="pay-dialog-body">
        <div v-if="payStep === 1">
          <div class="order-summary">
            <h4>订单详情</h4>
            <div class="order-item">
              <span class="label">套餐名称</span>
              <span class="value">{{ currentPlan?.name }}</span>
            </div>
            <div class="order-item">
              <span class="label">套餐流量</span>
              <span class="value">{{ currentPlan?.traffic }}</span>
            </div>
            <div class="order-item total">
              <span class="label">应付金额</span>
              <span class="value">¥{{ currentPlan?.price }}/{{ currentPlan?.period }}</span>
            </div>
          </div>

          <div class="payment-method">
            <h4>支付方式</h4>
            <div class="method-options">
              <label class="method-option">
                <input type="radio" name="payment" value="wechat" checked />
                <span class="method-icon">💬</span>
                <span>微信支付</span>
              </label>
              <label class="method-option">
                <input type="radio" name="payment" value="alipay" />
                <span class="method-icon">🔷</span>
                <span>支付宝</span>
              </label>
            </div>
          </div>

          <button class="confirm-btn" @click="confirmPay">确认支付</button>
        </div>

        <div v-else-if="payStep === 2">
          <div class="pay-scan">
            <div class="scan-qrcode">
              <div class="qrcode-placeholder">
                <span class="qrcode-icon">📱</span>
              </div>
              <p>请使用 {{ paymentMethod }} 扫码支付</p>
            </div>
            <div class="pay-amount">¥{{ currentPlan?.price }}</div>
            <button class="cancel-btn" @click="payStep = 1">取消支付</button>
          </div>
        </div>

        <div v-else-if="payStep === 3">
          <div class="pay-success">
            <div class="success-icon">✓</div>
            <h4>支付成功</h4>
            <p>您的套餐已成功购买</p>
            <button class="close-btn-large" @click="closePayDialog">完成</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const monthlyPlans = ref([
  {
    id: 'monthly-basic',
    name: '基础版',
    price: 29,
    period: '月',
    traffic: '100GB/月',
    multiplier: 1,
    popular: false,
    features: [
      '100GB 月度流量',
      '基础流量监测',
      '单设备登录',
      '7x12 小时客服',
      '数据报表'
    ]
  },
  {
    id: 'monthly-standard',
    name: '标准版',
    price: 59,
    period: '月',
    traffic: '300GB/月',
    multiplier: 1.5,
    popular: true,
    features: [
      '300GB 月度流量',
      '高级流量监测',
      '7x24 小时客服',
      '详细数据报表',
      '优先技术支持'
    ]
  },
  {
    id: 'monthly-premium',
    name: '高级版',
    price: 99,
    period: '月',
    traffic: '500GB/月',
    multiplier: 2,
    popular: false,
    features: [
      '500GB 月度流量',
      '专业流量分析',
      '专属客户经理',
      'API 接口调用',
      '自定义报表',
      '优先带宽保障'
    ]
  }
])

const trafficPlans = ref([
  {
    id: 'traffic-small',
    name: '小流量包',
    price: 9,
    traffic: '10GB',
    multiplier: 1,
    popular: false,
    features: [
      '10GB 流量',
      '立即生效',
      '有效期30天',
      '基础监测'
    ]
  },
  {
    id: 'traffic-medium',
    name: '中流量包',
    price: 39,
    traffic: '50GB',
    multiplier: 1.5,
    popular: true,
    features: [
      '50GB 流量',
      '立即生效',
      '有效期90天',
      '详细数据统计',
      '流量预警通知'
    ]
  },
  {
    id: 'traffic-large',
    name: '大流量包',
    price: 69,
    traffic: '100GB',
    multiplier: 2,
    popular: false,
    features: [
      '100GB 流量',
      '立即生效',
      '有效期180天',
      '专业流量分析',
      '优先技术支持',
      '专属客服'
    ]
  }
])

const selectedPlan = ref(null)
const activeTab = ref('monthly')
const showPayDialog = ref(false)
const paymentMethod = ref('微信支付')
const currentPlan = ref(null)
const payStep = ref(1)
const paySuccess = ref(false)

const selectPlan = (planId) => {
  selectedPlan.value = planId
}

const handlePay = (plan) => {
  currentPlan.value = plan
  payStep.value = 1
  paySuccess.value = false
  showPayDialog.value = true
}

const confirmPay = () => {
  payStep.value = 2
}

const completePay = () => {
  payStep.value = 3
  paySuccess.value = true
}

const closePayDialog = () => {
  showPayDialog.value = false
  currentPlan.value = null
}

const checkAuth = () => {
  const storedUser = localStorage.getItem('user')
  if (!storedUser) {
    router.push('/login')
    return
  }
}

checkAuth()
</script>

<style scoped>
.plans-page {
  width: min(100%, 1240px);
  margin: 0 auto;
}

.page-header {
  text-align: center;
  margin-bottom: 40px;
}

.page-header h1 {
  margin: 0 0 8px;
  font-size: 32px;
  font-weight: 700;
  color: #333;
}

.page-header p {
  margin: 0;
  color: #666;
  font-size: 16px;
}

.tab-nav {
  display: flex;
  justify-content: center;
  gap: 0;
  margin-bottom: 32px;
  border-bottom: 2px solid #e8e8e8;
}

.tab-btn {
  padding: 12px 32px;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  color: #666;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.tab-btn:hover {
  color: #1890ff;
}

.tab-btn.active {
  color: #1890ff;
  border-bottom-color: #1890ff;
}

.plans-grid {
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
}

.plan-card {
  position: relative;
  width: 320px;
  padding: 20px;
  background: #fff;
  border: 2px solid #e8e8e8;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  height: 420px;
  box-sizing: border-box;
}

.plan-card:hover {
  border-color: #1890ff;
}

.plan-card.popular {
  border-color: #ff4d4f;
  box-shadow: 0 0 0 2px rgba(255, 77, 79, 0.1);
}

.plan-card.selected {
  border-color: #1890ff;
  background: #f0f7ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.1);
}

.popular-badge {
  position: absolute;
  top: -1px;
  right: 24px;
  padding: 4px 12px;
  background: #ff4d4f;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  border-radius: 0 0 4px 4px;
}

.plan-header {
  text-align: center;
  margin-bottom: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f0f0f0;
}

.plan-header h3 {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.plan-price {
  margin-bottom: 6px;
}

.price-symbol {
  font-size: 18px;
  color: #666;
  font-weight: 400;
}

.price-value {
  font-size: 32px;
  font-weight: 700;
  color: #333;
}

.price-period {
  font-size: 13px;
  color: #999;
}

.plan-traffic {
  margin: 0;
  color: #1890ff;
  font-size: 13px;
  font-weight: 500;
}

.multiplier-tag {
  display: inline-block;
  margin-top: 6px;
  padding: 2px 8px;
  background: #fff7e6;
  color: #fa8c16;
  font-size: 11px;
  font-weight: 600;
  border-radius: 3px;
}

.plan-features {
  list-style: none;
  padding: 0;
  margin: 0;
}

.plan-features li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  color: #666;
  font-size: 13px;
}

.check-icon {
  color: #52c41a;
  font-weight: 700;
}

.pay-button {
  position: absolute;
  bottom: 20px;
  left: 20px;
  right: 20px;
  padding: 12px;
  background: linear-gradient(135deg, #1890ff 0%, #40a9ff 100%);
  border: none;
  border-radius: 6px;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pay-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
}

.pay-icon {
  font-size: 18px;
}

.pay-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.pay-dialog {
  width: 90%;
  max-width: 400px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  overflow: hidden;
}

.pay-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.pay-dialog-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.close-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
}

.pay-dialog-body {
  padding: 20px;
}

.order-summary {
  margin-bottom: 20px;
}

.order-summary h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.order-item {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px dashed #f0f0f0;
}

.order-item:last-child {
  border-bottom: none;
}

.order-item .label {
  color: #666;
  font-size: 14px;
}

.order-item .value {
  color: #333;
  font-weight: 600;
}

.order-item.total .value {
  color: #1890ff;
  font-size: 18px;
}

.payment-method {
  margin-bottom: 20px;
}

.payment-method h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.method-options {
  display: flex;
  gap: 12px;
}

.method-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: #f9f9f9;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.method-option:hover {
  background: #f0f0f0;
}

.method-option input[type="radio"] {
  display: none;
}

.method-option:has(input[type="radio"]:checked) {
  background: #e6f7ff;
  border-color: #1890ff;
}

.method-icon {
  font-size: 20px;
}

.confirm-btn {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #1890ff 0%, #40a9ff 100%);
  border: none;
  border-radius: 8px;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.confirm-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
}

.pay-scan {
  text-align: center;
}

.scan-qrcode {
  margin-bottom: 20px;
}

.qrcode-placeholder {
  width: 180px;
  height: 180px;
  margin: 0 auto 12px;
  background: #fafafa;
  border: 2px dashed #d9d9d9;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qrcode-icon {
  font-size: 60px;
}

.scan-qrcode p {
  margin: 0;
  color: #666;
}

.pay-amount {
  font-size: 32px;
  font-weight: 700;
  color: #1890ff;
  margin-bottom: 20px;
}

.cancel-btn {
  padding: 12px 30px;
  background: #f5f5f5;
  border: none;
  border-radius: 6px;
  color: #666;
  font-size: 14px;
  cursor: pointer;
}

.cancel-btn:hover {
  background: #e8e8e8;
}

.pay-success {
  text-align: center;
}

.success-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 16px;
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  color: #fff;
}

.pay-success h4 {
  margin: 0 0 8px;
  font-size: 20px;
  font-weight: 600;
  color: #333;
}

.pay-success p {
  margin: 0 0 20px;
  color: #666;
}

.close-btn-large {
  padding: 12px 40px;
  background: #1890ff;
  border: none;
  border-radius: 6px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}

.close-btn-large:hover {
  background: #40a9ff;
}

@media (max-width: 768px) {
  .page-header h1 {
    font-size: 24px;
  }

  .plans-grid {
    grid-template-columns: 1fr;
  }
}
</style>
