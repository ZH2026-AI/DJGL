const TAG_BASE = 'data-tag'

const typeClassMap = {
  'AI真人': `${TAG_BASE} ${TAG_BASE}--type ${TAG_BASE}--type-ai`,
  '真人剧': `${TAG_BASE} ${TAG_BASE}--type ${TAG_BASE}--type-live`,
  '3D动态漫': `${TAG_BASE} ${TAG_BASE}--type ${TAG_BASE}--type-3d`,
  '2D动态漫': `${TAG_BASE} ${TAG_BASE}--type ${TAG_BASE}--type-2d`
}

const categoryClassMap = {
  '首发': `${TAG_BASE} ${TAG_BASE}--category ${TAG_BASE}--category-new`,
  '次新': `${TAG_BASE} ${TAG_BASE}--category ${TAG_BASE}--category-mid`,
  '老剧': `${TAG_BASE} ${TAG_BASE}--category ${TAG_BASE}--category-old`
}

const statusClassMap = {
  '已上线': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-online`,
  '待上线': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-pending`,
  '过审中': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-review`,
  '审核不通过': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-rejected`,
  '下架': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-offline`
}

const editingClassMap = {
  '已完成': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-online`,
  '剪辑中': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-review`,
  '未开始': `${TAG_BASE} ${TAG_BASE}--status ${TAG_BASE}--status-pending`
}

export const typeOptions = ['AI真人', '真人剧', '3D动态漫', '2D动态漫']
export const categoryOptions = ['首发', '次新', '老剧']
export const statusOptions = ['待上线', '过审中', '审核不通过', '已上线', '下架']
export const editingOptions = ['未开始', '剪辑中', '已完成']
export const quantityOptions = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 50, 100]

export function getTypeTagClass(v) {
  return typeClassMap[v] || `${TAG_BASE} ${TAG_BASE}--type`
}

export function getCategoryTagClass(v) {
  return categoryClassMap[v] || `${TAG_BASE} ${TAG_BASE}--category`
}

export function getStatusTagClass(v) {
  return statusClassMap[v] || `${TAG_BASE} ${TAG_BASE}--status`
}

export function getEditingTagClass(v) {
  return editingClassMap[v] || `${TAG_BASE} ${TAG_BASE}--status`
}

export function getTypeTagStyle() { return {} }
export function getCategoryTagStyle() { return {} }
export function getStatusTagStyle() { return {} }
export function getEditingTagStyle() { return {} }

export function isNumericSelect(field) {
  if (field.type !== 'select' || !field.options || !field.options.length) return false
  return field.options.every(o => /^\d+(\.\d+)?$/.test(String(o)))
}

export function useFieldConfig() {
  return {
    typeOptions,
    categoryOptions,
    statusOptions,
    editingOptions,
    quantityOptions,
    getTypeTagClass,
    getCategoryTagClass,
    getStatusTagClass,
    getEditingTagClass,
    getTypeTagStyle,
    getCategoryTagStyle,
    getStatusTagStyle,
    getEditingTagStyle,
    isNumericSelect
  }
}