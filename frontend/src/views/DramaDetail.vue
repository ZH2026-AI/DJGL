<template>
  <div class="drama-detail-container module-page">
    <div class="page-header">
      <el-button @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <div class="header-actions" v-if="authStore.isAdmin">
        <el-button type="primary" @click="openLinkDialog()">
          <el-icon><Plus /></el-icon>
          添加链接
        </el-button>
        <el-button @click="openEditDialog">
          <el-icon><Edit /></el-icon>
          编辑剧目
        </el-button>
      </div>
    </div>

    <el-card v-if="drama" class="drama-info-card">
      <template #header>
        <div class="card-header">
          <h2>{{ drama.name }}</h2>
          <span v-if="drama.status" :class="getStatusTagClass(drama.status)">{{ drama.status }}</span>
        </div>
      </template>
      <div class="drama-details">
        <div class="detail-item">
          <span class="label">描述：</span>
          <span class="value">{{ drama.description || '无' }}</span>
        </div>
        <div class="detail-item">
          <span class="label">字段模板：</span>
          <span class="value">{{ drama.template_name || '无' }}</span>
        </div>
        <div class="detail-item">
          <span class="label">创建人：</span>
          <span class="value">{{ drama.creator_name }}</span>
        </div>
        <div class="detail-item">
          <span class="label">创建时间：</span>
          <span class="value">{{ formatDate(drama.created_at) }}</span>
        </div>
      </div>
    </el-card>

    <el-card class="links-card">
      <template #header>
        <div class="card-header">
          <span class="title">链接列表</span>
          <span class="count">共 {{ links.length }} 条链接</span>
        </div>
      </template>

      <div v-loading="loading">
        <div
          v-for="link in links"
          :key="link.id"
          class="link-card"
          @mouseenter="hoveredLink = link.id"
          @mouseleave="hoveredLink = null"
        >
          <div class="link-header">
            <div class="link-title">
              <span>{{ link.title || '链接' + link.id }}</span>
            </div>
            <div class="link-actions" v-if="authStore.isAdmin">
              <el-button type="primary" link size="small" @click="openLinkDialog(link)">
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-button type="danger" link size="small" @click="handleDeleteLink(link)">
                <el-icon><Delete /></el-icon>
                删除
              </el-button>
            </div>
          </div>

          <div class="link-url" @click="copyToClipboard(link.url)">
            <el-icon><Link /></el-icon>
            <span class="url-text">{{ link.url }}</span>
            <el-tag :type="copiedId === link.id ? 'success' : 'primary'" size="small">
              {{ copiedId === link.id ? '已复制' : '点击复制' }}
            </el-tag>
          </div>

          <div v-if="link.field_values" class="link-fields">
            <el-descriptions :column="2" size="small">
              <el-descriptions-item
                v-for="(value, key) in link.field_values"
                :key="key"
                :label="getFieldLabel(key)"
              >
                <template v-if="isPasswordField(key)">
                  <span>{{ showPasswords[link.id]?.[key] ? value : '••••••••' }}</span>
                  <el-button size="small" link @click="togglePassword(link.id, key)">
                    <el-icon><View v-if="!showPasswords[link.id]?.[key]" /><Hide v-else /></el-icon>
                  </el-button>
                </template>
                <span v-else>{{ value }}</span>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="link-meta">
            <span>创建人: {{ link.creator_name }}</span>
            <span>创建时间: {{ formatDate(link.created_at) }}</span>
          </div>
        </div>

        <el-empty v-if="links.length === 0 && !loading" description="暂无链接" />
      </div>
    </el-card>

    <el-dialog
      v-model="linkDialogVisible"
      :title="isEditLink ? '编辑链接' : '添加链接'"
      width="700px"
      :close-on-click-modal="false"
    >
      <el-form ref="linkFormRef" :model="linkForm" :rules="linkFormRules" label-width="100px">
        <el-form-item label="链接标题" prop="title">
          <el-input v-model="linkForm.title" placeholder="请输入链接标题" />
        </el-form-item>
        <el-form-item label="链接地址" prop="url">
          <el-input v-model="linkForm.url" placeholder="请输入链接地址" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="linkForm.sort_order" :min="0" />
        </el-form-item>

        <template v-if="templateFields.length > 0">
          <el-divider>自定义字段</el-divider>
          <el-form-item
            v-for="field in templateFields"
            :key="field.name"
            :label="field.label"
          >
            <el-select v-if="field.type === 'select'" v-model="linkForm.field_values[field.name]" placeholder="请选择">
              <el-option v-for="opt in field.options" :key="opt" :label="opt" :value="opt" />
            </el-select>
            <el-input v-else-if="field.type === 'text'" v-model="linkForm.field_values[field.name]" :placeholder="`请输入${field.label}`" />
            <el-input v-else-if="field.type === 'textarea'" type="textarea" v-model="linkForm.field_values[field.name]" :placeholder="`请输入${field.label}`" />
            <el-date-picker v-else-if="field.type === 'date'" v-model="linkForm.field_values[field.name]" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" />
            <el-switch v-else-if="field.type === 'switch'" v-model="linkForm.field_values[field.name]" />
            <el-input v-else v-model="linkForm.field_values[field.name]" :placeholder="`请输入${field.label}`" />
          </el-form-item>
        </template>
      </el-form>

      <template #footer>
        <el-button @click="linkDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleLinkSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editDialogVisible" title="编辑剧目" width="600px" :close-on-click-modal="false">
      <el-form ref="editFormRef" :model="editForm" :rules="editFormRules" label-width="100px">
        <el-form-item label="剧目全称" prop="name">
          <el-input v-model="editForm.name" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editForm.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editForm.status" style="width: 100%">
            <el-option v-for="opt in statusOptions" :key="opt" :label="opt" :value="opt" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleEditSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useFieldConfig } from '../composables/useFieldConfig'

const { statusOptions, getStatusTagClass } = useFieldConfig()

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const loading = ref(false)
const drama = ref(null)
const links = ref([])
const templateFields = ref([])
const hoveredLink = ref(null)
const copiedId = ref(null)
const showPasswords = ref({})

const linkDialogVisible = ref(false)
const editDialogVisible = ref(false)
const isEditLink = ref(false)
const editingLinkId = ref(null)
const submitLoading = ref(false)
const linkFormRef = ref()
const editFormRef = ref()

const linkForm = reactive({
  title: '',
  url: '',
  sort_order: 0,
  field_values: {}
})

const linkFormRules = {
  url: [{ required: true, message: '请输入链接地址', trigger: 'blur' }]
}

const editForm = reactive({
  name: '',
  description: '',
  status: '待上线'
})

const editFormRules = {
  name: [{ required: true, message: '请输入剧名', trigger: 'blur' }]
}

async function fetchData() {
  loading.value = true
  try {
    const response = await api.get(`/dramas/${route.params.id}`)
    if (response.data.success) {
      drama.value = response.data.data
      links.value = response.data.data.links || []

      if (drama.value.template_fields) {
        try {
          templateFields.value = JSON.parse(drama.value.template_fields)
        } catch (e) {
          templateFields.value = []
        }
      }

      editForm.name = drama.value.name
      editForm.description = drama.value.description || ''
      editForm.status = drama.value.status
    }
  } catch (error) {
    console.error('获取剧目详情失败:', error)
    ElMessage.error('获取剧目详情失败')
    router.push('/dramas')
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push('/dramas')
}

function openLinkDialog(link = null) {
  if (link) {
    isEditLink.value = true
    editingLinkId.value = link.id
    linkForm.title = link.title || ''
    linkForm.url = link.url
    linkForm.sort_order = link.sort_order || 0
    linkForm.field_values = { ...link.field_values }
  } else {
    isEditLink.value = false
    editingLinkId.value = null
    linkForm.title = ''
    linkForm.url = ''
    linkForm.sort_order = 0
    linkForm.field_values = {}
  }
  linkDialogVisible.value = true
}

async function handleLinkSubmit() {
  if (!linkFormRef.value) return
  await linkFormRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const url = isEditLink.value
        ? `/dramas/${route.params.id}/links/${editingLinkId.value}`
        : `/dramas/${route.params.id}/links`
      const method = isEditLink.value ? 'put' : 'post'
      const response = await api[method](url, linkForm)
      if (response.data.success) {
        ElMessage.success(isEditLink.value ? '链接更新成功' : '链接添加成功')
        linkDialogVisible.value = false
        fetchData()
      }
    } catch (error) {
      ElMessage.error('操作失败')
    } finally {
      submitLoading.value = false
    }
  })
}

async function handleDeleteLink(link) {
  try {
    await ElMessageBox.confirm('确定要删除这个链接吗？', '提示', { type: 'warning' })
    const response = await api.delete(`/dramas/${route.params.id}/links/${link.id}`)
    if (response.data.success) {
      ElMessage.success('删除成功')
      fetchData()
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

function openEditDialog() {
  editDialogVisible.value = true
}

async function handleEditSubmit() {
  if (!editFormRef.value) return
  await editFormRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const response = await api.put(`/dramas/${route.params.id}`, editForm)
      if (response.data.success) {
        ElMessage.success('更新成功')
        editDialogVisible.value = false
        fetchData()
      }
    } catch (error) {
      ElMessage.error('更新失败')
    } finally {
      submitLoading.value = false
    }
  })
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    copiedId.value = links.value.find(l => l.url === text)?.id
    ElMessage.success('复制成功')
    setTimeout(() => { copiedId.value = null }, 2000)
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

function getFieldLabel(fieldName) {
  const field = templateFields.value.find(f => f.name === fieldName)
  return field?.label || fieldName
}

function isPasswordField(fieldName) {
  const field = templateFields.value.find(f => f.name === fieldName)
  return field?.type === 'password'
}

function togglePassword(linkId, fieldName) {
  if (!showPasswords.value[linkId]) showPasswords.value[linkId] = {}
  showPasswords.value[linkId][fieldName] = !showPasswords.value[linkId][fieldName]
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleString('zh-CN')
}

onMounted(() => {
  fetchData()
})

watch(() => route.params.id, (newId) => {
  if (newId) fetchData()
})
</script>

<style scoped>
.header-actions {
  display: flex;
  gap: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h2 {
  font-weight: 700;
  color: var(--text-primary);
}

.drama-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
}

.detail-item {
  display: flex;
  padding: 8px 0;
}

.detail-item .label {
  font-weight: 600;
  width: 100px;
  color: var(--text-secondary);
}

.detail-item .value {
  flex: 1;
  color: var(--text-primary);
}

.links-card {
  margin-top: 20px;
}

.title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.count {
  color: var(--text-secondary);
  font-size: 14px;
}

.link-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.link-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.link-actions {
  display: flex;
  gap: 8px;
}

.link-url {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--bg-subtle);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.link-url:hover {
  background: var(--color-primary-light);
}

.url-text {
  flex: 1;
  color: var(--color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.link-fields {
  margin-top: 16px;
}

.link-meta {
  margin-top: 12px;
  display: flex;
  gap: 20px;
  font-size: 12px;
  color: var(--text-tertiary);
}
</style>
