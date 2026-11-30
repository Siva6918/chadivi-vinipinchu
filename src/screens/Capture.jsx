import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import DemoPicker from '../components/DemoPicker'
import { capture, openCamera, steadyFrame } from '../vision/camera'
import { languages, prompt } from '../config/languages'
import { prewarmOCR } from '../vision/ocr'
import { capabilities } from '../providers/capabilities'
import { cloudAvailable } from '../providers/client'

export default function Capture({ onCapture, onDemo, say, busy, progress, trigger, locale = 'te', pageLanguage = 'auto', onPageLanguage }) {
  const video = useRef(null)
  const shutter = useRef(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [modelStatus, setModelStatus] = useState('preparingScan')
  useEffect(() => {
    let cancelled = false
    setModelStatus('preparingScan')
    const prepare = async () => {
      if (cloudAvailable() && (await capabilities()).ocr) return
      if (!cancelled) setModelStatus('scanDownload')
      await prewarmOCR(pageLanguage)
    }
    prepare().then(() => { if (!cancelled) setModelStatus('scanReady') }).catch(() => { if (!cancelled) setModelStatus('scanDownload') })
    return () => { cancelled = true }
  }, [pageLanguage])
  useEffect(() => {
    let closed = false, stop, unwatch
    openCamera(video.current).then(cleanup => {
      stop = cleanup
      if (closed) return stop()
      setReady(true)
      unwatch = steadyFrame(video.current, () => shutter.current?.())
    }).catch(() => { setError('Camera access is unavailable. Allow access, upload a photo, or try a demo.'); say('permission') })
    return () => { closed = true; stop?.(); unwatch?.() }
  }, [])
  const take = async () => {
    if (ready && !busy) {
      setReady(false)
      try { await onCapture(capture(video.current)) } finally { setReady(true) }
    }
  }
  shutter.current = take
  useEffect(() => { if (trigger) shutter.current?.() }, [trigger])
  async function upload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height))
      canvas.width = img.width * scale; canvas.height = img.height * scale
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url); onCapture(canvas); event.target.value = ''
    }
    img.onerror = () => { URL.revokeObjectURL(url); setError('This image cannot be opened. Please try a JPEG or PNG.') }
    img.src = url
  }
  return <div className="space-y-6"><div><p className="text-xs tracking-widest text-muted">ONE PAGE. SO MANY POSSIBILITIES.</p><h1 className="mt-3 text-3xl font-medium tracking-tight">Let’s see your page.</h1><p className="mt-3 text-base text-muted">Place it in the frame. Hold still. We’ll do the rest.</p></div>
    <div className="rounded-xl border border-[#dce3d2] bg-white p-4"><label className="flex flex-wrap items-center justify-between gap-3 text-base">{prompt(locale, 'pageLanguage')}<select aria-label={prompt(locale, 'pageLanguage')} disabled={busy} value={pageLanguage} onChange={event => onPageLanguage?.(event.target.value)} className="min-h-12 rounded-xl border border-[#cdd9c1] bg-paper px-4 focus-visible:ring-2"><option value="auto">Auto · All scripts</option>{languages.map(item => <option key={item.id} value={item.id}>{item.native}</option>)}</select></label><p aria-live="polite" lang={locale} className="mt-3 text-sm leading-7 text-muted">{prompt(locale, modelStatus)}</p></div>
    <div className="relative mx-auto max-w-2xl overflow-hidden rounded-2xl bg-[#e7e9df]">
      <video ref={video} autoPlay playsInline muted className="aspect-[4/3] w-full object-cover" aria-label="Camera preview" />
      <div className="pointer-events-none absolute inset-9 rounded-xl border-2 border-dashed border-[#68775f]" />
      {!ready && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-12 text-center text-ink"><Icon name="camera" className="h-12 w-12" /><p className="max-w-80 text-base">{busy ? `Reading your page… ${Math.round(progress * 100)}%` : error || 'Opening your camera…'}</p></div>}
    </div>
    <div className="grid gap-3 sm:grid-cols-3"><button onClick={take} disabled={!ready || busy} className="flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-accent px-5 text-base text-white disabled:bg-[#9b8d83] focus-visible:ring-2"><Icon name="camera" />{prompt(locale, 'scanPage')}</button><label className="flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#b7beac] bg-white px-5 text-base text-ink focus-within:ring-2"><Icon name="camera" />{prompt(locale, 'phoneCamera')}<input aria-label={prompt(locale, 'phoneCamera')} className="sr-only" type="file" accept="image/*" capture="environment" onChange={upload} disabled={busy} /></label><label className="flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#b7beac] bg-white px-5 text-base text-ink focus-within:ring-2"><Icon name="upload" />{prompt(locale, 'uploadPage')}<input aria-label={prompt(locale, 'uploadPage')} className="sr-only" type="file" accept="image/*" onChange={upload} disabled={busy} /></label></div>
    <p className="text-center text-sm text-muted">Photos are processed in memory, never saved.</p><DemoPicker onSelect={onDemo} />
  </div>
}
