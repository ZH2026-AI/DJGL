export function formatNumber(val) {
  const num = Number(val)
  if (val === null || val === undefined || isNaN(num)) return '—'
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatRoi(val) {
  if (val === null || val === undefined) return '公式错误'
  const num = Number(val)
  if (isNaN(num)) return '公式错误'
  return (num * 100).toFixed(1) + '%'
}

export function formatProfit(val) {
  if (val === null || val === undefined) return '公式错误'
  const num = Number(val)
  if (isNaN(num)) return '公式错误'
  return (num >= 0 ? '+' : '') + formatNumber(num)
}

export function getRoiClass(val) {
  if (val === null || val === undefined || isNaN(Number(val))) return 'roi-error'
  const num = Number(val)
  if (num >= 1.1) return 'roi-good'
  if (num >= 1.0) return 'roi-mid'
  return 'roi-bad'
}

export function getProfitClass(val) {
  if (val === null || val === undefined || isNaN(Number(val))) return 'profit-error'
  return Number(val) >= 0 ? 'profit-good' : 'profit-bad'
}

export function getTrendIcon(val) {
  if (val === null || val === undefined || isNaN(Number(val))) return ''
  const num = Number(val)
  if (num >= 1.2) return '↑'
  if (num >= 1.0) return '→'
  return '↓'
}

export function getTrendColor(val) {
  if (val === null || val === undefined || isNaN(Number(val))) return ''
  const num = Number(val)
  if (num >= 1.0) return 'var(--color-primary)'
  return 'var(--color-danger)'
}
