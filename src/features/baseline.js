import { matches, normalize } from '../utils/fuzzy.js'

const letterNames = {
  a: 'a', ay: 'a', aye: 'a',
  b: 'b', be: 'b', bee: 'b',
  c: 'c', see: 'c', sea: 'c',
  d: 'd', dee: 'd',
}

export function scoreBaseline(text, expectedText, englishLetters = false) {
  const expected = expectedText.trim().split(/\s+/)
  let spoken = text.trim() ? text.trim().split(/\s+/).map(normalize).filter(Boolean) : []
  if (englishLetters) {
    // Android often transcribes spoken letter names as "ABCD" or "bee see".
    if (spoken.length === 1 && /^[a-d]{2,4}$/.test(spoken[0])) spoken = [...spoken[0]]
    spoken = spoken.map(word => letterNames[word] || word)
  }
  const correct = expected.filter((word, index) => matches(word, spoken[index] || '')).length
  return { total: expected.length, correct, complete: correct === expected.length && spoken.length === expected.length }
}
