import { languages } from '../config/languages'
import Icon from './Icon'
export default function LanguageSettings({ settings, onChange, onClose }) {
  return <section className="mb-6 rounded-2xl border border-[#dfdfd4] bg-white p-5" aria-label="Language settings">
    <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold text-ink">Your languages, your way</h2><button onClick={onClose} aria-label="Close language settings" className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-paper focus-visible:ring-2"><Icon name="close" /></button></div>
    <div className="grid gap-4 md:grid-cols-3">{[['speaking', 'I speak'], ['page', 'The page is in'], ['explanation', 'Explain to me in']].map(([key, label]) => <label key={key} className="grid gap-2 text-sm text-muted">{label}<select aria-label={label} className="min-h-12 w-full rounded-xl border border-[#d9ddd2] bg-paper px-3 text-base text-ink focus-visible:ring-2" value={settings[key]} onChange={event => onChange(key, event.target.value)}>{key === 'page' && <option value="auto">Detect automatically</option>}{languages.map(item => <option key={item.id} value={item.id}>{item.native} · {item.name}</option>)}</select></label>)}</div>
    <p className="mt-3 text-sm text-muted">You can also say “Speak in Hindi” or “Explain in Telugu”.</p>
  </section>
}
