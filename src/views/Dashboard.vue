<template>
  <div class="dashboard">
    <section class="chart-card panel">
      <div class="panel-header">
        <div>
          <p class="panel-kicker">趋势分析</p>
          <h2>流量消耗趋势</h2>
        </div>
      </div>

      <div class="charts-container">
        <div class="chart-section">
          <h3 class="chart-title">每月流量</h3>
          <div class="chart-content">
            <div class="y-axis">
              <span v-for="label in monthlyYAxisLabels" :key="label" class="y-label">{{ label }}</span>
            </div>
            <div class="chart-area">
              <div v-for="(item, index) in monthlyTraffic" :key="index" class="bar-item">
                <span class="bar-value">{{ item.usage }}</span>
                <div class="bar-slot">
                  <div class="bar" :style="{ height: getMonthlyBarHeight(item.usage) + '%' }"></div>
                </div>
                <span class="bar-label">{{ item.month }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="chart-divider"></div>

        <div class="chart-section">
          <h3 class="chart-title">每日流量</h3>
          <div class="chart-content">
            <div class="y-axis">
              <span v-for="label in dailyYAxisLabels" :key="label" class="y-label">{{ label }}</span>
            </div>
            <div class="chart-area">
              <div v-for="(item, index) in dailyTraffic" :key="index" class="bar-item">
                <span class="bar-value">{{ item.usage }}</span>
                <div class="bar-slot">
                  <div class="bar" :style="{ height: getDailyBarHeight(item.usage) + '%' }"></div>
                </div>
                <span class="bar-label">{{ item.date }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="top-section">
      <section class="traffic-card">
        <div class="traffic-header">
          <div class="traffic-title">
            <h3>流量使用</h3>
            <span class="usage-percent">{{ trafficPercentage }}%</span>
          </div>
          <div class="traffic-progress">
            <div class="progress-track" aria-label="流量使用进度">
              <div class="progress-fill" :class="progressClass" :style="{ width: trafficPercentage + '%' }"></div>
            </div>
          </div>
          <div class="traffic-summary">
            <span class="summary-item">
              <span class="summary-label">已用</span>
              <span class="summary-value primary">{{ formatTraffic(subscription.usedTraffic) }}</span>
            </span>
            <span class="summary-divider">/</span>
            <span class="summary-item">
              <span class="summary-label">总计</span>
              <span class="summary-value">{{ formatTraffic(subscription.totalTraffic) }}</span>
            </span>
          </div>
        </div>
      </section>

      <section class="mini-stats" aria-label="流量统计">
        <div class="mini-card">
          <span class="mini-label">今日使用</span>
          <span class="mini-value">{{ totalDailyUsage }} MB</span>
        </div>
        <div class="mini-card">
          <span class="mini-label">日均使用</span>
          <span class="mini-value">{{ avgDailyUsage }} MB</span>
        </div>
        <div class="mini-card">
          <span class="mini-label">峰值使用</span>
          <span class="mini-value">{{ maxDailyUsage }} MB</span>
        </div>
      </section>
    </div>

    <div class="dashboard-grid">
      <section class="subscription-card panel">
        <div class="panel-header compact">
          <div>
            <p class="panel-kicker">订阅配置</p>
            <h2>订阅链接</h2>
          </div>
          <div class="button-group">
            <button class="btn-secondary copy-button" type="button" @click="copyLink" :class="{ copied }">
              {{ copied ? '已复制' : '复制链接' }}
            </button>
            <button class="btn-primary import-button" type="button" @click="showImportDialog = true">
              导入配置
            </button>
          </div>
        </div>

        <input type="text" :value="subscription.subscriptionLink" readonly class="form-input link-input" />
        <p v-if="copyMessage" class="copy-message">{{ copyMessage }}</p>
      </section>
    </div>

    <div v-if="showImportDialog" class="dialog-overlay" @click.self="showImportDialog = false">
      <div class="dialog-content">
        <div class="dialog-header">
          <h3>导入配置</h3>
          <button class="dialog-close" @click="showImportDialog = false">×</button>
        </div>
        <div class="dialog-body">
          <p>请粘贴您的配置文件内容：</p>
          <textarea 
            v-model="importContent" 
            class="import-textarea" 
            placeholder="请粘贴配置内容..."
          ></textarea>
        </div>
        <div class="dialog-footer">
          <button class="btn-secondary" @click="showImportDialog = false">取消</button>
          <button class="btn-primary" @click="handleImport">导入</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import api from '../services/api'

const router = useRouter()
const subscription = ref({ usedTraffic: 0, totalTraffic: 10000, subscriptionLink: '' })
const dailyTraffic = ref([])
const monthlyTraffic = ref([])
const copied = ref(false)
const copyMessage = ref('')
const showImportDialog = ref(false)
const importContent = ref('')

const handleImport = () => {
  if (!importContent.value.trim()) {
    alert('请输入配置内容')
    return
  }
  alert('配置导入成功')
  showImportDialog.value = false
  importContent.value = ''
}

const remainingTraffic = computed(() => {
  return Math.max(subscription.value.totalTraffic - subscription.value.usedTraffic, 0)
})

const trafficPercentage = computed(() => {
  if (!subscription.value.totalTraffic) return '0.0'
  const percentage = (subscription.value.usedTraffic / subscription.value.totalTraffic) * 100
  return Math.min(percentage, 100).toFixed(1)
})

const progressClass = computed(() => {
  const percentage = parseFloat(trafficPercentage.value)
  if (percentage >= 90) return 'danger'
  if (percentage >= 70) return 'warning'
  return 'normal'
})

const maxDailyUsageVal = computed(() => {
  if (dailyTraffic.value.length === 0) return 1000
  return Math.max(...dailyTraffic.value.map(item => item.usage), 1)
})

const maxMonthlyUsageVal = computed(() => {
  if (monthlyTraffic.value.length === 0) return 10000
  return Math.max(...monthlyTraffic.value.map(item => item.usage), 1)
})

const dailyYAxisLabels = computed(() => {
  const max = maxDailyUsageVal.value
  return [max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0]
})

const monthlyYAxisLabels = computed(() => {
  const max = maxMonthlyUsageVal.value
  return [max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0]
})

const totalDailyUsage = computed(() => {
  return dailyTraffic.value.reduce((sum, item) => sum + item.usage, 0)
})

const avgDailyUsage = computed(() => {
  if (dailyTraffic.value.length === 0) return 0
  return Math.round(totalDailyUsage.value / dailyTraffic.value.length)
})

const maxDailyUsage = computed(() => {
  if (dailyTraffic.value.length === 0) return 0
  return Math.max(...dailyTraffic.value.map(item => item.usage))
})

const formatTraffic = (value) => {
  if (value >= 1000) {
    return (value / 1000).toFixed(1) + ' GB'
  }
  return value + ' MB'
}

const getDailyBarHeight = (usage) => {
  return Math.max((usage / maxDailyUsageVal.value) * 100, 3)
}

const getMonthlyBarHeight = (usage) => {
  return Math.max((usage / maxMonthlyUsageVal.value) * 100, 3)
}

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(subscription.value.subscriptionLink)
    copied.value = true
    copyMessage.value = '链接已复制到剪贴板'
  } catch (err) {
    copyMessage.value = '复制失败，请手动复制'
  }

  setTimeout(() => {
    copied.value = false
    copyMessage.value = ''
  }, 2000)
}

const fetchData = async () => {
  try {
    const trafficData = await api.getTrafficData()

    subscription.value = trafficData.subscription
    dailyTraffic.value = trafficData.dailyTraffic
    monthlyTraffic.value = trafficData.monthlyTraffic
  } catch (error) {
    console.error('获取数据失败:', error)
  }
}

onMounted(() => {
  const storedUser = localStorage.getItem('user')
  if (!storedUser) {
    router.push('/login')
    return
  }
  fetchData()
})
</script>

<style scoped>
.dashboard {
  width: min(100%, 1240px);
  margin: 0 auto;
}

.top-section {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(180px, 0.5fr);
  gap: 20px;
  margin-top: 24px;
  align-items: stretch;
}

.chart-card {
  min-height: 320px;
}

.traffic-card {
  display: flex;
  flex-direction: column;
  padding: 20px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
}

.traffic-header {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}

.traffic-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.traffic-title h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.usage-percent {
  font-size: 20px;
  font-weight: 700;
  color: #1890ff;
}

.traffic-progress {
  flex: 1;
  display: flex;
  align-items: center;
}

.traffic-summary {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 13px;
}

.summary-item {
  display: flex;
  gap: 6px;
  align-items: center;
}

.summary-label {
  color: #999;
}

.summary-value {
  font-weight: 600;
  color: #333;
}

.summary-value.primary {
  color: #1890ff;
}

.summary-divider {
  color: #ccc;
}

.page-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 24px;
}

.eyebrow,
.panel-kicker {
  margin: 0 0 8px;
  color: var(--color-primary);
  font-size: 12px;
  font-weight: 800;
}

.page-hero h1 {
  margin: 0 0 8px;
  font-size: clamp(30px, 5vw, 44px);
  line-height: 1.12;
}

.subtitle {
  margin: 0;
  color: var(--color-muted);
  font-size: 16px;
}

.hero-status {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 8px;
  min-height: 38px;
  padding: 0 14px;
  color: #166534;
  background: #dcfce7;
  border: 1px solid #bbf7d0;
  border-radius: 999px;
  font-weight: 700;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-success);
}

.panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  box-shadow: var(--shadow-soft);
}

.traffic-card,
.subscription-card,
.chart-card {
  padding: clamp(20px, 3vw, 28px);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 18px;
}

.panel-header.compact {
  margin-bottom: 14px;
}

.panel-header h2 {
  margin: 0;
  font-size: 20px;
  line-height: 1.25;
}

.panel-kicker {
  margin: 0 0 4px;
  color: var(--color-primary);
  font-size: 12px;
  font-weight: 800;
}

.button-group {
  display: flex;
  gap: 8px;
}

.btn-secondary {
  padding: 8px 16px;
  background: #f5f5f5;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  color: #666;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-secondary:hover {
  background: #e8e8e8;
}

.btn-primary {
  padding: 8px 16px;
  background: #1890ff;
  border: none;
  border-radius: 4px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-primary:hover {
  background: #40a9ff;
}

.dialog-overlay {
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

.dialog-content {
  width: 90%;
  max-width: 500px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.dialog-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.dialog-close {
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

.dialog-close:hover {
  color: #666;
}

.dialog-body {
  padding: 20px;
}

.dialog-body p {
  margin: 0 0 12px;
  color: #666;
  font-size: 14px;
}

.import-textarea {
  width: 100%;
  height: 150px;
  padding: 12px;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  font-family: monospace;
  font-size: 14px;
  resize: vertical;
  box-sizing: border-box;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #f0f0f0;
}

.progress-track {
  width: 100%;
  height: 10px;
  background: #f0f0f0;
  border-radius: 5px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 5px;
  transition: width 0.45s ease;
}

.progress-fill.normal {
  background: #1890ff;
}

.progress-fill.warning {
  background: #f59e0b;
}

.progress-fill.danger {
  background: #f56c6c;
}

.dashboard-grid {
  margin: 20px 0;
}

.copy-button.copied {
  color: var(--color-primary);
  border-color: #bfdbfe;
  background: var(--color-primary-soft);
}

.link-input {
  font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  background: var(--color-surface-muted);
}

.copy-message {
  margin: 12px 0 0;
  color: var(--color-success);
  font-weight: 700;
}

.mini-stats {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.mini-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex: 1;
  padding: 16px 20px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
}

.mini-card + .mini-card {
  border-top: none;
}

.mini-card:first-child {
  border-radius: 6px 6px 0 0;
}

.mini-card:last-child {
  border-radius: 0 0 6px 6px;
}

.mini-label {
  color: #666;
  font-size: 13px;
}

.mini-value {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.charts-container {
  display: grid;
  grid-template-columns: 1fr 1px 1fr;
  gap: 20px;
}

.chart-section {
  display: flex;
  flex-direction: column;
}

.chart-title {
  margin: 0 0 16px;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
}

.chart-divider {
  background: var(--color-border);
}

.chart-content {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  height: 240px;
}

.y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 6px 12px 34px 0;
}

.y-label {
  color: var(--color-subtle);
  font-size: 12px;
  font-weight: 700;
  text-align: right;
}

.chart-area {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(40px, 1fr);
  gap: 8px;
  align-items: end;
  overflow-x: auto;
  padding: 6px 6px 0;
  border-left: 1px solid var(--color-border);
  background:
    linear-gradient(to bottom, rgba(226, 232, 240, 0.75) 1px, transparent 1px) 0 0 / 100% 25%;
}

.bar-item {
  display: grid;
  grid-template-rows: 20px 1fr 22px;
  min-width: 40px;
  align-items: end;
  justify-items: center;
  gap: 8px;
}

.bar-value {
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
}

.bar-slot {
  display: flex;
  width: 100%;
  height: 160px;
  align-items: flex-end;
  justify-content: center;
}

.bar {
  width: min(32px, 64%);
  min-height: 6px;
  background: linear-gradient(180deg, #38bdf8 0%, #2563eb 100%);
  border-radius: 4px 4px 2px 2px;
  box-shadow: 0 8px 16px rgba(37, 99, 235, 0.15);
  transition: height 0.45s ease;
}

.bar-label {
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
}

@media (max-width: 900px) {
  .top-section {
    grid-template-columns: 1fr;
  }

  .mini-stats {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .mini-card {
    flex: 1;
    min-width: 140px;
  }

  .page-hero,
  .panel-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .charts-container {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1px auto;
  }
}

@media (max-width: 640px) {
  .traffic-stats {
    grid-template-columns: 1fr;
  }

  .mini-stats {
    flex-direction: column;
  }

  .chart-content {
    grid-template-columns: 44px minmax(0, 1fr);
    height: 220px;
  }
}
</style>
