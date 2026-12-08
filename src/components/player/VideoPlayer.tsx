import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  ArrowLeft, Captions, Gauge, Loader2, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, Settings2, Volume1, Volume2, VolumeX,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { clamp, cn, formatClock } from '@/lib/utils'

export interface PlayerSource { url: string; type: string; label: string }
export interface PlayerSubtitle { url: string; label: string; lang?: string }

interface VideoPlayerProps {
  sources: PlayerSource[]
  subtitles?: PlayerSubtitle[]
  poster?: string | null
  title: string
  backHref?: string
  startAt?: number
  autoPlay?: boolean
  /** Called at most every ~10s while playing, and on pause/end/unmount. */
  onProgress?: (position: number, duration: number) => void
  onEnded?: () => void
  onFirstPlay?: () => void
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const PREFS_KEY = 'reelbox-player'

function readPrefs(): { volume: number; muted: boolean; speed: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<{ volume: number; muted: boolean; speed: number }>
    return { volume: clamp(Number(raw.volume ?? 1), 0, 1), muted: Boolean(raw.muted), speed: SPEEDS.includes(Number(raw.speed)) ? Number(raw.speed) : 1 }
  } catch {
    return { volume: 1, muted: false, speed: 1 }
  }
}

function setTrackModes(video: HTMLVideoElement | null, active: number) {
  const tracks = video?.textTracks
  if (!tracks) return
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i]
    if (t) t.mode = i === active ? 'showing' : 'hidden'
  }
}

export function VideoPlayer({ sources: allSources, subtitles = [], poster, title, backHref, startAt = 0, autoPlay = true, onProgress, onEnded, onFirstPlay }: VideoPlayerProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hideTimer = useRef<number | undefined>(undefined)
  const lastReport = useRef(0)
  const firstPlayFired = useRef(false)
  const resumeAt = useRef(startAt)
  const onProgressRef = useRef(onProgress)
  useEffect(() => { onProgressRef.current = onProgress }, [onProgress])

  const [sourceIndex, setSourceIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [waiting, setWaiting] = useState(true)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [volume, setVolume] = useState(() => readPrefs().volume)
  const [muted, setMuted] = useState(() => readPrefs().muted)
  const [speed, setSpeed] = useState(() => readPrefs().speed)
  const [fullscreen, setFullscreen] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [menu, setMenu] = useState<'none' | 'settings'>('none')
  const [captionIndex, setCaptionIndex] = useState(-1)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null)

  // Drop formats this browser can't decode (e.g. H.264 in some Chromium builds); keep all if detection finds none.
  const sources = useMemo(() => {
    if (typeof document === 'undefined') return allSources
    const probe = document.createElement('video')
    const playable = allSources.filter((s) => probe.canPlayType(s.type) !== '')
    return playable.length ? playable : allSources
  }, [allSources])
  const source = sources[sourceIndex]

  const report = useCallback((force = false) => {
    const v = videoRef.current
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return
    const now = Date.now()
    if (!force && now - lastReport.current < 10_000) return
    lastReport.current = now
    onProgressRef.current?.(v.currentTime, v.duration)
  }, [])

  // Persist audio/speed preferences.
  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ volume, muted, speed })) } catch { /* ignore */ }
  }, [volume, muted, speed])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.volume = volume
    v.muted = muted
  }, [volume, muted])

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed
  }, [speed, sourceIndex])

  // Sync caption track visibility.
  useEffect(() => {
    setTrackModes(videoRef.current, captionIndex)
  }, [captionIndex, sourceIndex])

  // Report progress on unmount / tab hide.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') report(true) }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
      report(true)
    }
  }, [report])

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const poke = useCallback(() => {
    setShowControls(true)
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) { setShowControls(false); setMenu('none') }
    }, 3000)
  }, [])
  useEffect(() => () => window.clearTimeout(hideTimer.current), [])

  const showFlash = (text: string) => {
    setFlash(text)
    window.setTimeout(() => setFlash((f) => (f === text ? null : f)), 650)
  }

  const togglePlay = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    if (v.paused || v.ended) {
      v.play().catch(() => setError('Playback was blocked. Tap play to start.'))
    } else {
      v.pause()
    }
    poke()
  }, [poke])

  const seekBy = useCallback((delta: number) => {
    const v = videoRef.current
    if (!v || !Number.isFinite(v.duration)) return
    v.currentTime = clamp(v.currentTime + delta, 0, v.duration)
    showFlash(delta > 0 ? `+${delta}s` : `${delta}s`)
    poke()
  }, [poke])

  const toggleFullscreen = useCallback(async () => {
    const el = wrapRef.current
    if (!el) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else {
        await el.requestFullscreen()
        // Lock to landscape on phones where supported.
        const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
        await orientation.lock?.('landscape').catch(() => undefined)
      }
    } catch {
      // iOS Safari: fall back to native fullscreen on the video element.
      const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
      v?.webkitEnterFullscreen?.()
    }
  }, [])

  const togglePip = useCallback(async () => {
    const v = videoRef.current
    if (!v || !document.pictureInPictureEnabled) return
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture()
      else await v.requestPictureInPicture()
    } catch { /* PiP not allowed */ }
  }, [])

  const onKey = (e: ReactKeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input,select,textarea')) return
    const v = videoRef.current
    if (!v) return
    const key = e.key.toLowerCase()
    switch (key) {
      case ' ': case 'k': togglePlay(); break
      case 'arrowleft': case 'j': seekBy(key === 'j' ? -10 : -5); break
      case 'arrowright': case 'l': seekBy(key === 'l' ? 10 : 5); break
      case 'arrowup': setVolume((x) => clamp(x + 0.1, 0, 1)); setMuted(false); showFlash('Volume +'); break
      case 'arrowdown': setVolume((x) => clamp(x - 0.1, 0, 1)); showFlash('Volume −'); break
      case 'm': setMuted((m) => !m); break
      case 'f': void toggleFullscreen(); break
      case 'c': if (subtitles.length) setCaptionIndex((i) => (i >= 0 ? -1 : 0)); break
      default:
        if (/^[0-9]$/.test(key) && Number.isFinite(v.duration)) v.currentTime = (Number(key) / 10) * v.duration
        else return
    }
    e.preventDefault()
    poke()
  }

  const switchSource = (i: number) => {
    const v = videoRef.current
    resumeAt.current = v?.currentTime ?? 0
    setSourceIndex(i)
    setError(null)
    setWaiting(true)
    setMenu('none')
  }

  const pct = duration ? (current / duration) * 100 : 0
  const bufPct = duration ? (buffered / duration) * 100 : 0
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  const iconBtn = 'grid h-10 w-10 place-items-center rounded-full text-white transition hover:bg-white/15 focus-visible:bg-white/15'

  if (!source) {
    return <div className="grid aspect-video place-items-center bg-black text-white">No playable source is available for this title.</div>
  }

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      role="region"
      aria-label={`${title} video player`}
      onKeyDown={onKey}
      onMouseMove={poke}
      onTouchStart={poke}
      className={cn('group/player relative w-full select-none overflow-hidden bg-black text-white focus:outline-none',
        fullscreen ? 'h-full' : 'aspect-video max-h-[calc(100dvh-4rem)]', !showControls && playing && 'cursor-none')}
    >
      <video
        key={source.url}
        ref={videoRef}
        src={source.url}
        className="h-full w-full bg-black object-contain"
        poster={poster ?? undefined}
        autoPlay={autoPlay}
        playsInline
        preload="metadata"
        crossOrigin={subtitles.length ? 'anonymous' : undefined}
        onClick={togglePlay}
        onDoubleClick={() => void toggleFullscreen()}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget
          setDuration(v.duration)
          v.playbackRate = speed
          const target = resumeAt.current
          if (target > 5 && target < v.duration - 15) v.currentTime = target
          resumeAt.current = 0
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget
          setCurrent(v.currentTime)
          report()
        }}
        onProgress={(e) => {
          const v = e.currentTarget
          const b = v.buffered
          if (b.length) setBuffered(b.end(b.length - 1))
        }}
        onPlay={() => {
          setPlaying(true)
          setError(null)
          if (!firstPlayFired.current) { firstPlayFired.current = true; onFirstPlay?.() }
          poke()
        }}
        onPause={() => { setPlaying(false); setShowControls(true); report(true) }}
        onWaiting={() => setWaiting(true)}
        onCanPlay={() => setWaiting(false)}
        onPlaying={() => setWaiting(false)}
        onEnded={() => { setPlaying(false); setShowControls(true); report(true); onEnded?.() }}
        onError={() => {
          if (sourceIndex < sources.length - 1) switchSource(sourceIndex + 1)
          else { setWaiting(false); setError('This video could not be loaded. Check your connection and try again.') }
        }}
      >
        {subtitles.map((s, i) => <track key={s.url} kind="subtitles" src={s.url} label={s.label} srcLang={s.lang ?? 'en'} default={i === captionIndex} />)}
      </video>

      {/* Center states */}
      {waiting && !error && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center"><Loader2 className="h-12 w-12 animate-spin text-white/90" aria-label="Buffering" /></div>
      )}
      {flash && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="rounded-full bg-black/60 px-5 py-2 text-lg font-semibold backdrop-blur animate-fade-in">{flash}</span>
        </div>
      )}
      {!playing && !waiting && !error && (
        <button onClick={togglePlay} aria-label="Play" className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-accent-fg shadow-2xl transition hover:scale-105">
          <Play className="ml-1 h-9 w-9 fill-current" aria-hidden />
        </button>
      )}
      {error && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/80 p-6 text-center">
          <p className="max-w-md">{error}</p>
          <button className="rounded-full bg-accent px-5 py-2.5 font-semibold text-accent-fg" onClick={() => switchSource(0)}>Retry</button>
        </div>
      )}

      {/* Top bar */}
      <div className={cn('absolute inset-x-0 top-0 flex items-center gap-3 bg-gradient-to-b from-black/80 to-transparent p-3 transition-opacity sm:p-5',
        showControls ? 'opacity-100' : 'pointer-events-none opacity-0')}>
        {backHref && <Link to={backHref} className={iconBtn} aria-label="Back"><ArrowLeft className="h-6 w-6" aria-hidden /></Link>}
        <h1 className="line-clamp-1 text-base font-semibold sm:text-xl">{title}</h1>
      </div>

      {/* Bottom controls */}
      <div className={cn('absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-2 pt-10 transition-opacity sm:px-5 sm:pb-4',
        showControls ? 'opacity-100' : 'pointer-events-none opacity-0')}>
        {/* Seek bar */}
        <div className="relative mb-1 flex h-5 items-center"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            const ratio = clamp((e.clientX - r.left) / r.width, 0, 1)
            setHover({ x: ratio * 100, t: ratio * duration })
          }}
          onMouseLeave={() => setHover(null)}>
          <div className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-white/25">
            <div className="absolute inset-y-0 left-0 rounded-full bg-white/40" style={{ width: `${bufPct}%` }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          {hover && duration > 0 && (
            <span className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded bg-black/80 px-2 py-0.5 text-xs tabular-nums" style={{ left: `${hover.x}%` }}>{formatClock(hover.t)}</span>
          )}
          <input type="range" min={0} max={duration || 0} step={0.1} value={current} aria-label="Seek"
            aria-valuetext={`${formatClock(current)} of ${formatClock(duration)}`}
            onChange={(e) => { const v = videoRef.current; if (v) { v.currentTime = Number(e.target.value); setCurrent(Number(e.target.value)) } }}
            className="relative h-5 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent" />
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <button className={iconBtn} onClick={togglePlay} aria-label={playing ? 'Pause (k)' : 'Play (k)'}>
            {playing ? <Pause className="h-6 w-6 fill-current" aria-hidden /> : <Play className="h-6 w-6 fill-current" aria-hidden />}
          </button>
          <button className={iconBtn} onClick={() => seekBy(-10)} aria-label="Back 10 seconds (j)"><RotateCcw className="h-5 w-5" aria-hidden /></button>
          <button className={iconBtn} onClick={() => seekBy(10)} aria-label="Forward 10 seconds (l)"><RotateCw className="h-5 w-5" aria-hidden /></button>
          <div className="group/vol flex items-center">
            <button className={iconBtn} onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute (m)' : 'Mute (m)'}><VolumeIcon className="h-5 w-5" aria-hidden /></button>
            <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} aria-label="Volume"
              onChange={(e) => { setVolume(Number(e.target.value)); setMuted(Number(e.target.value) === 0) }}
              className="hidden h-1 w-0 cursor-pointer opacity-0 accent-[var(--accent)] transition-all group-hover/vol:w-20 group-hover/vol:opacity-100 focus:w-20 focus:opacity-100 sm:block" />
          </div>
          <span className="ml-2 text-xs tabular-nums text-white/85 sm:text-sm">{formatClock(current)} / {formatClock(duration)}</span>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            {subtitles.length > 0 && (
              <button className={cn(iconBtn, captionIndex >= 0 && 'text-accent')} aria-pressed={captionIndex >= 0} aria-label="Subtitles (c)"
                onClick={() => setCaptionIndex((i) => (i >= 0 ? -1 : 0))}><Captions className="h-5 w-5" aria-hidden /></button>
            )}
            <div className="relative">
              <button className={iconBtn} aria-label="Settings" aria-expanded={menu === 'settings'} onClick={() => setMenu((m) => (m === 'settings' ? 'none' : 'settings'))}>
                <Settings2 className="h-5 w-5" aria-hidden />
              </button>
              {menu === 'settings' && (
                <div className="absolute bottom-12 right-0 w-56 space-y-3 rounded-xl bg-black/90 p-3 text-sm backdrop-blur animate-fade-in">
                  <fieldset>
                    <legend className="mb-1.5 flex items-center gap-2 text-xs uppercase tracking-wider text-white/60"><Gauge className="h-3.5 w-3.5" aria-hidden />Speed</legend>
                    <div className="grid grid-cols-3 gap-1">
                      {SPEEDS.map((s) => (
                        <button key={s} onClick={() => setSpeed(s)} aria-pressed={speed === s}
                          className={cn('rounded-md py-1.5', speed === s ? 'bg-accent text-accent-fg' : 'bg-white/10 hover:bg-white/20')}>{s}×</button>
                      ))}
                    </div>
                  </fieldset>
                  {sources.length > 1 && (
                    <fieldset>
                      <legend className="mb-1.5 text-xs uppercase tracking-wider text-white/60">Quality</legend>
                      <div className="grid gap-1">
                        {sources.map((s, i) => (
                          <button key={s.url} onClick={() => switchSource(i)} aria-pressed={i === sourceIndex}
                            className={cn('rounded-md px-2 py-1.5 text-left', i === sourceIndex ? 'bg-accent text-accent-fg' : 'bg-white/10 hover:bg-white/20')}>{s.label}</button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {subtitles.length > 1 && (
                    <fieldset>
                      <legend className="mb-1.5 text-xs uppercase tracking-wider text-white/60">Subtitles</legend>
                      <div className="grid gap-1">
                        {[{ label: 'Off' }, ...subtitles].map((s, i) => (
                          <button key={s.label + i} onClick={() => setCaptionIndex(i - 1)} aria-pressed={captionIndex === i - 1}
                            className={cn('rounded-md px-2 py-1.5 text-left', captionIndex === i - 1 ? 'bg-accent text-accent-fg' : 'bg-white/10 hover:bg-white/20')}>{s.label}</button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                </div>
              )}
            </div>
            {typeof document !== 'undefined' && document.pictureInPictureEnabled && (
              <button className={cn(iconBtn, 'hidden sm:grid')} onClick={() => void togglePip()} aria-label="Picture in picture"><PictureInPicture2 className="h-5 w-5" aria-hidden /></button>
            )}
            <button className={iconBtn} onClick={() => void toggleFullscreen()} aria-label={fullscreen ? 'Exit fullscreen (f)' : 'Fullscreen (f)'}>
              {fullscreen ? <Minimize className="h-5 w-5" aria-hidden /> : <Maximize className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
