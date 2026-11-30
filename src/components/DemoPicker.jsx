import { pages } from '../demo/pages'
import Icon from './Icon'
export default function DemoPicker({ onSelect, compact = false }) {
  return <section aria-labelledby="demo-title">
    <div className="mb-4 flex items-end justify-between gap-3"><div><h2 id="demo-title" className="text-lg font-semibold tracking-tight text-ink">A page to get you started</h2>{!compact && <p className="mt-1 text-sm text-muted">No photo needed. Try it with a sample.</p>}</div><span className="hidden rounded-md border border-[#dedfd5] px-2 py-1 text-xs font-medium tracking-wide text-muted sm:block">TRY A DEMO</span></div>
    <div className={`grid gap-3 ${compact ? '' : 'md:grid-cols-3'}`}>{pages.map((page, index) => <button key={page.id} onClick={() => onSelect(page)} className="group flex min-h-23 min-w-0 items-center gap-3 rounded-xl border border-[#e1e2d9] bg-white px-4 py-4 text-left transition-all hover:-translate-y-1 hover:border-[#a5b29a] hover:shadow-sm focus-visible:ring-2 focus-visible:ring-accent">
      <span className={`flex h-13 w-11 shrink-0 items-center justify-center rounded-lg ${index === 0 ? 'bg-[#edf0e6] text-[#61744d]' : index === 1 ? 'bg-[#f8ebe2] text-[#aa674b]' : 'bg-[#eaf0f3] text-[#527183]'}`}><Icon name={index === 2 ? 'shield' : 'book'} className="w-6 h-6" /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{page.title}</span><span className="mt-1 block text-xs leading-5 text-muted">{page.subtitle}</span></span>
      <Icon name="chevron" className="h-4 w-4 text-muted transition-transform group-hover:translate-x-1" />
    </button>)}</div>
  </section>
}
