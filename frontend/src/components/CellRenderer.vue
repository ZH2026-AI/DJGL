<template>
  <div class="cell-renderer">
    <template v-if="fieldKey === 'online_date' || fieldKey === 'date'">
      <span class="cell-highlight-date">{{ value || '—' }}</span>
    </template>

    <template v-else-if="fieldKey === 'name' || fieldKey === 'drama_name'">
      <span class="cell-highlight-name clickable-copy" @click.stop="handleCopy(value)">{{ value || '—' }}</span>
    </template>

    <template v-else-if="fieldKey === 'drama_id'">
      <span class="cell-data-id clickable-copy" @click.stop="handleCopy(value)">{{ value || '—' }}</span>
    </template>

    <template v-else-if="fieldKey === 'type'">
      <span v-if="value" :class="getTypeTagClass(value)">{{ value }}</span>
      <span v-else class="cell-text-muted">—</span>
    </template>

    <template v-else-if="fieldKey === 'category'">
      <span v-if="value" :class="getCategoryTagClass(value)">{{ value }}</span>
      <span v-else class="cell-text-muted">—</span>
    </template>

    <template v-else-if="fieldKey === 'status'">
      <span v-if="value" :class="getStatusTagClass(value)">{{ value }}</span>
      <span v-else class="cell-text-muted">—</span>
    </template>

    <template v-else-if="fieldKey === 'online_time'">
      <span class="cell-time">{{ formatTime(value) }}</span>
    </template>

    <template v-else-if="fieldKey === 'url'">
      <div class="link-cell-box">
        <span class="link-url-text" :title="value || ''">{{ value || '—' }}</span>
        <el-button class="link-copy-btn" size="small" link @click.stop="handleCopyUrl(value)">复制</el-button>
      </div>
    </template>

    <template v-else-if="fieldKey === 'link_name'">
      <span class="cell-link-name">{{ value || '—' }}</span>
    </template>

    <template v-else-if="fieldKey === 'quantity'">
      <el-select v-if="editable" v-model="localValue" size="small" style="width: 70px" @change="handleChange">
        <el-option v-for="n in quantityOptions" :key="n" :label="n" :value="n" />
      </el-select>
      <span v-else>{{ value ?? '—' }}</span>
    </template>

    <template v-else>
      <slot>
        <span>{{ value || '—' }}</span>
      </slot>
    </template>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useFieldConfig } from '../composables/useFieldConfig'
import { useClipboard } from '../composables/useClipboard'
import { useTableUtils } from '../composables/useTableUtils'

const props = defineProps({
  fieldKey: { type: String, required: true },
  value: { type: [String, Number], default: '' },
  row: { type: Object, default: () => ({}) },
  editable: { type: Boolean, default: false }
})

const emit = defineEmits(['change'])

const { getTypeTagClass, getCategoryTagClass, getStatusTagClass, quantityOptions } = useFieldConfig()
const { copyText, copyUrl } = useClipboard()
const { formatTime } = useTableUtils()

const localValue = ref(props.value)

watch(() => props.value, (val) => {
  localValue.value = val
})

function handleCopy(text) {
  copyText(text)
}

function handleCopyUrl(url) {
  copyUrl(url)
}

function handleChange(val) {
  emit('change', val)
}
</script>

<style scoped>
.cell-renderer {
  display: inline-block;
  width: 100%;
}
</style>
