import { useEffect, useReducer, useRef, useState } from 'react'
import { initialState, reducer } from './state/store'
import { language, languages, prompt } from './config/languages'
import { preference, read, write, savePreference } from './utils/storage'
import { needsConfirmation } from './utils/confidence'
import { speak, stopSpeaking } from './voice/speak'
import { listen, stopListening, finishListening } from './voice/listen'
import { measureNoise } from './voice/noise'
import { command } from './voice/commands'
import { renderPage } from './demo/pages'
import { recognize } from './providers/ocr'
import { api } from './providers/client'
import { isPilot } from './config/settings'
import { converse } from './providers/assistant'
import { releaseOCR } from './vision/ocr'
import { event, enqueue, sync } from './utils/analytics'
import { detectScope } from './vision/scope'
import { readAloud, stopReading } from './features/readAloud'
import { explain } from './features/explain'
import { alignReading, practiceResult } from './features/practice'
import { parseReminder, notifyReminder } from './features/reminders'
import { weeklyProgress } from './features/progress'
import Icon from './components/Icon'
import LanguageSettings from './components/LanguageSettings'
import TranscriptLine from './components/TranscriptLine'
import Home from './screens/Home'
import Capture from './screens/Capture'
import Reader from './screens/Reader'
import Practice from './screens/Practice'
import Reminders from './screens/Reminders'
import Progress from './screens/Progress'
import HelpfulPrompt from './components/HelpfulPrompt'
import UsageGuide from './components/UsageGuide'
import SpeechFeedback from './components/SpeechFeedback'

const navigation = [
  ['home', 'home', 'Home'], ['reader', 'book', 'Read a page'],
  ['practice', 'mic', 'Read with me'], ['reminders', 'bell', 'Reminders'],
  ['progress', 'chart', 'My progress'],
]

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () => ({ ...initialState, settings: preference('settings', initialState.settings) }))
  const [line, setLine] = useState(prompt(initialState.settings.speaking, 'greeting'))
  const [reply, setReply] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [scope, setScope] = useState('whole')
  const [indices, setIndices] = useState(null)
  const [chooseLine, setChooseLine] = useState(false)
  const [explanation, setExplanation] = useState('')
  const [draft, setDraft] = useState(null)
  const [marks, setMarks] = useState({})
  const [previewMarks, setPreviewMarks] = useState(null)
  const [started, setStarted] = useState(false)
  const [finished, setFinished] = useState(false)
  const [ocrProgress, setOcrProgress] = useState(0)
  const [captureTrigger, setCaptureTrigger] = useState(0)
  const [notice, setNotice] = useState('')
  const [helpful, setHelpful] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const helpfulRef = useRef(false)
  const current = useRef(state)
  const draftRef = useRef(draft)
  current.current = state; draftRef.current = draft
  const recognition = useRef(null)
  const pending = useRef(null)
  const noiseChecked = useRef(false)
  const failures = useRef(0)
  const rate = useRef(0.8)
  const pauseTimer = useRef(null)
  const practise = useRef({ active: false, index: 0, marks: {}, tries: 0 })
  const pageCanvas = useRef(null)
  const scanToken = useRef(0)
  const assistantToken = useRef(0)
  const patch = value => dispatch({ type: 'patch', value })
  useEffect(() => () => { scanToken.current++; releaseOCR().catch(() => {}) }, [])

  useEffect(() => {
    event('session_start')
    sync()
    read('progress').then(async records => {
      patch({ records })
      if (isPilot()) {
        try {
          const data = await api('progress')
          const merged = [...new Map([...records, ...data.records].map(item => [item.id, item])).values()]
          patch({ records: merged }); await write('progress', merged)
        } catch { /* Local progress remains available offline. */ }
      }
      const last = preference('last-summary', Date.now())
      if (!preference('last-summary', null)) savePreference('last-summary', Date.now())
      if (records.length && Date.now() - last >= 7 * 86400000) {
        await say('summary', weeklyProgress(records))
        savePreference('last-summary', Date.now())
      }
    })
    read('reminders').then(reminders => patch({ reminders }))
    const connectivity = () => { setOnline(navigator.onLine); if (!navigator.onLine) { say('offline'); event('errors', { category: 'offline' }) } else sync() }
    const providerNotice = event => {
      const text = prompt(current.current.settings.speaking, event.detail)
      setNotice(text)
      if (event.detail !== 'fallback') setLine(text)
    }
    window.addEventListener('pilot-notice', providerNotice)
    window.addEventListener('online', connectivity); window.addEventListener('offline', connectivity)
    // Browsers can block autoplay and microphone access until the first tap.
    if (preference('welcomed', false)) {
      const timer = setTimeout(() => { say('greeting').then(ok => { if (ok) beginListening(false) }) }, 600)
      return () => { clearTimeout(timer); window.removeEventListener('pilot-notice', providerNotice); window.removeEventListener('online', connectivity); window.removeEventListener('offline', connectivity); stopEverything() }
    }
    setLine(prompt(current.current.settings.speaking, 'choose'))
    return () => { window.removeEventListener('pilot-notice', providerNotice); window.removeEventListener('online', connectivity); window.removeEventListener('offline', connectivity); stopEverything() }
  }, [])

  useEffect(() => {
    const timer = setInterval(async () => {
      const due = current.current.reminders.filter(item => !item.fired && new Date(item.date).getTime() <= Date.now())
      if (!due.length) return
      const reminders = current.current.reminders.map(item => due.some(d => d.id === item.id) ? { ...item, fired: true } : item)
      patch({ reminders }); await write('reminders', reminders)
      for (const item of due) { notifyReminder(item).catch(() => {}); await sayText(item.text) }
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  function stopEverything() {
    assistantToken.current++
    clearTimeout(pauseTimer.current)
    recognition.current?.(); stopListening(); stopReading(); stopSpeaking()
  }
  async function sayText(text, id = current.current.settings.speaking, speechRate = 0.8, promptKey) {
    recognition.current?.(); stopListening()
    setLine(text)
    if (!['listening', 'gettingReady', 'checkingSpeech'].includes(promptKey)) setReply(text)
    patch({ phase: 'speaking' })
    const ok = await speak(text, id, { rate: speechRate, promptKey, onMissing: () => setNotice(prompt(id, 'voiceMissing')) })
    patch({ phase: 'idle' })
    return ok
  }
  const say = (key, values) => sayText(prompt(current.current.settings.speaking, key, values), current.current.settings.speaking, 0.8, values ? undefined : key)
  async function askHelpful() {
    helpfulRef.current = true; setHelpful(true)
    await say('helpful'); await beginListening(false)
  }
  async function answerHelpful(value) {
    helpfulRef.current = false; setHelpful(false)
    event('helpful_yes_no', { category: value ? 'yes' : 'no' })
    await say('thanks'); await beginListening(false)
  }
  async function withdraw() {
    stopEverything()
    try {
      let deleted = true
      if (isPilot()) { const result = await api('delete', { confirm: true }, { timeout: 30000 }); deleted = result.deleted }
      for (const key of ['progress', 'reminders', 'sync-queue']) await write(key, [])
      for (const key of ['consented-learner', 'baseline-complete', 'welcomed', 'last-summary']) savePreference(key, null)
      navigator.serviceWorker?.controller?.postMessage('CLEAR_PRIVATE')
      await say(deleted ? 'deleted' : 'deleteQueued')
      window.dispatchEvent(new CustomEvent('pilot-withdrawn'))
    } catch { await say('offline'); setNotice(prompt(current.current.settings.speaking, 'error')) }
  }
  function navigate(screen) {
    stopEverything(); practise.current.active = false
    scanToken.current++; setPreviewMarks(null)
    helpfulRef.current = false; setHelpful(false)
    if ((screen === 'reader' || screen === 'practice') && !current.current.page) screen = 'capture'
    if (screen === 'home') { pageCanvas.current = null; releaseOCR().catch(() => {}); dispatch({ type: 'clear' }); setExplanation(''); setIndices(null) }
    else dispatch({ type: 'navigate', screen })
    if (screen === 'capture') say('camera')
  }
  async function changeLanguage(key, id) {
    const settings = { ...current.current.settings, [key]: id }
    patch({ settings }); savePreference('settings', settings)
    if (id !== 'auto') await sayText(prompt(settings.speaking, 'language', { text: language(id).native }), settings.speaking)
    if (!preference('welcomed', false)) {
      savePreference('welcomed', true); setSettingsOpen(false)
      await sayText(prompt(settings.speaking, 'privacy'), settings.speaking)
      await sayText(prompt(settings.speaking, 'greeting'), settings.speaking)
    }
  }
  async function beginListening(checkNoise = true) {
    stopEverything()
    patch({ phase: 'preparing' })
    setLine(prompt(current.current.settings.speaking, 'gettingReady'))
    if (checkNoise && !noiseChecked.current) {
      noiseChecked.current = true
      // Do not make the user wait through a separate microphone recording
      // before recognition starts. Never interrupt their current utterance.
      measureNoise().then(noisy => {
        patch({ noisy })
        if (noisy) setNotice(prompt(current.current.settings.speaking, 'noise'))
      }).catch(() => {})
    }
    const snapshot = current.current
    recognition.current = listen({
      speaking: snapshot.settings.speaking, page: snapshot.settings.page !== 'auto' ? snapshot.settings.page : snapshot.page?.language, practice: practise.current.active,
      onProcessing: () => { patch({ phase: 'processing' }); setLine(prompt(current.current.settings.speaking, 'checkingSpeech')) },
      onReady: () => { patch({ phase: 'listening' }); setLine(prompt(current.current.settings.speaking, 'listenNow')) },
      onInterim: text => {
        patch({ transcript: text, confidence: null })
        const session = practise.current
        if (session.active && !session.correcting && snapshot.page) {
          const provisional = alignReading(text, snapshot.page.words, session.index)
          setPreviewMarks({ ...session.marks, ...Object.fromEntries(provisional.map(word => [word.index, word.correct ? 'correct' : 'missed'])) })
          if (provisional.length && provisional.every(word => word.correct) && provisional[provisional.length - 1].index === snapshot.page.words.length - 1) finishListening()
        }
      },
      onResult: (text, confidence) => { clearTimeout(pauseTimer.current); setPreviewMarks(null); patch({ transcript: text, confidence }); handleSpeech(text, confidence) },
      onError: key => { setPreviewMarks(null); setNotice(prompt(snapshot.settings.speaking, key)); say(key) },
      onEnd: () => patch({ phase: 'idle' }),
      onSilence: () => {
        if (practise.current.active) helpWord()
        else say('listening')
      },
    })
  }
  async function mic() {
    if (current.current.phase === 'listening') { stopEverything(); patch({ phase: 'idle' }); return }
    if (!preference('welcomed', false)) {
      setSettingsOpen(true)
      await say('choose')
      for (const item of languages) await sayText(item.native, item.id)
      await beginListening()
    } else await beginListening()
  }
  async function handleSpeech(text, confidence) {
    const result = command(text)
    if (result.intent === 'greeting' && !practise.current.active) {
      pending.current = null
      await say('helloReply')
      pending.current = { intent: 'photo' }
      await beginListening(false)
      return
    }
    if (result.intent === 'delete') {
      helpfulRef.current = false; setHelpful(false)
      pending.current = { intent: 'eraseConfirmed', text }; setDeleteConfirm(true)
      await say('deleteConfirm'); await beginListening(false); return
    }
    if (helpfulRef.current && ['yes', 'no'].includes(result.intent)) { await answerHelpful(result.intent === 'yes'); return }
    if (practise.current.active && !['stop', 'home'].includes(result.intent)) { await processPractice(text); return }
    if (pending.current) {
      const task = pending.current; pending.current = null
      if (result.intent === 'yes') { await execute(task, task.text); return }
      if (result.intent === 'no') { setDeleteConfirm(false); await say('cancelled'); return }
    }
    // Conversation itself is harmless. Confirm only an inferred action, rather
    // than forcing every natural question through a yes/no round trip.
    if (result.intent === 'unknown') { await execute({ ...result, confidence }, text); return }
    if (needsConfirmation(confidence) && !['yes', 'no'].includes(result.intent)) {
      pending.current = { ...result, text }; failures.current++
      await say('confirm', { text })
      if (failures.current >= 2) { setChooseLine(true); setNotice(prompt(current.current.settings.speaking, 'retry')) }
      await beginListening(false); return
    }
    failures.current = 0
    if (result.intent !== 'unknown') await say('heard', { text })
    await execute(result, text)
  }
  async function execute(result, text) {
    const snapshot = current.current
    switch (result.intent) {
      case 'language': await changeLanguage(result.target, result.language); break
      case 'delete': {
        if (pending.current?.confirmedDelete) { await withdraw(); break }
        pending.current = { intent: 'eraseConfirmed', text }
        await say('deleteConfirm'); await beginListening(false); break
      }
      case 'eraseConfirmed': setDeleteConfirm(false); await withdraw(); break
      case 'photo':
        if (snapshot.screen === 'capture') setCaptureTrigger(value => value + 1)
        else navigate('capture')
        break
      case 'whole': case 'underline': case 'highlight': {
        const selected = selectScope(result.intent)
        if (snapshot.page && selected?.length) await startRead(undefined, false, selected)
        break
      }
      case 'line': {
        const selected = selectScope('line', result.line - 1)
        if (selected?.length) await startRead(undefined, false, selected)
        break
      }
      case 'explain': await explainPage(); break
      case 'practice':
        dispatch({ type: 'navigate', screen: 'practice' })
        if (snapshot.page) await startPractice()
        break
      case 'reminder': await createReminder(parseReminder(text)); break
      case 'yes': if (draftRef.current) await confirmReminder(); break
      case 'no': setDraft(null); await say('cancelled'); break
      case 'stop': stopEverything(); practise.current.active = false; await say('stopped'); break
      case 'repeat': await startRead(Math.max(0, snapshot.current)); break
      case 'slower': rate.current = Math.max(0.4, rate.current - 0.15); await startRead(Math.max(0, snapshot.current)); break
      case 'next': case 'previous': {
        const lineIndex = (snapshot.page?.words[snapshot.current]?.line || 0) + (result.intent === 'next' ? 1 : -1)
        const index = snapshot.page?.words.findIndex(word => word.line === lineIndex)
        if (index >= 0) await startRead(index)
        break
      }
      case 'home': navigate('home'); break
      case 'progress': navigate('progress'); await parentSummary(); break
      case 'help': setGuideOpen(true); await say('howToUse'); break
      default:
        const request = ++assistantToken.current
        patch({ phase: 'processing' })
        setLine(prompt(snapshot.settings.speaking, 'thinking'))
        try {
          const answer = await converse(text || '', snapshot.settings.speaking, Boolean(snapshot.page))
          if (request !== assistantToken.current) return
          if (answer.available) {
            await sayText(answer.reply)
            if (answer.intent !== 'unknown') {
              if (needsConfirmation(result.confidence)) {
                pending.current = { intent: answer.intent, text }
                await say('confirm', { text }); await beginListening(false)
              } else await execute({ intent: answer.intent }, text)
            }
          } else await say('assistantUnavailable')
        } catch (error) { if (request === assistantToken.current) await say(['limit', 'disabled'].includes(error.code) ? error.code : 'assistantUnavailable') }
    }
  }
  async function loadDemo(demo) {
    stopEverything(); practise.current.active = false
    const target = current.current.screen === 'practice' ? 'practice' : 'reader'
    const page = await renderPage(demo)
    pageCanvas.current = page.canvas
    delete page.canvas
    dispatch({ type: 'page', page }); patch({ screen: target })
    setIndices(null); setScope('whole'); setExplanation(''); setMarks({}); setStarted(false); setFinished(false)
    await say('chooseReading')
    await beginListening(false)
  }
  async function onCapture(canvas) {
    if (current.current.phase === 'ocr') return
    patch({ phase: 'ocr' }); setOcrProgress(0)
    const token = ++scanToken.current
    event('photo_captured')
    try {
      const page = await recognize(canvas, current.current.settings.page, setOcrProgress)
      if (token !== scanToken.current) return
      event('ocr_confidence', { value: Math.round(page.confidence) })
      pageCanvas.current = canvas
      dispatch({ type: 'page', page }); setIndices(null); setScope('whole'); setExplanation('')
      setMarks({}); setStarted(false); setFinished(false); practise.current.active = false
      await say('chooseReading'); await beginListening(false)
    } catch (error) { if (token !== scanToken.current) return; patch({ phase: 'idle' }); await say(error.message === 'unclear' ? 'unclear' : 'error'); setNotice('OCR needs an internet connection on first use. You can always try a demo.') }
  }
  function selectScope(value, lineIndex) {
    const page = current.current.page
    if (!page) { navigate('reader'); return [] }
    setScope(value)
    if (value !== 'line') event('scope_used', { category: value })
    let selected
    if (value === 'whole') selected = page.words.map(word => word.index)
    else if (value === 'line') selected = page.words.filter(word => word.line === lineIndex).map(word => word.index)
    else if (page.kind !== 'capture') selected = page.words.filter(word => word.line === page[value === 'underline' ? 'underlined' : 'highlighted']).map(word => word.index)
    else selected = detectScope(pageCanvas.current, page.words, value)
    if (!selected.length) { setChooseLine(true); say('scope'); return [] }
    setChooseLine(false); setIndices(selected)
    return selected
  }
  async function startRead(from, single = false, selection) {
    const snapshot = current.current
    if (!snapshot.page) { navigate('reader'); return }
    stopEverything(); practise.current.active = false
    let chosen = selection || indices || snapshot.page.words.map(word => word.index)
    if (from != null) chosen = single ? [from] : chosen.filter(index => index >= from)
    patch({ phase: 'reading', screen: 'reader' })
    const done = await readAloud(snapshot.page, chosen, {
      rate: rate.current, language: snapshot.settings.page !== 'auto' ? snapshot.settings.page : null,
      onWord: current => patch({ current }),
      onText: setLine,
      onMissing: () => setNotice(prompt(snapshot.settings.speaking, 'voiceMissing')),
    })
    patch({ phase: 'idle' })
    if (done && !single) { await say('done'); await askHelpful() }
  }
  async function explainPage() {
    if (!current.current.page) { navigate('reader'); return }
    stopEverything()
    event('explain_requested')
    const id = current.current.settings.explanation
    const text = await explain(current.current.page, id)
    setExplanation(text); patch({ screen: 'reader' })
    await sayText(text, id)
    await askHelpful()
  }
  async function startPractice() {
    if (!current.current.page) { navigate('capture'); return }
    stopEverything()
    setPreviewMarks(null)
    practise.current = { active: true, index: 0, marks: {}, tries: 0, errors: [], correcting: false }
    setMarks({}); setStarted(true); setFinished(false); patch({ current: 0, screen: 'practice' })
    await say('readingHint'); await beginListening(false)
  }
  async function processPractice(text) {
    const session = practise.current, page = current.current.page
    if (!session.active || !page) return
    if (session.correcting) {
      const retry = alignReading(text, [page.words[session.index]])
      if (retry.some(item => item.correct)) {
        session.errors.shift(); session.tries = 0
        await advancePractice()
      } else await helpWord()
      return
    }
    const aligned = alignReading(text, page.words, session.index)
    if (!aligned.length) { await say('retry'); if (session.active) await beginListening(false); return }
    for (const item of aligned) {
      session.marks[item.index] = item.correct ? 'correct' : 'missed'
      if (!item.correct && !session.errors.includes(item.index)) session.errors.push(item.index)
    }
    session.index = aligned[aligned.length - 1].index + 1
    session.tries = 0
    setMarks({ ...session.marks }); patch({ current: session.index })
    if (session.finishRequested) { await finishPractice(true); return }
    await advancePractice()
  }
  async function advancePractice() {
    const session = practise.current
    if (!session.active) return
    if (!session.correcting && session.index < current.current.page.words.length) {
      await beginListening(false); return
    }
    session.correcting = true
    if (!session.errors.length) { await finishPractice(true); return }
    session.index = session.errors[0]
    patch({ current: session.index })
    await helpWord()
  }
  async function helpWord() {
    clearTimeout(pauseTimer.current)
    const session = practise.current, page = current.current.page
    if (!session.active || !page?.words[session.index]) return
    recognition.current?.()
    session.marks[session.index] = 'missed'; setMarks({ ...session.marks })
    if (!session.errors.includes(session.index)) session.errors.push(session.index)
    await say('gentle')
    await sayText(page.words[session.index].text, current.current.settings.page !== 'auto' ? current.current.settings.page : page.language, 0.55)
    session.tries++
    if (!session.active) return
    if (session.tries >= 2) {
      if (session.correcting) session.errors.shift()
      else session.index++
      session.tries = 0; patch({ current: session.index })
      await advancePractice()
    } else await beginListening(false)
  }
  async function finishPractice(force = false) {
    if (!practise.current.active) return
    if (force !== true && ['listening', 'processing'].includes(current.current.phase)) {
      practise.current.finishRequested = true
      finishListening()
      return
    }
    stopEverything(); practise.current.active = false; setFinished(true)
    const result = practiceResult(current.current.page, practise.current.marks)
    const level = result.score >= 90 ? 'paragraph' : result.score >= 65 ? 'words' : 'starting'
    enqueue('result', { ...result, kind: 'practice', level })
    event('practice_completed', { value: result.score })
    const records = [...current.current.records, result]
    patch({ records, phase: 'idle' })
    if (!await write('progress', records)) setNotice('Storage unavailable. This result lasts only while the app is open.')
    await say('praise', result)
    await askHelpful()
  }
  async function createReminder(value) {
    navigate('reminders'); setDraft(value)
    if (value.date) { await say('reminder', { text: value.text, date: new Date(value.date).toLocaleString(language(current.current.settings.speaking).locale) }); await beginListening(false) }
    else await say('date')
  }
  async function confirmReminder() {
    const value = draftRef.current
    if (!value?.date || new Date(value.date) <= new Date()) { await say('date'); return }
    const reminders = [...current.current.reminders, { ...value, id: crypto.randomUUID(), fired: false }]
    if (await write('reminders', reminders)) {
      patch({ reminders }); setDraft(null); await say('saved')
      enqueue('reminder', { ...reminders[reminders.length - 1], date: new Date(value.date).toISOString() })
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {})
      await askHelpful()
    } else { await say('error'); setNotice('Your reminder could not be saved. Please enable device storage.') }
  }
  async function deleteReminder(id) {
    const reminders = current.current.reminders.filter(item => item.id !== id)
    if (await write('reminders', reminders)) patch({ reminders })
    else say('error')
  }
  async function parentSummary() {
    await say('summary', weeklyProgress(current.current.records))
  }

  return <div className="min-h-screen overflow-x-hidden bg-paper font-sans text-ink">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-59 flex-col border-r border-[#e1e3d7] bg-[#f0f1e9] lg:flex">
      <a href="#home" onClick={event => { event.preventDefault(); navigate('home') }} className="flex min-h-26 items-center gap-3 px-6 focus-visible:ring-2"><span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-accent text-white"><Icon name="book" className="h-6 w-6" /></span><span><span className="block text-lg font-semibold leading-6 tracking-tight">Chadivi<br />Vinipinchu<span className="text-accent">.</span></span></span></a>
      <div className="mx-6 mb-7 border-t border-[#dfe2d4] pt-4 text-xs tracking-wide text-muted">A listening friend. A learning companion.</div>
      <nav className="space-y-2 px-4" aria-label="Main navigation">{navigation.map(([id, icon, label]) => <button key={id} onClick={() => navigate(id)} aria-current={state.screen === id || (id === 'reader' && state.screen === 'capture') ? 'page' : undefined} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent ${state.screen === id || (id === 'reader' && state.screen === 'capture') ? 'bg-[#e2e7d8] text-[#42563b]' : 'text-[#65705f] hover:bg-[#e8ebdf]'}`}><Icon name={icon} className="h-5 w-5" />{label}{id === 'home' && state.screen === id && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#657e4d]" />}</button>)}</nav>
      <div className="mx-6 mt-auto mb-6"><div className="rounded-xl border border-[#dce1d1] bg-[#e9eddf] p-4"><Icon name="heart" className="mb-3 h-5 w-5 text-[#70815a]" /><p className="text-sm font-medium leading-6">For every age.<br />For every new beginning.</p><p className="mt-2 text-xs leading-5 text-[#66715d]">Made for India.<br />In the language of home.</p></div><button onClick={() => { setSettingsOpen(true); say('choose') }} className="mt-4 flex min-h-11 items-center gap-2 text-sm text-muted focus-visible:ring-2"><Icon name="help" className="h-4 w-4" />Need a little help?</button><div className="mt-3 flex items-center gap-2 text-xs text-muted"><span className="h-1.5 w-1.5 rounded-full bg-[#79945a]" />No login. Just you and your voice.</div></div>
    </aside>
    <div className="min-w-0 lg:ml-59">
      <header className="flex min-h-21 items-center justify-between gap-3 border-b border-[#e4e5dc] px-5 md:px-10">
        <div className="flex items-center gap-2 text-sm text-muted"><Icon name="sun" className="h-5 w-5 text-[#a89055]" /><span className="hidden sm:inline">A good day to learn something new.</span><span className="text-base font-semibold text-ink sm:hidden">Chadivi Vinipinchu<span className="text-accent">.</span></span></div>
        <div className="flex items-center gap-4"><span className="hidden items-center gap-1.5 text-xs text-muted xl:flex"><Icon name="shield" className="h-4 w-4 text-[#72845c]" />Private by nature</span><button onClick={() => setSettingsOpen(value => !value)} aria-expanded={settingsOpen} aria-label="Change language settings" className="flex min-h-11 items-center gap-2 rounded-full border border-[#d9ddcf] bg-[#fbfbf7] px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-accent"><Icon name="globe" className="h-4 w-4 text-muted" />{language(state.settings.speaking).native}<Icon name="down" className="h-3 w-3 text-muted" /></button></div>
      </header>
      <main id="main" className="mx-auto max-w-310 px-5 pb-29 pt-7 md:px-10 md:pt-9 lg:pb-8">
        <SpeechFeedback locale={state.settings.speaking} transcript={state.transcript} reply={reply || line} phase={state.phase} confidence={state.confidence} />
        {settingsOpen && <LanguageSettings settings={state.settings} onChange={changeLanguage} onClose={() => setSettingsOpen(false)} />}
        <button onClick={() => setGuideOpen(value => !value)} aria-expanded={guideOpen} className="mb-4 flex min-h-11 items-center gap-2 rounded-full border border-[#cdd8c2] bg-white px-4 text-sm focus-visible:ring-2"><Icon name="help" className="h-4 w-4" />{prompt(state.settings.speaking, 'guideTitle')}</button>
        {guideOpen && <UsageGuide locale={state.settings.speaking} onClose={() => { stopEverything(); patch({ phase: 'idle' }); setGuideOpen(false) }} onHear={() => sayText(['howToUse', 'photoStep', 'listenStep', 'helpStep'].map(key => prompt(state.settings.speaking, key)).join(' '))} />}
        {!online && <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">{prompt(state.settings.speaking, 'offline')}</div>}
        {notice && <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#d8ddcc] bg-[#eff1e8] px-4 py-2 text-sm leading-6"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss notice" className="flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:ring-2"><Icon name="close" className="h-4 w-4" /></button></div>}
        {helpful && <HelpfulPrompt text={prompt(state.settings.speaking, 'helpful')} onAnswer={answerHelpful} />}
        {deleteConfirm && <section className="mb-5 rounded-2xl border border-[#ddbca1] bg-[#fcf1e7] p-5"><p className="text-lg leading-8">{prompt(state.settings.speaking, 'deleteConfirm')}</p><div className="mt-4 flex flex-wrap gap-3"><button onClick={() => { pending.current = null; setDeleteConfirm(false); withdraw() }} className="min-h-12 rounded-full bg-[#a34d2d] px-6 text-white focus-visible:ring-2">Yes, delete my data</button><button onClick={() => { pending.current = null; setDeleteConfirm(false); say('cancelled') }} className="min-h-12 rounded-full border border-[#c8ad95] px-6 focus-visible:ring-2">No, keep my data</button></div></section>}
        {state.screen === 'home' && <Home state={state} onMic={mic} onRelease={() => { finishListening(); patch({ phase: 'idle' }) }} onNavigate={navigate} onDemo={loadDemo} onHelp={() => setGuideOpen(true)} line={line} />}
        {state.screen === 'capture' && <Capture locale={state.settings.speaking} pageLanguage={state.settings.page} onPageLanguage={id => changeLanguage('page', id)} onCapture={onCapture} onDemo={loadDemo} say={say} busy={state.phase === 'ocr'} progress={ocrProgress} trigger={captureTrigger} />}
        {state.screen === 'reader' && <Reader state={state} onCapture={() => navigate('capture')} onRead={startRead} onStop={() => { stopEverything(); patch({ phase: 'idle' }) }} onExplain={explainPage} onPractice={startPractice} onScope={selectScope} scope={scope} chooseLine={chooseLine} onDemo={loadDemo} explanation={explanation} onDelete={() => navigate('home')} />}
        {state.screen === 'practice' && <Practice state={state} marks={previewMarks || marks} provisional={Boolean(previewMarks)} onStart={startPractice} onDemo={loadDemo} onFinish={finishPractice} started={started} finished={finished} onMic={() => state.phase === 'listening' ? finishListening() : beginListening(false)} onWord={index => sayText(state.page.words[index].text, state.page.language)} />}
        {state.screen === 'reminders' && <Reminders reminders={state.reminders} draft={draft} onDraft={setDraft} onConfirm={confirmReminder} onCancel={() => { setDraft(null); say('cancelled') }} onCreate={createReminder} onDelete={deleteReminder} />}
        {state.screen === 'progress' && <Progress records={state.records} onSummary={parentSummary} onPractice={() => navigate('practice')} />}
        {state.screen !== 'home' && <div className="sticky bottom-23 z-20 mt-7 flex min-w-0 items-center gap-3 rounded-2xl border border-[#dfe3d5] bg-white/95 p-3 shadow-sm backdrop-blur lg:bottom-4"><button onClick={mic} aria-label={state.phase === 'listening' ? 'Stop listening' : 'Speak a command'} aria-pressed={state.phase === 'listening'} className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-accent text-white focus-visible:ring-2"><Icon name={state.phase === 'listening' ? 'pause' : 'mic'} className="h-6 w-6" /></button><div className="min-w-0 flex-1"><TranscriptLine text={line} language={state.settings.speaking} confidence={state.confidence} /></div></div>}
        <footer className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted"><span>చదివి వినిపించు · Read it to me</span><span className="h-1 w-1 rounded-full bg-[#b9c0ad]" /><span>Built around your voice. Designed around you.</span><button onClick={async () => { helpfulRef.current = false; setHelpful(false); setDeleteConfirm(true); pending.current = { intent: 'eraseConfirmed' }; await say('deleteConfirm'); await beginListening(false) }} className="min-h-11 underline underline-offset-4 focus-visible:ring-2">Withdraw consent & delete my data</button></footer>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-[#dce1d1] bg-[#f7f8f1] px-2 pb-[env(safe-area-inset-bottom,8px)] lg:hidden" aria-label="Mobile navigation">{navigation.map(([id, icon, label]) => <button key={id} aria-label={label} aria-current={state.screen === id ? 'page' : undefined} onClick={() => navigate(id)} className={`flex min-h-19 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-xs focus-visible:ring-2 ${state.screen === id ? 'text-accent' : 'text-[#5e6d56]'}`}><Icon name={icon} className="h-5 w-5" />{id === 'home' ? 'Home' : id === 'reader' ? 'Read' : id === 'practice' ? 'Practice' : id === 'reminders' ? 'Reminders' : 'Progress'}</button>)}</nav>
    </div>
  </div>
}
