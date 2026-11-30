import { language } from '../config/languages'
import { providerListen, finishProviderListening } from '../providers/stt'
let active
export const stopListening = () => { if (active) { active.onend = null; active.abort(); active = null } }
export const finishListening = () => { finishProviderListening(); active?.stop() }
export function listen(options) {
  // Chrome's command recognizer provides live interim text, without first
  // recording/uploading a clip. Cloud utterances remain the fallback.
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return providerListen(options, browserListen)
  let cancel, cancelled = false, fellBack = false
  const useCloud = key => {
    if (cancelled || fellBack) return
    if (key === 'permission') { options.onError(key); return }
    fellBack = true
    cancel?.()
    cancel = providerListen(options, browserListen)
  }
  cancel = browserListen({ ...options, onError: useCloud, onNoResult: () => useCloud('retry') })
  return () => { cancelled = true; cancel?.() }
}
function browserListen({ speaking, page, onResult, onInterim, onEnd, onError, onSilence, onNoResult, onReady, practice }) {
  stopListening()
  const API = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!API) { onError('unsupported'); return () => {} }
  const chain = [...new Set([practice ? page : speaking, speaking, page, 'en'].filter(id => id && id !== 'auto'))]
  let attempt = 0, cancelled = false, silence
  function start() {
    if (cancelled) return
    const recognition = new API()
    active = recognition
    recognition.lang = language(chain[attempt]).locale
    recognition.interimResults = true
    recognition.continuous = Boolean(practice)
    recognition.maxAlternatives = 3
    recognition.onstart = () => onReady?.()
    let gotResult = false
    silence = setTimeout(() => onSilence?.(), practice ? 3000 : 6000)
    let finalText = '', lastConfidence = null, interim = ''
    const flush = () => {
      const text = `${finalText} ${interim}`.trim()
      if (!text || gotResult) return
      gotResult = true; clearTimeout(silence)
      recognition.onend = null
      recognition.stop()
      onResult(text, lastConfidence)
    }
    recognition.onresult = event => {
      if (cancelled) return
      if (practice) {
        clearTimeout(silence)
        interim = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          if (result.isFinal) { finalText += ` ${result[0].transcript}`; lastConfidence = result[0].confidence || null }
          else interim += ` ${result[0].transcript}`
        }
        onInterim?.(`${finalText} ${interim}`.trim())
        silence = setTimeout(flush, 1200)
        return
      }
      const result = event.results[event.resultIndex]
      clearTimeout(silence)
      if (practice) silence = setTimeout(() => onSilence?.(), 3000)
      onInterim?.(result[0].transcript)
      if (!result.isFinal) return
      gotResult = true
      clearTimeout(silence)
      const { transcript, confidence } = result[0]
      if ((!transcript.trim() || confidence < 0.35) && attempt < chain.length - 1) {
        recognition.onend = () => { attempt++; start() }
        recognition.stop()
      } else onResult(transcript, confidence || null)
    }
    recognition.onerror = event => {
      clearTimeout(silence)
      if (event.error === 'aborted') return
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) onError('permission')
      else if (event.error !== 'no-speech') onError('unsupported')
    }
    recognition.onend = () => {
      clearTimeout(silence)
      if (practice && (finalText.trim() || interim.trim()) && !cancelled) { flush(); return }
      if (!gotResult && attempt < chain.length - 1 && !cancelled) { attempt++; start() }
      else if (!gotResult && onNoResult) onNoResult()
      else onEnd?.()
    }
    try { recognition.start() } catch { onError('unsupported') }
  }
  start()
  return () => { cancelled = true; clearTimeout(silence); stopListening() }
}
