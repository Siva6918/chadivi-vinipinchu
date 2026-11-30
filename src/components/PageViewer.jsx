import { useState } from 'react'
import Image from 'next/image'
import Icon from './Icon'
export default function PageViewer({ page, current = -1, marks = {}, onWord }) {
  const [failed, setFailed] = useState(false)
  if (!page) return null
  return <div className="relative mx-auto w-full max-w-lg overflow-hidden rounded-lg border border-[#e5dfd1] bg-[#fffdf7] shadow-sm" style={{ aspectRatio: `${page.width}/${page.height}` }}>
    {failed ? <div className="flex h-full flex-col items-center justify-center gap-4 p-8"><Icon name="book" className="w-14 h-14" /><p className="text-lg">{page.text}</p></div> : <Image src={page.image} width={page.width} height={page.height} alt={`${page.title}. Select a word to hear it.`} className="h-full w-full object-contain" onError={() => setFailed(true)} />}
    {page.words.map(word => <button key={word.index} aria-label={`Read ${word.text}`} onClick={() => onWord?.(word.index)} className={`absolute min-h-11 rounded-sm border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ink ${marks[word.index] === 'correct' ? 'border-green-700 bg-green-300/40' : marks[word.index] === 'missed' ? 'border-orange-700 bg-orange-300/50' : current === word.index ? 'border-amber-600 bg-yellow-300/50' : 'border-transparent hover:bg-yellow-200/40'}`} style={{ left: `${word.bbox.x0 / page.width * 100}%`, top: `${word.bbox.y0 / page.height * 100}%`, width: `${(word.bbox.x1 - word.bbox.x0) / page.width * 100}%`, height: `${(word.bbox.y1 - word.bbox.y0) / page.height * 100}%` }} />)}
  </div>
}
