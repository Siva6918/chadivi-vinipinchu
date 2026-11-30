import { prompt } from '../config/languages'
import Icon from './Icon'

export default function UsageGuide({ locale, onHear, onClose }) {
  const t = key => prompt(locale, key)
  return <section aria-label={t('guideTitle')} lang={locale} className="mb-6 rounded-2xl border border-[#cddbc0] bg-[#edf3e6] p-5 md:p-6">
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-3 text-xl font-semibold leading-8"><Icon name="help" className="h-6 w-6 text-[#5d754a]" />{t('guideTitle')}</h2>
      <button onClick={onClose} aria-label={t('closeGuide')} className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white focus-visible:ring-2"><Icon name="close" /></button>
    </div>
    <p className="mt-3 text-lg leading-9">{t('howToUse')}</p>
    <ol className="mt-5 grid gap-3 md:grid-cols-3">{['photoStep', 'listenStep', 'helpStep'].map((key, index) => <li key={key} className="flex min-w-0 items-start gap-3 rounded-xl bg-white p-4 text-base leading-8"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dfe8d3] text-sm font-semibold">{index + 1}</span><span>{t(key)}</span></li>)}</ol>
    <div className="mt-5 flex flex-wrap gap-3">
      <button onClick={onHear} className="flex min-h-12 items-center gap-2 rounded-full bg-[#425d38] px-5 text-base text-white focus-visible:ring-2"><Icon name="volume" />{t('hearSteps')}</button>
      <button onClick={onClose} className="min-h-12 rounded-full border border-[#afc29c] px-5 text-base focus-visible:ring-2">{t('closeGuide')}</button>
    </div>
  </section>
}
