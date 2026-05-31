<template>
  <div class="module-page">
    <div class="page-header">
      <h1 class="page-title">数据导入导出</h1>
    </div>

    <el-row :gutter="24">
      <!-- 导出卡片 -->
      <el-col :xs="24" :sm="12">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon><Download /></el-icon>
              <span>导出数据</span>
            </div>
          </template>
          <p class="card-desc">导出所有剧目、链接和字段模板数据，支持 JSON 格式备份。</p>
          <div style="display: flex; gap: 12px; margin-bottom: 16px;">
            <el-button type="success" @click="handleExport">
              <el-icon><Download /></el-icon>
              下载 JSON 文件
            </el-button>
            <el-button @click="handlePreview" :loading="previewLoading">
              <el-icon><View /></el-icon>
              预览数据
            </el-button>
          </div>
          <el-input
            v-if="previewData"
            type="textarea"
            :model-value="previewData"
            :rows="10"
            readonly
            style="font-family: monospace; font-size: 12px;"
          />
        </el-card>
      </el-col>

      <!-- 导入卡片 -->
      <el-col :xs="24" :sm="12">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon><Upload /></el-icon>
              <span>导入数据</span>
            </div>
          </template>
          <p class="card-desc">从 JSON 文件导入数据，支持新增或覆盖两种模式。</p>
          <el-upload
            ref="uploadRef"
            :auto-upload="false"
            :limit="1"
            accept=".json"
            :on-change="handleFileChange"
            :on-remove="handleFileRemove"
            drag
          >
            <el-icon class="upload-icon"><UploadFilled /></el-icon>
            <div class="upload-text">拖拽文件到此处，或 <em>点击上传</em></div>
            <template #tip>
              <div class="upload-tip">仅支持 .json 格式文件</div>
            </template>
          </el-upload>

          <template v-if="uploadFile">
            <el-form style="margin-top: 20px;">
              <el-form-item label="导入模式">
                <el-radio-group v-model="importMode">
                  <el-radio value="create">新增模式（保留现有数据）</el-radio>
                  <el-radio value="replace">覆盖模式（清空现有数据）</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-form>
            <el-button type="primary" :loading="importing" @click="handleImport">
              <el-icon><Upload /></el-icon>
              确认导入
            </el-button>
          </template>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Upload, UploadFilled, View } from '@element-plus/icons-vue'

const uploadRef = ref()
const uploadFile = ref(null)
const importMode = ref('create')
const importing = ref(false)
const previewLoading = ref(false)
const previewData = ref('')

function handleFileChange(file) {
  uploadFile.value = file.raw
  previewData.value = ''
}

function handleFileRemove() {
  uploadFile.value = null
}

// 导出下载
async function handleExport() {
  try {
    ElMessage.info('正在导出数据...')
    const response = await api.get('/import-export/export', { responseType: 'blob' })
    const blob = new Blob([response.data], { type: 'application/json' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `drama_export_${Date.now()}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch {
    ElMessage.error('导出失败')
  }
}

// 预览数据
async function handlePreview() {
  previewLoading.value = true
  try {
    const response = await api.get('/import-export/json')
    if (response.data.success) {
      previewData.value = JSON.stringify(response.data.data, null, 2)
    } else {
      previewData.value = JSON.stringify(response.data, null, 2)
    }
  } catch {
    ElMessage.error('获取预览数据失败')
  } finally {
    previewLoading.value = false
  }
}

// 导入数据
async function handleImport() {
  if (!uploadFile.value) {
    ElMessage.warning('请先选择文件')
    return
  }

  try {
    await ElMessageBox.confirm(
      importMode.value === 'replace'
        ? '覆盖模式将清空现有数据，确定继续吗？'
        : '确定要导入数据吗？',
      '确认导入',
      { type: 'warning' }
    )
  } catch {
    return
  }

  importing.value = true
  try {
    const text = await uploadFile.value.text()
    const data = JSON.parse(text)

    const response = await api.post('/import-export/import', {
      data,
      mode: importMode.value
    })

    if (response.data.success) {
      const result = response.data.data || {}
      ElMessage.success(
        `导入成功！剧目: ${result.imported_dramas || 0}, 链接: ${result.imported_links || 0}, 模板: ${result.imported_templates || 0}`
      )
      uploadRef.value?.clearFiles()
      uploadFile.value = null
      previewData.value = ''
    }
  } catch (error) {
    if (error instanceof SyntaxError) {
      ElMessage.error('文件格式错误，请确认是有效的 JSON 文件')
    } else {
      ElMessage.error('导入失败，请检查文件格式')
    }
  } finally {
    importing.value = false
  }
}
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.card-desc {
  color: var(--text-secondary);
  font-size: 14px;
  margin-bottom: 16px;
}

.upload-icon {
  font-size: 48px;
  color: var(--text-tertiary);
  margin-bottom: 8px;
}

.upload-text {
  color: var(--text-secondary);
  font-size: 14px;
}

.upload-text em {
  color: var(--color-primary);
  font-style: normal;
  font-weight: 600;
}

.upload-tip {
  color: var(--text-tertiary);
  font-size: 12px;
  margin-top: 8px;
}
</style>
