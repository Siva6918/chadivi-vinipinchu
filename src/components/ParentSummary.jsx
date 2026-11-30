import { weeklyProgress } from '../features/progress'
import Icon from './Icon'
export default function ParentSummary({ records, onPlay }) {
  const stats = weeklyProgress(records)
  return <section className="rounded-2xl bg-[#edf0e6] p-6"><div className="flex items-start gap-3"><Icon name="heart" className="w-6 h-6 text-[#65754c]" /><div><h2 className="text-lg font-semibold">A little encouragement goes a long way.</h2><p className="mt-2 text-sm leading-6 text-muted">{stats.sessions ? `${stats.sessions} practice sessions and ${stats.words} words this week. Listen together to your weekly summary.` : 'After your first practice, a weekly summary will be ready here.'}</p><button onClick={onPlay} disabled={!stats.sessions} className="mt-4 flex min-h-11 items-center gap-2 rounded-xl border border-[#abb69a] px-4 text-sm font-medium disabled:cursor-not-allowed disabled:text-slate-600 focus-visible:ring-2"><Icon name="volume" />Hear parent summary</button></div></div></section>
}
