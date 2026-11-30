import Icon from './Icon'
export default function TranscriptLine({ text, language = 'te', confidence }) {
  return <div className="flex min-w-0 items-center gap-3" aria-live="polite" aria-atomic="true">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eef1e9] text-[#53684f]"><Icon name="volume" className="w-4 h-4" /></span>
    <div className="min-w-0">
      <p lang={language} className="break-words text-base leading-7 text-ink">{text}</p>
      {confidence != null && <p className="text-xs text-muted">Recognition confidence · {Math.round(confidence * 100)}%</p>}
    </div>
  </div>
}
