import PageViewer from '../components/PageViewer'
import DemoPicker from '../components/DemoPicker'
import Icon from '../components/Icon'
import { language, prompt } from '../config/languages'
export default function Practice({ state, marks, provisional, onStart, onDemo, onFinish, started, finished, onMic, onWord }) {
  if (!state.page) return <div className="space-y-7"><div><p className="text-xs tracking-widest text-muted">SMALL STEPS. GROWING CONFIDENCE.</p><h1 className="mt-3 text-3xl font-medium">Let’s read together.</h1><p className="mt-3 text-base text-muted">Choose a page, then read aloud. I’m here to help.</p></div><DemoPicker onSelect={onDemo} /></div>
  const correct = Object.values(marks).filter(mark => mark === 'correct').length
  const t = key => prompt(state.settings.speaking, key)
  const processing = ['processing', 'preparing', 'speaking'].includes(state.phase)
  return <div className="space-y-6"><div><p className="text-xs tracking-widest text-muted">NO HURRY. NO JUDGEMENT.</p><h1 className="mt-3 text-3xl font-medium">Your voice. Your little victory.</h1><p className="mt-3 text-base text-muted">Read aloud. We’ll work through tricky words together.</p></div>
    <div className="grid items-start gap-6 md:grid-cols-2"><PageViewer page={state.page} current={state.current} marks={marks} onWord={onWord} /><section className="space-y-5 rounded-2xl border border-[#e1e2d8] bg-white p-6"><span className="inline-flex rounded-full bg-[#edf0e6] px-3 py-1 text-sm text-[#536849]">{finished ? 'Beautiful effort!' : started ? 'I’m right here with you' : 'Ready when you are'}</span><h2 className="text-2xl font-medium">{finished ? `${correct} of ${state.page.words.length} words` : state.current >= 0 ? state.page.words[state.current]?.text : 'One word at a time.'}</h2><div className="h-2 overflow-hidden rounded-full bg-[#ecefe4]"><div className="h-full rounded-full bg-[#819266] transition-all" style={{ width: `${Object.keys(marks).length / state.page.words.length * 100}%` }} /></div><p className="text-sm text-muted">{correct} correct · {Object.values(marks).filter(mark => mark === 'missed').length} to practise</p>
      <p lang={state.settings.speaking} className="text-lg leading-8">{t('readingHint')}</p>
      {provisional && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm leading-7 text-amber-950">{t('livePreview')}</p>}
      <p className="text-sm text-muted">Listening language: {language(state.settings.page !== 'auto' ? state.settings.page : state.page.language).native}. Change the page language if detection is wrong.</p>
      <button disabled={processing} onClick={started && !finished ? onMic : onStart} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-accent px-5 text-white disabled:bg-[#998e81] focus-visible:ring-2"><Icon name="mic" />{state.phase === 'processing' ? t('checkingSpeech') : finished ? 'Try once more' : started ? state.phase === 'listening' ? t('finishSpeech') : 'Continue reading' : t('evaluateReading')}</button>
      {started && !finished && <button onClick={onFinish} className="min-h-11 w-full rounded-full border border-[#d8ddcf] text-sm focus-visible:ring-2">Finish and save this practice</button>}
      <div className="space-y-3 border-t border-[#e6e8df] pt-5">{[['bg-yellow-300', 'Yellow · Your next word'], ['bg-green-500', 'Green · You read it!'], ['bg-orange-400', 'Orange · Let’s try together']].map(([color, text]) => <p key={text} className="flex items-center gap-3 text-sm text-muted"><span className={`h-3 w-3 rounded ${color}`} />{text}</p>)}</div><p className="text-sm leading-6 text-muted">Different accents are welcome. We listen for the word, not a perfect accent.</p>
    </section></div>
  </div>
}
