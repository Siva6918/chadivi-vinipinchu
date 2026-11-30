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
  // Use an available native voice without a network round trip.
  // Never substitute an unrelated language voice.
  const triedNative = window.speechSynthesis?.getVoices().some(voice => voice.lang.toLowerCase().startsWith(id))
  if (triedNative) {
    if (await browserSpeak(text, id, { rate, onBoundary, onMissing })) return true
  }
  const chunks = text.match(/.{1,230}(?:\s|$)|.{1,230}/gu) || [text]
  let offset = 0
  for (const chunk of chunks) {
    if (abort.signal.aborted) return false
    let cloud = false
    const boundary = position => onBoundary?.(offset + position)
    try { cloud = await cloudSpeech(chunk, id, { signal: abort.signal, rate, onBoundary: boundary }) }
    catch (error) { onMissing?.(); return false }
    if (!cloud) {
      if (triedNative) { onMissing?.(); return false }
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
    let startTimer, endTimer, settled = false
    const done = value => {
      if (settled) return
      settled = true; clearTimeout(startTimer); clearTimeout(endTimer)
      pendingResolve = null; resolve(value)
    }
    pendingResolve = () => done(false)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language(id).locale
    if (voice) utterance.voice = voice
    utterance.rate = rate
    utterance.onboundary = event => onBoundary?.(event.charIndex)
    startTimer = setTimeout(() => { done(false); speechSynthesis.cancel() }, 1800)
    utterance.onstart = () => {
      clearTimeout(startTimer)
      endTimer = setTimeout(() => { done(false); speechSynthesis.cancel() }, Math.max(10000, text.length * 150))
    }
    utterance.onend = () => done(true)
    utterance.onerror = () => done(false)
    speechSynthesis.speak(utterance)
  })
}
