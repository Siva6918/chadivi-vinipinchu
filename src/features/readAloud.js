import { speak, stopSpeaking } from '../voice/speak'
let generation = 0
export const stopReading = () => { generation++; stopSpeaking() }
export async function readAloud(page, indices, { rate = 0.8, onWord, onText, onMissing, language } = {}) {
  stopReading()
  const token = generation
  const groups = []
  indices.forEach(index => {
    const word = page.words[index]
    const last = groups[groups.length - 1]
    if (last && page.words[last[last.length - 1]].line === word.line) last.push(index)
    else groups.push([index])
  })
  for (const group of groups) {
    if (token !== generation) return false
    const text = group.map(index => page.words[index].text).join(' ')
    const offsets = []
    let offset = 0
    group.forEach(index => { offsets.push(offset); offset += page.words[index].text.length + 1 })
    onWord(group[0]); onText(text)
    const ok = await speak(text, language || page.lines[page.words[group[0]].line]?.language || page.language, {
      rate, onMissing,
      onBoundary: charIndex => {
        let position = 0
        offsets.forEach((offset, index) => { if (offset <= charIndex) position = index })
        onWord(group[position])
      },
    })
    if (!ok) return false
  }
  return token === generation
}
