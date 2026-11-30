import { useEffect, useRef, useState } from 'react'
import { languages, prompt } from '../config/languages'
import { speak, stopSpeaking } from '../voice/speak'
import { listen } from '../voice/listen'
import { command } from '../voice/commands'
import Icon from '../components/Icon'

export default function LanguageWelcome({ onChoose }) {
  const [selected, setSelected] = useState('te')
  const [listening, setListening] = useState(false)
  const [line, setLine] = useState('')
  const cancel = useRef(null)
  const generation = useRef(0)
  const t = key => prompt(selected, key)
  useEffect(() => () => { generation.current++; cancel.current?.(); stopSpeaking() }, [])
  async function hear() {
    cancel.current?.()
    const token = ++generation.current
    for (const item of languages) {
      if (generation.current !== token) return
      setLine(prompt(item.id, 'fluentAsk'))
      let timer
      await Promise.race([
        speak(prompt(item.id, 'fluentAsk'), item.id),
        new Promise(resolve => { timer = setTimeout(() => { stopSpeaking(); resolve() }, 7000) }),
      ]).catch(() => {})
      clearTimeout(timer)
    }
    if (generation.current !== token) return
    setListening(true); setLine(t('listenNow'))
    cancel.current = listen({
      speaking: selected, onInterim: setLine,
      onResult: (text, confidence) => {
        setListening(false)
        const result = command(text)
        if (result.intent === 'language' && confidence >= 0.6) {
          setSelected(result.language); setLine(prompt(result.language, 'howToUse'))
        } else setLine(t('retry'))
      },
      onError: key => { setListening(false); setLine(t(key)) },
      onEnd: () => setListening(false),
      onSilence: () => { cancel.current?.(); setListening(false); setLine(t('checkMic')) },
    })
  }
  function select(id) {
    generation.current++; cancel.current?.(); stopSpeaking()
    setListening(false); setSelected(id); setLine(prompt(id, 'howToUse'))
  }
  return <main className="min-h-screen overflow-x-hidden bg-paper px-5 py-8 font-sans text-ink md:py-14">
    <div className="mx-auto max-w-200">
      <div className="mb-8 flex items-center gap-3"><span className="rounded-2xl bg-accent p-3 text-white"><Icon name="book" className="h-7 w-7" /></span><p className="text-lg font-semibold">Chadivi Vinipinchu<span className="text-accent">.</span></p></div>
      <section className="rounded-3xl border border-[#dce2d2] bg-white p-6 md:p-10">
        <p className="text-sm font-medium text-muted">తెలుగు · हिन्दी · English</p>
        <h1 lang={selected} className="mt-4 text-3xl font-medium leading-relaxed tracking-tight">{t('fluentAsk')}</h1>
        <p className="mt-2 text-base leading-7 text-muted">Choose the language you speak most comfortably.</p>
        <div className="my-6 grid gap-3 md:grid-cols-3">{languages.map(item => <button key={item.id} onClick={() => select(item.id)} aria-pressed={selected === item.id} lang={item.id} className={`min-h-24 rounded-2xl border-2 px-4 py-5 text-left focus-visible:ring-2 focus-visible:ring-accent ${selected === item.id ? 'border-[#7a9164] bg-[#edf3e6]' : 'border-[#e4e8dc] bg-paper'}`}><span className="flex items-center justify-between text-2xl font-medium">{item.native}{selected === item.id && <Icon name="check" />}</span><span className="mt-2 block text-sm text-muted">{item.name}</span></button>)}</div>
        <button onClick={hear} disabled={listening} className="flex min-h-12 items-center gap-2 rounded-full border border-[#c4cfb8] px-5 text-base focus-visible:ring-2"><Icon name={listening ? 'mic' : 'volume'} />{listening ? t('listenNow') : t('hearLanguages')}</button>
        <div className="my-6 space-y-4 rounded-2xl bg-[#f1f4ea] p-5">{['photoStep', 'listenStep', 'helpStep'].map((key, index) => <p key={key} lang={selected} className="flex items-center gap-3 text-lg leading-8"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dfe8d3] text-sm">{index + 1}</span>{t(key)}</p>)}</div>
        <p aria-live="polite" lang={selected} className="mb-4 text-lg leading-8">{line || t('howToUse')}</p>
        <button onClick={() => onChoose(selected)} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-accent px-5 text-lg font-medium text-white focus-visible:ring-2">{t('useLanguage')}<Icon name="arrow" /></button>
      </section>
    </div>
  </main>
}
