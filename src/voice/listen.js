import { language } from '../config/languages'
import { providerListen, finishProviderListening } from '../providers/stt'
let active
export const stopListening = () => { if (active) { active.onend = null; active.abort(); active = null } }
export const finishListening = () => { finishProviderListening(); active?.stop() }
export const listen = options => providerListen(options, browserListen)
function browserListen({ speaking, page, onResult, onInterim, onEnd, onError, onSilence, practice }) {
  stopListening()
  const API = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!API) { onError('unsupported'); return () => {} }
  const chain = [...new Set([speaking, page, 'en'].filter(id => id && id !== 'auto'))]
  let attempt = 0, cancelled = false, silence
  function start() {
    if (cancelled) return
    const recognition = new API()
    active = recognition
    recognition.lang = language(chain[attempt]).locale
    recognition.interimResults = true
    recognition.maxAlternatives = 3
    let gotResult = false
    silence = setTimeout(() => onSilence?.(), practice ? 3000 : 6000)
    recognition.onresult = event => {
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
      } else onResult(transcript, confidence || 0.5)
    }
    recognition.onerror = event => {
      clearTimeout(silence)
      if (event.error === 'aborted') return
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) onError('permission')
      else if (event.error !== 'no-speech') onError('unsupported')
    }
    recognition.onend = () => {
      clearTimeout(silence)
      if (!gotResult && attempt < chain.length - 1 && !cancelled) { attempt++; start() }
      else onEnd?.()
    }
    try { recognition.start() } catch { onError('unsupported') }
  }
  start()
  return () => { cancelled = true; clearTimeout(silence); stopListening() }
}
