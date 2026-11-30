export function weeklyProgress(records) {
  const week = records.filter(record => Date.now() - new Date(record.date).getTime() < 7 * 86400000)
  const words = week.reduce((sum, record) => sum + record.total, 0)
  const correct = week.reduce((sum, record) => sum + record.correct, 0)
  return { sessions: week.length, words, score: words ? Math.round(correct / words * 100) : 0 }
}
