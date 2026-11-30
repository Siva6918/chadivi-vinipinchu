import Icon from './Icon'
export default function MicButton({ listening, onClick, noisy, onRelease }) {
  return <button
    aria-label={listening ? 'Stop listening' : noisy ? 'Hold to talk' : 'Start speaking'}
    aria-pressed={listening}
    onClick={noisy ? undefined : onClick}
    onPointerDown={noisy ? onClick : undefined}
    onPointerUp={noisy ? onRelease : undefined}
    onPointerCancel={noisy ? onRelease : undefined}
    onKeyDown={event => { if (noisy && [' ', 'Enter'].includes(event.key) && !event.repeat) { event.preventDefault(); onClick() } }}
    onKeyUp={event => { if (noisy && [' ', 'Enter'].includes(event.key)) onRelease() }}
    className={`relative z-10 flex h-30 w-30 md:h-34 md:w-34 touch-none items-center justify-center rounded-full bg-accent text-white shadow-[0_10px_28px_#b85b352b] transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-orange-900 focus-visible:ring-offset-8 ${listening ? 'motion-safe:animate-[mic-pulse_2s_ease-in-out_infinite]' : ''}`}>
    <Icon name={listening ? 'pause' : 'mic'} className="w-12 h-12" />
  </button>
}
