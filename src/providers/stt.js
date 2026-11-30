import { api, cloudAvailable, fallback } from './client'
import { language } from '../config/languages'
import { audioConstraints } from '../voice/noise'
import { event } from '../utils/analytics'
let finish
export const finishProviderListening = () => finish?.()
export function providerListen(options, browserFallback) {
  if (!cloudAvailable() || !window.MediaRecorder) return browserFallback(options)
  let cancelled = false, recorder, stream, timer, silence, analyser, audioContext, frame, cancelFallback
  const abort = new AbortController()
  const release = () => {
    clearTimeout(timer); clearTimeout(silence); cancelAnimationFrame(frame)
    stream?.getTracks().forEach(track => track.stop())
    audioContext?.close().catch(() => {})
  }
  navigator.mediaDevices.getUserMedia({ audio: audioConstraints }).then(input => {
    stream = input
    if (cancelled) { release(); return }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t))
    recorder = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 24000 } : undefined)
    const chunks = []
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
    recorder.onstop = async () => {
      release()
      if (cancelled) return
      options.onProcessing?.()
      const blob = new Blob(chunks, { type: recorder.mimeType })
      chunks.length = 0
      try {
        const chain = [...new Set([options.practice ? options.page : options.speaking, options.speaking, options.page, 'en'].filter(id => id && id !== 'auto'))]
        for (let i = 0; i < chain.length; i++) {
          const form = new FormData()
          form.set('file', blob, 'speech.webm'); form.set('language_code', language(chain[i]).locale)
          const result = await api('stt', form, { signal: abort.signal })
          if (cancelled) return
          if (result.transcript && (result.confidence == null || result.confidence >= 0.6 || i === chain.length - 1)) {
            options.onResult(result.transcript, result.confidence); return
          }
          event('recognition_retries', { category: 'stt', value: i + 1 })
        }
        options.onError('retry')
      } catch (error) {
        if (cancelled) return
        try { fallback('stt', error); cancelFallback = browserFallback(options) }
        catch { options.onError(error.code || 'unsupported') }
      }
    }
    recorder.start()
    options.onReady?.()
    const stop = () => { if (recorder?.state === 'recording') recorder.stop() }
    finish = stop
    timer = setTimeout(stop, options.practice ? 25000 : 10000)
    audioContext = new AudioContext()
    analyser = audioContext.createAnalyser(); analyser.fftSize = 512
    audioContext.createMediaStreamSource(stream).connect(analyser)
    const buffer = new Float32Array(512)
    let heard = false, quietSince = performance.now()
    const sample = () => {
      if (cancelled || recorder.state !== 'recording') return
      analyser.getFloatTimeDomainData(buffer)
      const rms = Math.sqrt(buffer.reduce((sum, n) => sum + n * n, 0) / buffer.length)
      if (rms > 0.012) { heard = true; quietSince = performance.now() }
      if (heard && performance.now() - quietSince > (options.practice ? 2400 : 1800)) { stop(); return }
      frame = requestAnimationFrame(sample)
    }
    frame = requestAnimationFrame(sample)
    silence = setTimeout(() => {
      if (!heard) { cancelled = true; stop(); release(); options.onSilence?.() }
    }, options.practice ? 3000 : 6000)
  }).catch(() => { if (!cancelled) { options.onError('permission'); options.onEnd?.() } })
  return () => { cancelled = true; abort.abort(); cancelFallback?.(); if (recorder?.state === 'recording') recorder.stop(); release(); finish = null }
}
