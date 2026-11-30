import { prompt } from '../config/languages'
import Icon from './Icon'
export default function SpeechFeedback({ locale, transcript, reply, phase, confidence }) {
  const t = key => prompt(locale, key)
  return <section lang={locale} className="mb-5 grid gap-3 md:grid-cols-2" aria-label={t('youSaid')}>
    <div className="min-w-0 rounded-2xl border-2 border-[#b2c79e] bg-white p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-[#526d40]"><Icon name="mic" className="h-4 w-4" />{t('youSaid')}</h2>
      <p role="status" aria-live="polite" className="mt-3 min-h-16 break-words text-2xl leading-10 text-ink">{transcript || t('waitingSpeech')}</p>
      <p className="mt-2 text-sm text-muted">{t(phase === 'processing' ? 'checkingSpeech' : phase === 'listening' ? 'listenNow' : phase === 'preparing' ? 'gettingReady' : 'checkMic')}{confidence != null && ` · ${Math.round(confidence * 100)}%`}</p>
    </div>
    <div className="min-w-0 rounded-2xl border border-[#dce3d1] bg-[#edf2e6] p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-[#526d40]"><Icon name="volume" className="h-4 w-4" />{t('myReply')}</h2>
      <p className="mt-3 break-words text-xl leading-9">{reply}</p>
    </div>
  </section>
}
