import { language } from '../config/languages'
import { cloudSpeech, recordedPrompt } from '../providers/tts'
let fallback = null
let pendingResolve = null
let controller
export const setCloudTTS = fn => { fallback = fn }
export function stopSpeaking() {
  controller?.abort()
  window.speechSynthesis?.cancel()
  pendingResolve?.()
  pendingResolve = null
}
export async function speak(text, id, { rate = 0.8, onBoundary, onMissing, promptKey } = {}) {
  stopSpeaking()
  const abort = new AbortController()
  controller = abort
  if (promptKey && await recordedPrompt(id, promptKey, abort.signal)) return true
  if (abort.signal.aborted) return false
  const chunks = text.match(/.{1,230}(?:\s|$)|.{1,230}/gu) || [text]
  let offset = 0
  for (const chunk of chunks) {
    if (abort.signal.aborted) return false
    let cloud = false
    const boundary = position => onBoundary?.(offset + position)
    try { cloud = await cloudSpeech(chunk, id, { signal: abort.signal, rate, onBoundary: boundary }) }
    catch (error) { onMissing?.(); return false }
    if (!cloud) {
      const ok = await browserSpeak(chunk, id, { rate, onBoundary: boundary, onMissing })
      if (!ok) return false
    }
    offset += chunk.length
  }
  return !abort.signal.aborted
}
function browserSpeak(text, id, { rate, onBoundary, onMissing }) {
  if (!window.speechSynthesis) {
    if (fallback && navigator.onLine) return fallback(text, id)
    onMissing?.()
    return Promise.resolve(false)
  }
  const voices = speechSynthesis.getVoices()
  const voice = voices.find(v => v.lang.toLowerCase().startsWith(id))
  if (voices.length && !voice) {
    if (fallback && navigator.onLine) return fallback(text, id)
    onMissing?.()
    return Promise.resolve(false)
  }
  return new Promise(resolve => {
    pendingResolve = resolve
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language(id).locale
    if (voice) utterance.voice = voice
    utterance.rate = rate
    utterance.onboundary = event => onBoundary?.(event.charIndex)
    utterance.onend = () => { pendingResolve = null; resolve(true) }
    utterance.onerror = () => { pendingResolve = null; resolve(false) }
    speechSynthesis.speak(utterance)
  })
}
