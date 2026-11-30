'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { languages, prompt } from '../config/languages'
import { setProviderMode } from '../config/settings'
import { api } from '../providers/client'
import { preference, savePreference, write, setStorageProfile } from '../utils/storage'
import { event, sync } from '../utils/analytics'
import { speak, stopSpeaking } from '../voice/speak'
import { listen } from '../voice/listen'
import { command } from '../voice/commands'
import Onboarding from '../screens/Onboarding'
import Consent from '../screens/Consent'
import Baseline from '../screens/Baseline'
import Icon from './Icon'
import LanguageWelcome from '../screens/LanguageWelcome'

const ReadingApp = dynamic(() => import('../App'), { ssr: false, loading: () => <div className="min-h-screen bg-paper p-10 text-lg text-ink">Opening your reading companion…</div> })
export default function PilotApplication() {
  const [stage, setStage] = useState('language'), [locale, setLocale] = useState('te'), [group, setGroup] = useState(null)
  const [line, setLine] = useState(prompt('te', 'welcome')), [error, setError] = useState(''), [busy, setBusy] = useState(false), [listening, setListening] = useState(false)
  const [details, setDetails] = useState({ displayName: '', guardianName: '', ageBand: 'under-13', approval: '' })
  const [mode, setMode] = useState('pilot'), [user, setUser] = useState(null)
  const recognition = useRef(null), agreeRef = useRef(null)
  const destination = useRef('onboarding')
  agreeRef.current = agree
  useEffect(() => {
    const chosen = preference('settings', { speaking: 'te' }).speaking
    setLocale(['te', 'hi', 'en'].includes(chosen) ? chosen : 'te')
    if (preference('fluent-language', null)) setStage('onboarding')
    api('session').then(data => {
      if (data.user?.role === 'learner') {
        setStorageProfile(data.user.id)
        destination.current = data.baseline || preference('baseline-skipped', null) === data.user.id ? 'app' : 'baseline'
        setUser(data.user); setProviderMode('pilot')
        if (preference('fluent-language', null)) setStage(destination.current)
        savePreference('consented-learner', data.user.id)
      } else {
        savePreference('consented-learner', null)
      }
    }).catch(() => {
      // Offline access is only to an already-consented local device profile.
      if (!navigator.onLine && preference('consented-learner', null) && preference('baseline-complete', false)) {
        setStorageProfile(preference('consented-learner', null))
        destination.current = 'app'
        setProviderMode('pilot'); setStage(preference('fluent-language', null) ? 'app' : 'language'); setUser({ name: 'Offline learner' })
      }
    })
    navigator.serviceWorker?.register('/sw.js').catch(() => {})
    const connected = () => sync()
    const withdrawn = () => { setProviderMode('demo'); setStage('onboarding'); setUser(null) }
    window.addEventListener('online', connected); window.addEventListener('pilot-withdrawn', withdrawn)
    return () => { recognition.current?.(); stopSpeaking(); window.removeEventListener('online', connected); window.removeEventListener('pilot-withdrawn', withdrawn) }
  }, [])
  async function say(key, values) {
    const text = prompt(locale, key, values)
    setLine(text)
    await speak(text, locale, { promptKey: values ? undefined : key })
  }
  async function join() {
    setBusy(true); setError('')
    try {
      const data = await api('group', {})
      setGroup(data.group); setStage('consent')
      await say('consentIntro'); await say('consentText'); await say('consentAsk')
    } catch (error) { setError(prompt(locale, error.code || 'error')); await say(error.code || 'error') }
    finally { setBusy(false) }
  }
  async function mic() {
    if (busy) return
    if (stage === 'onboarding') { await say('welcome'); await join(); return }
    if (listening) { recognition.current?.(); setListening(false); return }
    recognition.current?.()
    await say('consentAsk')
    setListening(true)
    recognition.current = listen({
      speaking: locale, onInterim: setLine,
      onResult: async text => {
        setListening(false)
        if (stage === 'consent') {
          if (command(text).intent === 'yes') await agreeRef.current()
          else await say('cancelled')
        }
      },
      onError: key => { setListening(false); setError(prompt(locale, key)) },
      onEnd: () => setListening(false), onSilence: () => { setListening(false); say('listening') },
    })
  }
  async function agree() {
    setError('')
    if (!details.displayName.trim() || !details.guardianName.trim() || (details.ageBand !== '18+' && (!group.legalReady || !details.approval.trim()))) { setError(prompt(locale, 'guardianBlocked')); return }
    setBusy(true); recognition.current?.()
    try {
      const data = await api('enroll', { ...details, language: locale, agreed: true })
      setStorageProfile(data.learner.id)
      setUser({ name: details.displayName, id: data.learner.id }); setProviderMode('pilot')
      savePreference('consented-learner', data.learner.id); savePreference('welcomed', true)
      savePreference('settings', { speaking: locale, page: 'auto', explanation: locale })
      await write('progress', []); await write('reminders', []); await write('sync-queue', [])
      setStage('baseline')
    } catch (error) { setError(prompt(locale, error.code || 'error')); await say(error.code || 'error') }
    finally { setBusy(false) }
  }
  function demo() {
    recognition.current?.(); stopSpeaking()
    setStorageProfile('demo')
    setProviderMode('demo'); setMode('demo'); setStage('app')
    savePreference('welcomed', true)
    savePreference('settings', { speaking: locale, page: 'auto', explanation: locale })
  }
  function chooseLanguage(id) {
    recognition.current?.(); stopSpeaking()
    setLocale(id)
    savePreference('fluent-language', id)
    savePreference('settings', { speaking: id, page: 'auto', explanation: id })
    setLine(prompt(id, 'howToUse'))
    setStage(destination.current)
  }
  if (stage === 'language') return <LanguageWelcome onChoose={chooseLanguage} />
  if (stage === 'app') return <><div className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b px-4 py-2 text-center text-xs ${mode === 'demo' ? 'border-[#d8d0b5] bg-[#f6efdc] text-[#795e2d]' : 'border-[#d2ddc4] bg-[#e9efdf] text-[#4d633f]'}`}><span>{mode === 'demo' ? 'DEMO MODE · No pilot analytics or cloud uploads' : `YOUR READING SPACE · ${user?.name || 'Your learning companion'}`}</span><button onClick={() => { stopSpeaking(); setProviderMode('demo'); setMode('pilot'); setStage('onboarding') }} className="min-h-11 underline underline-offset-4 focus-visible:ring-2">{mode === 'demo' ? 'Get started' : 'Privacy settings'}</button><Link href="/dashboard" className="flex min-h-11 items-center gap-1 underline underline-offset-4 focus-visible:ring-2">Volunteer dashboard<Icon name="arrow" className="h-3 w-3" /></Link></div><ReadingApp /></>
  return <div className="min-h-screen overflow-x-hidden bg-paper font-sans text-ink"><header className="mx-auto flex min-h-24 max-w-285 items-center justify-between gap-3 border-b border-[#dfe3d6] px-5 md:px-10"><Link href="/" className="flex items-center gap-3 focus-visible:ring-2"><span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-accent text-white"><Icon name="book" className="h-6 w-6" /></span><span className="text-base font-semibold leading-5 tracking-tight">Chadivi<br />Vinipinchu<span className="text-accent">.</span></span></Link><div className="flex items-center gap-4"><Link href="/dashboard" className="hidden min-h-11 items-center gap-2 text-sm text-muted sm:flex">For volunteers<Icon name="arrow" className="h-4 w-4" /></Link><label className="flex items-center gap-2 rounded-full border border-[#d3dcc5] bg-white px-3"><Icon name="globe" className="h-4 w-4 text-muted" /><select aria-label="Your speaking language" value={locale} onChange={e => { setLocale(e.target.value); setLine(prompt(e.target.value, 'welcome')) }} className="min-h-11 max-w-32 rounded-full bg-transparent pr-1 text-sm focus-visible:ring-2">{languages.map(item => <option key={item.id} value={item.id}>{item.native}</option>)}</select></label></div></header>
    <main className="mx-auto max-w-265 px-5 py-8 md:px-10 md:py-10"><div className="mb-8 flex flex-wrap items-center gap-3 text-xs font-medium text-muted">{[['onboarding', '01', 'Welcome'], ['consent', '02', 'Your choice'], ['baseline', '03', 'Your starting point']].map(([key, number, title], index) => <div key={key} className="flex items-center gap-3"><span className={`flex h-7 w-7 items-center justify-center rounded-full ${stage === key ? 'bg-[#dfe8d3] text-[#3e5735]' : 'border border-[#d8dfcf] text-muted'}`}>{number}</span><span className={stage === key ? 'text-ink' : 'text-muted'}>{title}</span>{index < 2 && <span className="hidden h-px w-9 bg-[#d9dfcf] sm:block" />}</div>)}</div>
      {error && <div role="alert" className="mb-5 rounded-xl border border-[#dbbe9d] bg-[#faf0e5] p-4 text-base leading-8 text-[#774522]">{error}</div>}
      {stage === 'onboarding' && <Onboarding onContinue={() => join()} onDemo={demo} onMic={mic} listening={listening} busy={busy} line={line} locale={locale} />}
      {stage === 'consent' && <Consent locale={locale} group={group} details={details} onChange={(key, value) => setDetails(old => ({ ...old, [key]: value }))} onRead={async () => { await say('consentText'); await say('consentAsk') }} onMic={mic} onAgree={agree} onBack={() => { recognition.current?.(); setStage('onboarding') }} busy={busy} line={line} />}
      {stage === 'baseline' && <Baseline locale={locale} onSay={say} onSkip={() => { savePreference('baseline-skipped', user?.id); setStage('app') }} onComplete={() => { savePreference('baseline-complete', true); event('session_start'); sync(); setStage('app') }} />}
      <footer className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#dfe3d6] pt-6 text-sm text-muted sm:flex-row"><span className="flex items-center gap-2"><Icon name="shield" className="h-4 w-4 text-[#70865a]" />Your voice matters. Your choice comes first.</span><span className="text-xs">చదివి వినిపించు · Read it to me</span></footer>
    </main>
  </div>
}
