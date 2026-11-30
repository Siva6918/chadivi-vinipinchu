import { languages, detectLanguage } from '../config/languages'
import { unclearPhoto } from '../utils/confidence'
let pending, worker, packsInUse, report, epoch = 0
const packsFor = preferred => preferred === 'auto' ? [...new Set(languages.map(l => l.pack))].join('+') : languages.find(l => l.id === preferred)?.pack || 'eng'
export async function prewarmOCR(preferred = 'auto') {
  const packs = packsFor(preferred)
  if (pending && packs === packsInUse) return pending
  if (pending) await pending.catch(() => {})
  await worker?.terminate()
  worker = null; packsInUse = packs
  const token = ++epoch
  pending = (async () => {
    const { createWorker } = await import('tesseract.js')
    const created = await createWorker(packs, 1, { logger: event => report?.(event.progress || 0) })
    if (token !== epoch) { await created.terminate(); throw new Error('cancelled') }
    worker = created
    return created
  })().catch(error => { if (token === epoch) { pending = null; packsInUse = null } throw error })
  return pending
}
export async function releaseOCR() {
  epoch++
  const active = worker
  worker = null; pending = null; packsInUse = null; report = null
  await active?.terminate()
}
export async function recognize(canvas, preferred = 'auto', onProgress) {
  report = onProgress
  const engine = await prewarmOCR(preferred)
  try {
    const { data } = await engine.recognize(canvas)
    if (!data.text.trim() || unclearPhoto(data.confidence)) throw new Error('unclear')
    const lines = data.lines.map((line, index) => ({ text: line.text.trim(), index, language: detectLanguage(line.text), words: line.words }))
    return {
      title: 'Your captured page', kind: 'capture', language: detectLanguage(data.text, preferred),
      text: data.text.trim(), lines, words: data.words.map((word, index) => ({ ...word, index, line: lines.findIndex(line => line.words.some(w => w.bbox.x0 === word.bbox.x0 && w.bbox.y0 === word.bbox.y0)) })),
      confidence: data.confidence, image: canvas.toDataURL('image/jpeg', 0.85), width: canvas.width, height: canvas.height,
    }
  } finally { report = null }
}
