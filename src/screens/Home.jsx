import { prompt } from '../config/languages'
import Icon from '../components/Icon'
import MicButton from '../components/MicButton'
import DemoPicker from '../components/DemoPicker'
import TranscriptLine from '../components/TranscriptLine'

export function ReadingIllustration() {
  return <svg viewBox="0 0 420 255" className="mx-auto h-48 w-full max-w-90" role="img" aria-label="An open storybook, a growing plant, and a warm sun">
    <circle cx="304" cy="61" r="29" fill="#e9c778"/><g stroke="#d3b264" strokeWidth="2" strokeLinecap="round"><path d="M304 18v-8m0 102v-8m43-43h8m-102 0h8m74-31 6-6m-73 73 6-6m60 0 6 6m-72-73 6 6"/></g>
    <path d="M30 232c85-30 249-30 359-4" fill="none" stroke="#d3dac6" strokeWidth="2"/>
    <path d="M79 217v-68m0 47c-35-3-44-18-43-38 27-1 44 13 43 38m1-25c-3-28 8-42 28-48 10 21-2 41-28 48" fill="#a8b68e"/>
    <path d="m58 214 5 26h34l6-26" fill="#d0ac89"/>
    <path d="m108 126 88 6 82-24 65 94-117 33-118-20z" fill="#788965"/>
    <path d="M114 116c39-6 73-3 103 19 27-28 58-34 83-31l32 91c-39-4-73 5-105 31-35-20-69-25-111-19z" fill="#fffdf2" stroke="#a4af8c" strokeWidth="2"/>
    <path d="m217 135 10 91M130 137c29-2 52 2 72 15m-68 4c29-2 50 3 71 14m-66 6c28-1 48 5 67 16" fill="none" stroke="#c3c7ad" strokeWidth="3" strokeLinecap="round"/>
    <path d="M238 144c18-10 33-14 53-13m-49 28c17-9 36-13 55-12m-48 27c17-10 35-13 53-12m-46 26c17-8 33-11 51-10" fill="none" stroke="#c3c7ad" strokeWidth="3" strokeLinecap="round"/>
    <path d="m212 141 11 64 8-11 10 7-13-64" fill="#d28a62"/>
    <path d="m145 76 8-8 8 8m-16 0 8-2 8 2m-38-23 7-6 7 6" fill="none" stroke="#889a74" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="355" cy="145" r="3" fill="#bdc9a8"/><circle cx="58" cy="111" r="3" fill="#bdc9a8"/>
  </svg>
}
export default function Home({ state, onMic, onRelease, onNavigate, onDemo, onHelp, line }) {
  return <div className="space-y-7">
    <section>
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#737d62]"><span className="h-1.5 w-1.5 rounded-full bg-[#8a9a6d]" />YOUR EVERYDAY READING COMPANION</div>
      <h1 className="text-[34px] font-medium leading-tight tracking-[-1.4px] text-ink md:text-[43px]">Every page has a voice<span className="text-accent">.</span></h1>
      <p className="mt-3 text-base leading-7 text-muted">Read it. Understand it. Make it yours. <span className="hidden md:inline">Just by speaking.</span></p>
    </section>
    <section className="rounded-2xl border border-[#d5dfc9] bg-[#eaf0e1] p-5 md:p-6" aria-label="Scan your printed page">
      <p lang={state.settings.speaking} className="mb-4 text-lg leading-8">{prompt(state.settings.speaking, 'scanFlow')}</p>
      <button onClick={() => onNavigate('capture')} className="flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-accent px-5 text-xl font-semibold text-white focus-visible:ring-2 focus-visible:ring-offset-2"><Icon name="camera" className="h-7 w-7" />{prompt(state.settings.speaking, 'scanPage')}</button>
    </section>
    <section className="grid gap-5 lg:grid-cols-[1.24fr_1fr]" aria-label="Start reading">
      <div className="flex min-h-87 flex-col items-center justify-between rounded-[22px] border border-[#e1e2d8] bg-white px-5 pb-5 pt-6">
        <span className="flex items-center gap-2 rounded-full bg-[#f4f5ef] px-3 py-1.5 text-xs font-medium text-[#5e6e52]"><span className={`h-1.5 w-1.5 rounded-full ${state.phase === 'listening' ? 'bg-accent motion-safe:animate-pulse' : 'bg-[#728659]'}`} />{state.phase === 'listening' ? 'Listening to you' : state.phase === 'speaking' ? 'Speaking to you' : 'A little help. A lot of possibility.'}</span>
        <div className="my-7"><MicButton listening={state.phase === 'listening'} onClick={onMic} noisy={state.noisy} onRelease={onRelease} /></div>
        <div className="w-full text-center"><h2 className="text-xl font-semibold tracking-tight">{state.noisy ? 'Hold the mic. Speak closer.' : state.phase === 'listening' ? prompt(state.settings.speaking, 'listenNow') : prompt(state.settings.speaking, 'howToUse')}</h2><p className="mt-2 text-sm text-muted">Try saying <span className="font-medium text-[#4d5b50]">“Take a photo”</span></p>
          <div className="mt-5 border-t border-[#edeee7] pt-4 text-left"><TranscriptLine text={line} language={state.settings.speaking} confidence={state.confidence} /></div>
        </div>
      </div>
      <div className="relative flex flex-col justify-between overflow-hidden rounded-[22px] bg-[#edf0e5] px-6 pb-6 pt-5">
        <div className="flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-[#63744f]"><Icon name="leaf" className="h-4 w-4" />A WORLD BEYOND WORDS</div>
        <ReadingIllustration />
        <div className="mt-1"><h2 className="text-[23px] font-medium leading-[1.35] tracking-tight text-[#3b503d]">A textbook. A bank letter.<br />A little more independence.</h2><p className="mt-3 max-w-75 text-sm leading-6 text-[#65715e]">Point your camera at any printed page.<br className="hidden xl:block" /> We’ll take it from there, together.</p></div>
      </div>
    </section>
    <section className="grid gap-3 sm:grid-cols-3" aria-label="What would you like to do?">
      {[['camera', prompt(state.settings.speaking, 'readForMe'), 'Listen, word by word', 'capture', 'bg-[#f5e9df] text-[#ab6342]'], ['mic', prompt(state.settings.speaking, 'practiceTogether'), 'A little practice, every day', 'practice', 'bg-[#eaf0e6] text-[#637950]'], ['bell', 'Remember for me', 'One less thing to remember', 'reminders', 'bg-[#f5efdc] text-[#947629]']].map(([icon, title, description, screen, color]) => <button key={screen} onClick={() => onNavigate(screen)} className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#e1e2d8] bg-white p-4 text-left transition-colors hover:border-[#b4bea8] focus-visible:ring-2 focus-visible:ring-accent"><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}><Icon name={icon} className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs leading-5 text-muted">{description}</span></span><Icon name="chevron" className="hidden h-4 w-4 text-muted xl:block" /></button>)}
    </section>
    <DemoPicker onSelect={onDemo} />
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#e2e3d9] pt-5 text-sm text-muted md:flex-row"><span className="flex items-center gap-2"><Icon name="shield" className="h-4 w-4 text-[#6d8157]" />Your pages are private. Your progress stays with you.</span><button onClick={onHelp} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:text-ink focus-visible:ring-2">New here? Let’s get started <Icon name="arrow" className="h-4 w-4" /></button></div>
  </div>
}
