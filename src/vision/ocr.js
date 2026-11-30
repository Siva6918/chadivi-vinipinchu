import { languages, detectLanguage } from '../config/languages'
import { unclearPhoto } from '../utils/confidence'
export async function recognize(canvas, preferred = 'auto', onProgress) {
  const { createWorker } = await import('tesseract.js')
  const packs = preferred === 'auto' ? [...new Set(languages.map(l => l.pack))].join('+') : languages.find(l => l.id === preferred).pack
  const worker = await createWorker(packs, 1, { logger: event => onProgress?.(event.progress || 0) })
  try {
    const { data } = await worker.recognize(canvas)
    if (!data.text.trim() || unclearPhoto(data.confidence)) throw new Error('unclear')
    const lines = data.lines.map((line, index) => ({ text: line.text.trim(), index, language: detectLanguage(line.text), words: line.words }))
    return {
      title: 'Your captured page', kind: 'capture', language: detectLanguage(data.text, preferred),
      text: data.text.trim(), lines, words: data.words.map((word, index) => ({ ...word, index, line: lines.findIndex(line => line.words.some(w => w.bbox.x0 === word.bbox.x0 && w.bbox.y0 === word.bbox.y0)) })),
      confidence: data.confidence, image: canvas.toDataURL('image/jpeg', 0.85), width: canvas.width, height: canvas.height,
    }
  } finally { await worker.terminate() }
}
