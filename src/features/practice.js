import { matches } from '../utils/fuzzy.js'

// Align a whole utterance to an expected prefix. Insertions/repetitions and
// omitted words must not shift every following word into an incorrect result.
export function alignReading(spoken, expected, start = 0) {
  const words = spoken.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const target = expected.slice(start, start + words.length + 6)
  const rows = Array.from({ length: words.length + 1 }, () => new Array(target.length + 1).fill(0))
  rows.forEach((row, i) => { row[0] = i })
  target.forEach((_, j) => { rows[0][j + 1] = j + 1 })
  for (let i = 1; i <= words.length; i++) {
    for (let j = 1; j <= target.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j - 1] + (matches(words[i - 1], target[j - 1].text) ? 0 : 1),
        rows[i - 1][j] + 1, rows[i][j - 1] + 1,
      )
    }
  }
  let end = 0
  rows[words.length].forEach((value, j) => {
    if (value <= rows[words.length][end]) end = j
  })
  const result = []
  let i = words.length, j = end
  while (i > 0 || j > 0) {
    const correct = i > 0 && j > 0 && matches(words[i - 1], target[j - 1].text)
    if (i > 0 && j > 0 && rows[i][j] === rows[i - 1][j - 1] + (correct ? 0 : 1)) {
      result.push({ index: start + j - 1, correct }); i--; j--
    } else if (j > 0 && rows[i][j] === rows[i][j - 1] + 1) {
      result.push({ index: start + j - 1, correct: false }); j--
    } else i--
  }
  return result.reverse()
}
export function practiceResult(page, marks) {
  const correct = Object.values(marks).filter(v => v === 'correct').length
  return { id: crypto.randomUUID(), date: new Date().toISOString(), title: page.title, total: page.words.length, correct, score: Math.round(correct / Math.max(page.words.length, 1) * 100) }
}
