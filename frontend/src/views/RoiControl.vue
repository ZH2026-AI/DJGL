<template>
  <!-- ROI调控台页面 -->
  <div class="roi-page module-page">
    <!-- 页面头部：标题 + 操作按钮 -->
    <div class="page-header">
      <h1 class="page-title">ROI调控台</h1>
      <div class="page-header-actions">
        <!-- 使用全局公式按钮 -->
        <el-button size="small" @click="useGlobal" :loading="resetting">
          使用全局公式
        </el-button>
        <!-- 重置默认按钮 -->
        <el-button size="small" @click="resetDefault">
          重置默认
        </el-button>
        <!-- 保存配置按钮 -->
        <el-button type="primary" size="small" @click="saveFormulas" :loading="saving">
          保存配置
        </el-button>
      </div>
    </div>

    <!-- 当前公式状态提示 -->
    <div class="formula-status-bar">
      <div class="status-info">
        <el-icon><InfoFilled /></el-icon>
        <span :class="statusClass">{{ formulaStatus }}</span>
      </div>
    </div>

    <!-- 管理员选项：仅admin/superadmin可见 -->
    <div class="admin-option" v-if="isAdmin">
      <span class="admin-label">保存为：</span>
      <el-radio-group v-model="saveAsGlobal" size="small">
        <el-radio :value="true">全局公式</el-radio>
        <el-radio :value="false">个人公式</el-radio>
      </el-radio-group>
    </div>

    <!-- 左右两列布局 -->
    <div class="roi-layout">
      <!-- 左侧：公式列表区 -->
      <div class="roi-left">
        <!-- 当前公式卡片 -->
        <div class="roi-card current-formula-card">
          <div class="roi-card-header">
            <h3>当前公式</h3>
          </div>
          <div class="formula-display">
            <div class="formula-row">
              <span class="formula-label">ROI：</span>
              <code class="formula-code">{{ currentRoiFormula || '未设置' }}</code>
            </div>
            <div class="formula-row">
              <span class="formula-label">利润：</span>
              <code class="formula-code">{{ currentProfitFormula || '未设置' }}</code>
            </div>
          </div>
        </div>

        <!-- 标准利润计算预设卡片 -->
        <div class="roi-card preset-card" @click="loadPreset('standard')">
          <div class="roi-card-header">
            <h3>标准利润计算</h3>
            <el-tag size="small" type="success">预设</el-tag>
          </div>
          <div class="formula-display">
            <div class="formula-row">
              <span class="formula-label">ROI：</span>
              <code class="formula-code">(iap+iaa)/cost</code>
            </div>
            <div class="formula-row">
              <span class="formula-label">利润：</span>
              <code class="formula-code">(iap+iaa)-cost*1.1</code>
            </div>
          </div>
        </div>

        <!-- 赠款利润计算预设卡片 -->
        <div class="roi-card preset-card" @click="loadPreset('grant')">
          <div class="roi-card-header">
            <h3>赠款利润计算</h3>
            <el-tag size="small" type="warning">预设</el-tag>
          </div>
          <div class="formula-display">
            <div class="formula-row">
              <span class="formula-label">ROI：</span>
              <code class="formula-code">(iap+iaa)/cost</code>
            </div>
            <div class="formula-row">
              <span class="formula-label">利润：</span>
              <code class="formula-code">(iap+iaa)-cost*1.1+grant</code>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：编辑器+验证区 -->
      <div class="roi-right">
        <!-- 公式编辑区 -->
        <div class="roi-card editor-card">
          <div class="roi-card-header">
            <h3>公式编辑</h3>
          </div>
          <div class="editor-body">
            <!-- ROI公式输入 -->
            <div class="formula-input-group">
              <label class="formula-input-label">ROI公式</label>
              <el-input
                v-model="roiFormula"
                placeholder="例如: (iap+iaa)/cost"
                clearable
              />
            </div>
            <!-- 利润公式输入 -->
            <div class="formula-input-group">
              <label class="formula-input-label">利润公式</label>
              <el-input
                v-model="profitFormula"
                placeholder="例如: (iap+iaa)-cost*1.1"
                clearable
              />
            </div>
            <!-- 可用变量说明 -->
            <div class="var-hint">
              <div class="var-hint-title">可用变量</div>
              <div class="var-hint-list">
                <span class="var-tag">cost = 消耗金额</span>
                <span class="var-tag">iap = IAP付费金额</span>
                <span class="var-tag">iaa = IAA广告变现</span>
                <span class="var-tag">grant = 赠款金额</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 公式验证区 -->
        <div class="roi-card test-card">
          <div class="roi-card-header">
            <h3>公式验证</h3>
          </div>
          <div class="test-body">
            <!-- 4个测试值输入 -->
            <div class="test-inputs">
              <div class="test-input-item">
                <label>消耗</label>
                <el-input-number v-model="testValues.cost" :precision="2" :min="0" style="width: 100%" />
              </div>
              <div class="test-input-item">
                <label>IAP</label>
                <el-input-number v-model="testValues.iap" :precision="2" :min="0" style="width: 100%" />
              </div>
              <div class="test-input-item">
                <label>IAA</label>
                <el-input-number v-model="testValues.iaa" :precision="2" :min="0" style="width: 100%" />
              </div>
              <div class="test-input-item">
                <label>赠款</label>
                <el-input-number v-model="testValues.grant" :precision="2" :min="0" style="width: 100%" />
              </div>
            </div>
            <!-- 测试按钮 -->
            <el-button type="primary" @click="testFormula" :loading="testing" style="margin-top: 12px">
              测试公式
            </el-button>
            <!-- 测试结果 -->
            <div class="test-result" v-if="testRoiResult !== null || testProfitResult !== null">
              <div class="result-item">
                <span class="result-label">ROI：</span>
                <span class="result-value" :class="testRoiClass">{{ testRoiDisplay }}</span>
              </div>
              <div class="result-item">
                <span class="result-label">利润：</span>
                <span class="result-value" :class="testProfitClass">{{ testProfitDisplay }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import api from '../api'
import { ElMessage } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import { formatRoi, formatProfit, getRoiClass, getProfitClass } from '../utils/format'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const isAdmin = computed(() => authStore.isAdmin)

const saving = ref(false)
const resetting = ref(false)
const testing = ref(false)

const roiFormula = ref('')
const profitFormula = ref('')
const currentRoiFormula = ref('')
const currentProfitFormula = ref('')
const formulaMode = ref('default')
const saveAsGlobal = ref(false)

const testRoiResult = ref(null)
const testProfitResult = ref(null)

const testValues = reactive({
  cost: 1000,
  iap: 500,
  iaa: 300,
  grant: 0
})

const presets = {
  standard: {
    roi: '(iap+iaa)/cost',
    profit: '(iap+iaa)-cost*1.1',
    mode: 'standard'
  },
  grant: {
    roi: '(iap+iaa)/cost',
    profit: '(iap+iaa)-cost*1.1+grant',
    mode: 'grant'
  }
}

const formulaStatus = computed(() => {
  if (formulaMode.value === 'personal') return '当前使用个人公式'
  if (formulaMode.value === 'global') return '当前使用全局公式'
  return '当前使用默认公式'
})

const statusClass = computed(() => {
  if (formulaMode.value === 'personal') return 'status-personal'
  if (formulaMode.value === 'global') return 'status-global'
  return 'status-default'
})

const testRoiDisplay = computed(() => {
  if (testRoiResult.value === null) return ''
  return formatRoi(testRoiResult.value)
})

const testProfitDisplay = computed(() => {
  if (testProfitResult.value === null) return ''
  return formatProfit(testProfitResult.value)
})

const testRoiClass = computed(() => {
  if (testRoiResult.value === null) return ''
  return getRoiClass(testRoiResult.value)
})

const testProfitClass = computed(() => {
  if (testProfitResult.value === null) return ''
  return getProfitClass(testProfitResult.value)
})

function loadPreset(type) {
  const preset = presets[type]
  if (preset) {
    roiFormula.value = preset.roi
    profitFormula.value = preset.profit
    ElMessage.success('已加载预设公式')
  }
}

async function fetchFormulas() {
  try {
    const res = await api.get('/roi/formulas')
    if (res.data.success) {
      const data = res.data.data || {}
      const user = data.user_formulas || {}
      const global = data.global_formulas || {}

      if (user.roi_formula) {
        roiFormula.value = user.roi_formula
        profitFormula.value = user.profit_formula || ''
        currentRoiFormula.value = user.roi_formula
        currentProfitFormula.value = user.profit_formula || ''
        formulaMode.value = 'personal'
      } else if (global.roi_formula) {
        roiFormula.value = global.roi_formula
        profitFormula.value = global.profit_formula || ''
        currentRoiFormula.value = global.roi_formula
        currentProfitFormula.value = global.profit_formula || ''
        formulaMode.value = 'global'
      } else {
        formulaMode.value = 'default'
      }
    }
  } catch (e) {
    ElMessage.error('获取公式失败')
  }
}

async function saveFormulas() {
  if (!roiFormula.value.trim() || !profitFormula.value.trim()) {
    ElMessage.warning('请填写完整的ROI公式和利润公式')
    return
  }
  saving.value = true
  try {
    const res = await api.post('/roi/formulas', {
      roi_formula: roiFormula.value,
      profit_formula: profitFormula.value,
      is_global: saveAsGlobal.value,
      profit_mode: profitFormula.value.includes('grant') ? 'grant' : 'standard'
    })
    if (res.data.success) {
      ElMessage.success('保存成功')
      fetchFormulas()
    } else {
      ElMessage.error(res.data.message || '保存失败')
    }
  } catch (e) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

async function useGlobal() {
  resetting.value = true
  try {
    const res = await api.post('/roi/reset-to-global')
    if (res.data.success) {
      ElMessage.success('已切换到全局公式')
      fetchFormulas()
    } else {
      ElMessage.error(res.data.message || '操作失败')
    }
  } catch (e) {
    ElMessage.error('操作失败')
  } finally {
    resetting.value = false
  }
}

function resetDefault() {
  roiFormula.value = presets.standard.roi
  profitFormula.value = presets.standard.profit
  ElMessage.success('已重置为默认公式，请点击保存配置生效')
}

async function testFormula() {
  if (!roiFormula.value.trim() || !profitFormula.value.trim()) {
    ElMessage.warning('请先填写公式')
    return
  }
  testing.value = true
  testRoiResult.value = null
  testProfitResult.value = null
  try {
    const values = {
      cost: testValues.cost,
      iap: testValues.iap,
      iaa: testValues.iaa,
      grant: testValues.grant
    }
    const [roiRes, profitRes] = await Promise.all([
      api.post('/roi/test-formula', {
        formula: roiFormula.value,
        values
      }),
      api.post('/roi/test-formula', {
        formula: profitFormula.value,
        values
      })
    ])
    if (roiRes.data.success) {
      testRoiResult.value = roiRes.data.data?.result ?? null
    }
    if (profitRes.data.success) {
      testProfitResult.value = profitRes.data.data?.result ?? null
    }
  } catch (e) {
    ElMessage.error('测试失败')
  } finally {
    testing.value = false
  }
}

onMounted(() => fetchFormulas())
</script>

<style scoped>
.formula-status-bar {
  background: var(--bg-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-2xl);
  padding: 12px 20px;
  margin-bottom: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.status-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
}

.status-personal { color: var(--color-accent); }
.status-global { color: var(--color-primary); }
.status-default { color: var(--text-tertiary); }

.admin-option {
  background: var(--bg-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-2xl);
  padding: 12px 20px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
}

.roi-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.roi-left {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.roi-right {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.roi-card {
  background: var(--bg-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-2xl);
  padding: 20px;
  transition: all 0.3s;
}

.roi-card:hover {
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.1);
}

.roi-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.roi-card-header h3 {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.formula-display {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.formula-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.formula-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  min-width: 40px;
}

.formula-code {
  font-family: var(--font-mono);
  font-size: 13px;
  background: var(--bg-subtle);
  padding: 4px 10px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-light);
  color: var(--text-primary);
  word-break: break-all;
}

.preset-card {
  cursor: pointer;
  transition: all 0.3s;
}

.preset-card:hover {
  border-color: var(--color-primary);
  background: var(--color-primary-light);
  transform: translateY(-2px);
  box-shadow: 0 12px 24px -6px rgba(0, 122, 255, 0.2);
}

.preset-card:active {
  transform: translateY(0) scale(0.98);
}

.current-formula-card {
  border-left: 3px solid var(--color-primary);
}

.editor-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.formula-input-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.formula-input-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.var-hint {
  background: var(--bg-subtle);
  border-radius: var(--radius-lg);
  padding: 12px 16px;
}

.var-hint-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-tertiary);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.var-hint-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.var-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  background: var(--color-primary-light);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: 500;
  font-family: var(--font-mono);
}

.test-body {
  display: flex;
  flex-direction: column;
}

.test-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.test-input-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.test-input-item label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-tertiary);
}

.test-result {
  margin-top: 16px;
  background: var(--bg-subtle);
  border-radius: var(--radius-lg);
  padding: 16px;
  display: flex;
  gap: 32px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.result-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
}

.result-value {
  font-size: 18px;
  font-weight: 700;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 768px) {
  .roi-layout {
    grid-template-columns: 1fr;
  }
  .test-inputs {
    grid-template-columns: 1fr;
  }
}
</style>
