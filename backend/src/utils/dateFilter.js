function filterByDateRange(items, dateField, startDate, endDate) {
  if (!startDate && !endDate) return items
  return items.filter(item => {
    const value = item[dateField]
    if (!value) return false
    if (startDate && value < startDate) return false
    if (endDate && value > endDate) return false
    return true
  })
}

module.exports = { filterByDateRange }
