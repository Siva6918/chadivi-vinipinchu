import { api, cloudAvailable, fallback } from './client'
import { language } from '../config/languages'
export async function cloudSpeech(text, id, { signal, rate = 0.8, onBoundary } = {}) {
  if (!cloudAvailable()) return false
  try {
    const { audio } = await api('tts', { text, locale: language(id).locale }, { signal, timeout: text.length < 120 ? 4000 : 8000 })
    if (signal?.aborted) return true
    const bytes = Uint8Array.from(atob(audio), c => c.charCodeAt(0))
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
    const player = new Audio(url)
    player.playbackRate = rate / 0.8
    return await new Promise((resolve, reject) => {
      const done = value => { URL.revokeObjectURL(url); signal?.removeEventListener('abort', cancel); resolve(value) }
      const cancel = () => { player.pause(); done(true) }
      signal?.addEventListener('abort', cancel, { once: true })
      player.ontimeupdate = () => onBoundary?.(Math.floor(player.currentTime / (player.duration || 1) * text.length))
      player.onended = () => done(true)
      player.onerror = () => { URL.revokeObjectURL(url); reject(new Error('audio')) }
      player.play().catch(error => { URL.revokeObjectURL(url); reject(error) })
    })
  } catch (error) {
    if (signal?.aborted) return true
    fallback('tts', error)
    return false
  }
}
const missingPrompts = new Set()
export async function recordedPrompt(id, key, signal) {
  const cacheKey = `${id}/${key}`
  if (missingPrompts.has(cacheKey)) return false
  const player = new Audio(`/audio/${id}/${key}.wav`)
  return new Promise(resolve => {
    let settled = false, timer
    const done = value => { if (!settled) { settled = true; clearTimeout(timer); player.pause(); if (!value) missingPrompts.add(cacheKey); signal?.removeEventListener('abort', cancel); resolve(value) } }
    const cancel = () => { player.pause(); done(true) }
    signal?.addEventListener('abort', cancel, { once: true })
    timer = setTimeout(() => done(false), 600)
    player.onplaying = () => { clearTimeout(timer); timer = setTimeout(() => done(false), 60000) }
    player.onended = () => done(true); player.onerror = () => done(false)
    player.play().catch(() => done(false))
  })
}
