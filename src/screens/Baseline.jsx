import { useEffect, useRef, useState } from 'react'
import { language, prompt } from '../config/languages'
import { speak, stopSpeaking } from '../voice/speak'
import { listen } from '../voice/listen'
import { matches } from '../utils/fuzzy'
import { api } from '../providers/client'
import Icon from '../components/Icon'
const checks = {
  te: ['అ ఆ ఇ ఈ', 'అమ్మ ఇల్లు చెట్టు ఊరు', 'మా ఊరిలో ఒక పెద్ద చెట్టు ఉంది.', 'మా ఊరు చాలా అందంగా ఉంటుంది. చెట్టు మీద పక్షులు పాటలు పాడుతాయి. పిల్లలు కలిసి ఆడుకుంటారు.'],
  hi: ['अ आ इ ई', 'घर आम पेड़ पानी', 'हमारे गाँव में एक बड़ा पेड़ है।', 'हमारा गाँव बहुत सुंदर है। पेड़ पर पक्षी गाते हैं। बच्चे मिलकर खेलते हैं।'],
  en: ['a b c d', 'home tree bird water', 'There is a big tree in our village.', 'Our village is very beautiful. Birds sing in the tree. Children play together under the tree.'],
}
export default function Baseline({ locale, onComplete, onSay }) {
  const [step, setStep] = useState(0), [feedback, setFeedback] = useState(''), [busy, setBusy] = useState(false), [listening, setListening] = useState(false)
  const scores = useRef([]), cancel = useRef(null), start = useRef(Date.now()), resultId = useRef(crypto.randomUUID())
  const levels = ['letters', 'words', 'paragraph', 'story']
  useEffect(() => { onSay('baseline'); return () => { cancel.current?.(); stopSpeaking() } }, [])
  async function save(evidence) {
    setBusy(true)
    let index = -1
    evidence.forEach((item, i) => { if (item.correct / item.total >= 0.8 && i === index + 1) index = i })
    const total = evidence.reduce((sum, item) => sum + item.total, 0)
    const correct = evidence.reduce((sum, item) => sum + item.correct, 0)
    try {
      await api('result', { id: resultId.current, kind: 'baseline', level: levels[index] || 'starting', total: Math.max(1, total), correct })
      await onSay('baselineDone'); onComplete()
    } catch { setFeedback(prompt(locale, 'error')) }
    finally { setBusy(false) }
  }
  async function accept(text) {
    cancel.current?.(); setListening(false)
    const expected = checks[locale][step].split(/\s+/)
    const spoken = text.trim().split(/\s+/)
    const result = { total: expected.length, correct: expected.filter((word, index) => matches(word, spoken[index] || '')).length }
    scores.current[step] = result
    if (step === 3 || Date.now() - start.current > 180000) await save(scores.current)
    else { setStep(step + 1); setFeedback(''); await onSay('baselineRead') }
  }
  async function begin() {
    await onSay('baselineRead')
    setListening(true); setFeedback('')
    cancel.current?.()
    cancel.current = listen({ speaking: locale, page: locale, onResult: text => { setFeedback(text); accept(text) }, onInterim: setFeedback, onError: key => { setFeedback(prompt(locale, key)); setListening(false) }, onEnd: () => setListening(false), onSilence: () => { setListening(false); onSay('checkMic') } })
  }
  return <div className="mx-auto max-w-180 space-y-6"><div><p className="text-xs font-medium tracking-widest text-[#71805f]">STEP 3 OF 3 · FINDING YOUR STARTING POINT</p><h1 className="mt-3 text-4xl font-medium tracking-tight">Every reader starts somewhere.</h1><p className="mt-4 text-base leading-7 text-muted">About three minutes. No marks to worry about. We’ll find a comfortable place to begin.</p></div><section className="rounded-2xl border border-[#dce2d1] bg-white p-7 md:p-10"><div className="mb-8 grid grid-cols-4 gap-2">{levels.map((name, index) => <div key={name} className="space-y-2"><div className={`h-1.5 rounded-full ${index <= step ? 'bg-[#82976a]' : 'bg-[#e8ecdf]'}`} /><p className="text-xs capitalize text-muted">{name}</p></div>)}</div><span className="text-sm text-muted">Read aloud in {language(locale).name}</span><p lang={locale} className="my-8 text-[28px] leading-[1.9] text-ink">{checks[locale][step]}</p><p aria-live="polite" className="min-h-12 text-lg leading-8 text-muted">{feedback}</p><button disabled={busy || listening} onClick={begin} className="mt-5 flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-accent px-6 text-white disabled:bg-[#9b8c80] focus-visible:ring-2"><Icon name="mic" />{busy ? 'Saving your starting point…' : listening ? 'Listening to your words…' : 'I’m ready to read'}</button><button disabled={busy} onClick={() => accept('')} className="mt-3 min-h-12 w-full rounded-full border border-[#d4ddc7] text-sm focus-visible:ring-2">This is tricky. Help me start smaller.</button></section><p className="text-center text-sm leading-6 text-muted">A pilot starting-point check inspired by reading levels.<br />Not a certified ASER assessment.</p></div>
}
