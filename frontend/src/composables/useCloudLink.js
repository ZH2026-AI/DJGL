const CLOUD_PATTERNS = [
  { name: '百度网盘', pattern: /pan\.baidu\.com\/s\/[\w-]+/i },
  { name: '夸克网盘', pattern: /pan\.quark\.cn\/s\/[\w-]+/i },
  { name: '阿里云盘', pattern: /aliyundrive\.com\/s\/[\w-]+/i },
  { name: '115网盘', pattern: /115\.com\/s\/[\w-]+/i },
  { name: '迅雷云盘', pattern: /pan\.xunlei\.com\/s\/[\w-]+/i },
  { name: '天翼云盘', pattern: /cloud\.189\.cn\/t\/[\w-]+/i },
  { name: '蓝奏云', pattern: /lanzou[a-z]\.com\/[\w-]+/i },
  { name: 'UC网盘', pattern: /drive\.uc\.cn\/s\/[\w-]+/i },
  { name: '123云盘', pattern: /123pan\.com\/s\/[\w-]+/i },
  { name: '移动云盘', pattern: /caiyun\.139\.com\/[\w-]+/i }
]

const URL_REGEX_SOURCE = /https?:\/\/[^\s"'<>，。；;]+/gi;

export function useCloudLink() {
  function extractUrls(text) {
    if (!text) return []
    const urls = []
    let match
    // 每次创建新正则实例，避免 lastIndex 状态污染
    const regex = new RegExp(URL_REGEX_SOURCE.source, URL_REGEX_SOURCE.flags)
    while ((match = regex.exec(text)) !== null) {
      let url = match[0].replace(/[。，；;]$/, '')
      urls.push({ url, index: match.index })
    }
    return urls
  }

  function hasCloudLink(text) {
    if (!text) return false
    // 创建新正则实例执行检测，避免 g 标志的 lastIndex 状态污染导致 Vue 重渲染时结果反复切换
    const regex = new RegExp(URL_REGEX_SOURCE.source, 'i')
    return regex.test(text)
  }

  function linkifyText(text) {
    if (!text) return ''
    const urls = extractUrls(text)
    if (!urls.length) return escapeHtml(text)

    let result = ''
    let lastIndex = 0
    urls.forEach(({ url, index }) => {
      result += escapeHtml(text.slice(lastIndex, index))
      result += `<a class="cloud-link" href="${escapeAttr(url)}" target="_blank" rel="noopener" @click.stop>${escapeHtml(url)}</a>`
      lastIndex = index + url.length
    })
    result += escapeHtml(text.slice(lastIndex))
    return result
  }

  function openUrl(url) {
    if (!url) return
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  return { extractUrls, hasCloudLink, linkifyText, openUrl }
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function escapeAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}