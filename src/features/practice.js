import { matches } from '../utils/fuzzy'
export function alignReading(spoken, expected, start = 0) {
  const words = spoken.trim().split(/\s+/)
  const results = []
  words.forEach((word, i) => {
    if (start + i < expected.length) results.push({ index: start + i, correct: matches(word, expected[start + i].text) })
  })
  return results
}
export function practiceResult(page, marks) {
  const correct = Object.values(marks).filter(v => v === 'correct').length
  return { id: crypto.randomUUID(), date: new Date().toISOString(), title: page.title, total: page.words.length, correct, score: Math.round(correct / Math.max(page.words.length, 1) * 100) }
}
