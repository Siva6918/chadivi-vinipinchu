import Icon from './Icon'
export default function HelpfulPrompt({ text, onAnswer }) {
  return <section aria-label="Task feedback" className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-[#d5dec7] bg-[#edf2e5] p-5">
    <Icon name="heart" className="h-6 w-6 text-[#5d754a]" /><p className="min-w-0 flex-1 text-lg">{text}</p><div className="flex gap-2"><button onClick={() => onAnswer(true)} className="flex min-h-12 items-center gap-2 rounded-full bg-[#40593c] px-5 text-white focus-visible:ring-2"><Icon name="check" className="h-4 w-4" />Yes</button><button onClick={() => onAnswer(false)} className="min-h-12 rounded-full border border-[#aebc9d] px-5 focus-visible:ring-2">No</button></div>
  </section>
}
