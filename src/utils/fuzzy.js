export const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '')
export function levenshtein(a, b) {
  a = Array.from(normalize(a)); b = Array.from(normalize(b))
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  a.forEach((char, i) => {
    const next = [i + 1]
    b.forEach((other, j) => { next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (char === other ? 0 : 1))) })
    row = next
  })
  return row[b.length]
}
export function matches(a, b) {
  const size = Math.max(Array.from(normalize(a)).length, Array.from(normalize(b)).length)
  return size > 0 && levenshtein(a, b) <= (size > 4 ? Math.floor(size * 0.25) : 0)
}
