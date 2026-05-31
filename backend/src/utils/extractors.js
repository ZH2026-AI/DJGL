function extractPlayletId(drama, links) {
  if (drama && drama.drama_id) return drama.drama_id
  if (links && links.length > 0) {
    for (const link of links) {
      if (link && link.url) {
        const match = link.url.match(/playlet_id=(\d+)/)
        if (match) return match[1]
        const simpleMatch = link.url.match(/(\d{19,})/)
        if (simpleMatch) return simpleMatch[1]
      }
    }
  }
  return ''
}

function extractPlayletIdFromUrl(url) {
  if (!url) return ''
  const match = url.match(/playlet_id=(\d+)/)
  if (match) return match[1]
  const simpleMatch = url.match(/(\d{19,})/)
  if (simpleMatch) return simpleMatch[1]
  return ''
}

module.exports = {
  extractPlayletId,
  extractPlayletIdFromUrl
}
