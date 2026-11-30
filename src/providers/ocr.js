import { api, cloudAvailable, fallback } from './client'
import { language, detectLanguage } from '../config/languages'
import { recognize as localOCR } from '../vision/ocr'
import { capabilities } from './capabilities'
export async function recognize(canvas, preferred, onProgress) {
  if (cloudAvailable() && (await capabilities()).ocr) {
    try {
      const image = canvas.toDataURL('image/jpeg', 0.72)
      const data = await api('ocr', { image, locale: language(preferred === 'auto' ? 'te' : preferred).locale })
      if (data.confidence < 55) throw new Error('unclear')
      const detected = detectLanguage(data.text)
      if (!data.words.every(word => typeof word.text === 'string' && Number.isInteger(word.line) && word.bbox && ['x0', 'y0', 'x1', 'y1'].every(k => Number.isFinite(word.bbox[k])))) throw new Error('boxes')
      const lines = [...new Set(data.words.map(w => w.line))].map((number, index) => ({ index, text: data.words.filter(w => w.line === number).map(w => w.text).join(' '), language: detected }))
      return { title: 'Your captured page', kind: 'capture', language: detected, text: data.text, lines, words: data.words.map((w, index) => ({ ...w, index })), confidence: data.confidence, image, width: canvas.width, height: canvas.height }
    } catch (error) { if (error.message === 'unclear') throw error; fallback('ocr', error) }
  }
  return localOCR(canvas, preferred, onProgress)
}
