const paths = {
  mic: <><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0014 0v-2M12 19v3m-4 0h8"/></>,
  book: <><path d="M12 6C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2v15"/><path d="M5 8l4 1M5 12l4 1m6-4 4-1m-4 5 4-1"/></>,
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 01-1 1H4a1 1 0 01-1-1z"/><path d="M9 21v-8h6v8"/></>,
  camera: <><path d="M8 5 9 3h6l1 2h4a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2z"/><circle cx="12" cy="12" r="4"/></>,
  spark: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4m-2-2h4"/></>,
  bell: <><path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-12 9h12m-9 4h6"/></>,
  chart: <><path d="M4 3v17h17M8 15v-4m5 4V7m5 8V4"/></>,
  chevron: <path d="m9 5 7 7-7 7"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  shield: <><path d="m12 2 8 3v7c0 5-8 10-8 10S4 17 4 12V5z"/><path d="m8 11 3 3 5-6"/></>,
  volume: <><path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 010 8m3-12a11 11 0 010 16"/></>,
  globe: <><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  pause: <><path d="M8 5v14M16 5v14" strokeWidth="4"/></>,
  play: <path d="m8 4 12 8-12 8z"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  repeat: <><path d="M20 8a8 8 0 00-14-2L3 9m0-6v6h6m-5 7a8 8 0 0014 2l3-3m0 6v-6h-6"/></>,
  heart: <path d="M20 4c-4-3-8 2-8 2S8 1 4 4C-3 10 12 21 12 21S27 10 20 4z"/>,
  leaf: <><path d="M20 3C9 2 2 5 4 14s16 7 16-11zM4 21 16 8"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>,
  upload: <><path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/></>,
  trash: <><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></>,
  help: <><circle cx="12" cy="12" r="10"/><path d="M9 8a3 3 0 116 0c0 3-3 2-3 5m0 3v1"/></>,
}
export default function Icon({ name, className = 'w-5 h-5', ...props }) {
  return <svg className={`${className} shrink-0`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name] || paths.book}</svg>
}
