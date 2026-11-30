import { useEffect, useRef, useState } from 'react'
import { language, prompt } from '../config/languages'
import { stopSpeaking } from '../voice/speak'
import { listen, finishListening } from '../voice/listen'
import { scoreBaseline } from '../features/baseline'
import { api } from '../providers/client'
import Icon from '../components/Icon'

const checks = {
  te: ['అ ఆ ఇ ఈ', 'అమ్మ ఇల్లు చెట్టు ఊరు', 'మా ఊరిలో ఒక పెద్ద చెట్టు ఉంది.', 'మా ఊరు చాలా అందంగా ఉంటుంది. చెట్టు మీద పక్షులు పాటలు పాడుతాయి. పిల్లలు కలిసి ఆడుకుంటారు.'],
  hi: ['अ आ इ ई', 'घर आम पेड़ पानी', 'हमारे गाँव में एक बड़ा पेड़ है।', 'हमारा गाँव बहुत सुंदर है। पेड़ पर पक्षी गाते हैं। बच्चे मिलकर खेलते हैं।'],
  en: ['a b c d', 'home tree bird water', 'There is a big tree in our village.', 'Our village is very beautiful. Birds sing in the tree. Children play together under the tree.'],
}
const levels = ['letters', 'words', 'paragraph', 'story']

export default function Baseline({ locale, onComplete, onSay, onSkip }) {
  const [step, setStep] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [phase, setPhase] = useState('idle')
  const session = useRef({ step: 0, token: 0, settled: true, text: '' })
  const scores = useRef([])
  const cancel = useRef(null)
  const watchdog = useRef(null)
  const mounted = useRef(false)
  const start = useRef(0)
  const resultId = useRef(null)
  const busy = ['prompting', 'processing', 'saving'].includes(phase)
  const listening = phase === 'listening'

  useEffect(() => {
    mounted.current = true
    start.current = Date.now()
    resultId.current = crypto.randomUUID()
    return () => {
      mounted.current = false
      session.current.token++
      clearTimeout(watchdog.current)
      cancel.current?.()
      stopSpeaking()
    }
  }, [])

  async function saySafely(key) {
    setFeedback(prompt(locale, key))
    let timer
    try {
      // Some Android voices never emit onend. Do not block microphone startup.
      await Promise.race([
        Promise.resolve().then(() => onSay(key)),
        new Promise(resolve => { timer = setTimeout(() => { stopSpeaking(); resolve() }, 8000) }),
      ])
    } catch { /* The visible string is still available when speech fails. */ }
    finally { clearTimeout(timer) }
  }

  function retry(token, key = 'retry') {
    if (!mounted.current || token !== session.current.token || session.current.settled) return
    session.current.settled = true
    clearTimeout(watchdog.current)
    cancel.current?.()
    setPhase('idle')
    setFeedback(prompt(locale, key))
  }

  async function save() {
    setPhase('saving')
    const evidence = scores.current
    let index = -1
    evidence.forEach((item, i) => {
      if (item.correct / item.total >= 0.8 && i === index + 1) index = i
    })
    const total = evidence.reduce((sum, item) => sum + item.total, 0)
    const correct = evidence.reduce((sum, item) => sum + item.correct, 0)
    try {
      await api('result', { id: resultId.current, kind: 'baseline', level: levels[index] || 'starting', total: Math.max(1, total), correct })
      if (!mounted.current) return
      await saySafely('baselineDone')
      if (mounted.current) onComplete()
    } catch {
      if (mounted.current) { setPhase('saveError'); setFeedback(prompt(locale, 'error')) }
    }
  }

  async function accept(text, token = session.current.token) {
    const active = session.current
    if (!mounted.current || token !== active.token || active.settled) return
    // Lock before cancelling recognition: late final/end events cannot advance twice.
    active.settled = true
    clearTimeout(watchdog.current)
    cancel.current?.()
    setPhase('processing')
    const result = scoreBaseline(text, checks[locale][active.step], locale === 'en' && active.step === 0)
    scores.current[active.step] = { total: result.total, correct: result.correct }
    if (active.step === 3 || Date.now() - start.current > 180000) await save()
    else {
      active.step++
      setStep(active.step)
      // Continue by voice, without requiring another tap for every stage.
      await begin(active.step)
    }
  }

  async function begin(nextStep = session.current.step) {
    cancel.current?.()
    clearTimeout(watchdog.current)
    const token = ++session.current.token
    Object.assign(session.current, { step: nextStep, settled: false, text: '' })
    setPhase('prompting')
    await saySafely('baselineRead')
    if (!mounted.current || token !== session.current.token || session.current.settled) return
    setFeedback('')
    setPhase('listening')
    const currentAttempt = () => mounted.current && token === session.current.token && !session.current.settled
    const end = () => {
      if (!currentAttempt()) return
      if (session.current.text.trim()) accept(session.current.text, token)
      else retry(token)
    }
    // Covers missing recognition events, network stalls, and provider retries.
    watchdog.current = setTimeout(end, 20000)
    cancel.current = listen({
      speaking: locale, page: locale,
      onResult: text => {
        if (!currentAttempt()) return
        if (text.trim()) accept(text, token)
        else retry(token)
      },
      onInterim: text => {
        if (!currentAttempt()) return
        session.current.text = text
        setFeedback(text)
        if (nextStep === 0 && scoreBaseline(text, checks[locale][0], locale === 'en').complete) accept(text, token)
      },
      onProcessing: () => { if (currentAttempt()) setPhase('processing') },
      onError: key => retry(token, key),
      onEnd: end,
      onSilence: () => retry(token, 'checkMic'),
    })
  }

  function finish() {
    if (session.current.text.trim()) { accept(session.current.text); return }
    setPhase('processing')
    finishListening()
    // MediaRecorder still needs to upload; do not discard its final result.
    clearTimeout(watchdog.current)
    const token = session.current.token
    watchdog.current = setTimeout(() => retry(token), 9000)
  }

  function needHelp() {
    if (busy) return
    session.current.settled = false
    accept('')
  }

  return <div className="mx-auto max-w-180 space-y-6">
    <div>
      <p className="text-xs font-medium tracking-widest text-[#71805f]">STEP 3 OF 3 · FINDING YOUR STARTING POINT</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">Every reader starts somewhere.</h1>
      <p lang={locale} className="mt-4 text-lg leading-8 text-muted">{prompt(locale, 'optionalCheck')}</p>
      {onSkip && <button onClick={() => { session.current.token++; cancel.current?.(); stopSpeaking(); onSkip() }} className="mt-4 min-h-13 rounded-full border border-[#bac9a8] bg-white px-5 text-base focus-visible:ring-2">{prompt(locale, 'skipCheck')}</button>}
    </div>
    <section className="rounded-2xl border border-[#dce2d1] bg-white p-7 md:p-10">
      <div className="mb-8 grid grid-cols-4 gap-2">{levels.map((name, index) => <div key={name} className="space-y-2"><div className={`h-1.5 rounded-full ${index <= step ? 'bg-[#82976a]' : 'bg-[#e8ecdf]'}`} /><p className="text-xs capitalize text-muted">{name}</p></div>)}</div>
      <span className="text-sm text-muted">Read aloud in {language(locale).name}</span>
      <p lang={locale} className="my-8 text-[28px] leading-[1.9] text-ink">{checks[locale][step]}</p>
      <p lang={locale} aria-live="polite" className="min-h-12 text-lg leading-8 text-muted">{feedback}</p>
      <button disabled={busy} onClick={phase === 'saveError' ? save : listening ? finish : () => begin()} className="mt-5 flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-accent px-6 text-white disabled:bg-[#9b8c80] focus-visible:ring-2">
        <Icon name={listening ? 'check' : 'mic'} />
        {phase === 'saving' ? prompt(locale, 'checkingSpeech') : phase === 'prompting' ? prompt(locale, 'gettingReady') : phase === 'processing' ? prompt(locale, 'checkingSpeech') : phase === 'saveError' ? prompt(locale, 'retry') : listening ? prompt(locale, 'doneReading') : prompt(locale, 'readyToRead')}
      </button>
      {phase !== 'saveError' && <button disabled={busy} onClick={needHelp} className="mt-3 min-h-12 w-full rounded-full border border-[#d4ddc7] text-sm focus-visible:ring-2">This is tricky. Help me start smaller.</button>}
    </section>
    <p className="text-center text-sm leading-6 text-muted">A pilot starting-point check inspired by reading levels.<br />Not a certified ASER assessment.</p>
  </div>
}
