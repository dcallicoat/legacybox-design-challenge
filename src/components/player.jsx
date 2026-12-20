import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, PlayToggle } from './ui'
import { formatTime, spokenTime } from '../data/videos'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/**
 * Simulated playback clock. Real time, 1x speed, driven by requestAnimationFrame.
 * `stopAt` lets clip playback end at the clip's out point.
 */
export function usePlayback({ min = 0, max, initial = min, stopAt }) {
  const [time, setTime] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const end = stopAt ?? max
  const endRef = useRef(end)
  endRef.current = end

  useEffect(() => {
    if (!playing) return
    let raf
    let last = performance.now()
    const step = (now) => {
      const dt = (now - last) / 1000
      last = now
      setTime((t) => {
        const next = t + dt
        if (next >= endRef.current) {
          setPlaying(false)
          return endRef.current
        }
        return next
      })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  const seek = useCallback((t) => setTime(clamp(t, min, max)), [min, max])
  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p) setTime((t) => (t >= endRef.current - 0.05 ? min : t))
      return !p
    })
  }, [min])

  return { time, playing, setPlaying, seek, toggle }
}

/** Pointer + keyboard behaviour for a horizontal slider over [min, max]. */
function useSlider({ trackRef, min, max, value, onChange, step = 1, bigStep = 10 }) {
  const valueAt = (clientX) => {
    const rect = trackRef.current.getBoundingClientRect()
    return min + clamp((clientX - rect.left) / rect.width, 0, 1) * (max - min)
  }
  const onPointerDown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.focus()
    e.currentTarget.setPointerCapture(e.pointerId)
    onChange(valueAt(e.clientX))
  }
  const onPointerMove = (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(valueAt(e.clientX))
  }
  const onKeyDown = (e) => {
    const map = {
      ArrowLeft: -step,
      ArrowDown: -step,
      ArrowRight: step,
      ArrowUp: step,
      PageDown: -bigStep,
      PageUp: bigStep,
    }
    if (e.key in map) onChange(clamp(value + map[e.key], min, max))
    else if (e.key === 'Home') onChange(min)
    else if (e.key === 'End') onChange(max)
    else return
    e.preventDefault()
  }
  return { onPointerDown, onPointerMove, onKeyDown }
}

/** A draggable, focusable thumb positioned on a track (role="slider"). */
function Thumb({ trackRef, min, max, value, lo = min, hi = max, onChange, label, className = '', style, children }) {
  const handlers = useSlider({ trackRef, min, max, value, onChange: (v) => onChange(clamp(v, lo, hi)) })
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={Math.floor(lo)}
      aria-valuemax={Math.floor(hi)}
      aria-valuenow={Math.floor(value)}
      aria-valuetext={spokenTime(value)}
      className={`absolute touch-none cursor-ew-resize outline-none focus-visible:[&>.focus-ring]:outline-2 focus-visible:[&>.focus-ring]:outline-offset-2 focus-visible:[&>.focus-ring]:outline-[#0B6FA4] ${className}`}
      style={{ left: `${((value - min) / (max - min)) * 100}%`, ...style }}
      {...handlers}
    >
      {children}
    </div>
  )
}

/** Grey simulated video surface. Doubles as the fullscreen target. */
export function VideoScreen({ screenRef, title, time, playing, showHours }) {
  return (
    <div
      ref={screenRef}
      className="relative w-full max-w-[639px] aspect-[639/293] bg-[#606060] border border-[#797979] overflow-hidden shrink-0"
    >
      <div
        aria-hidden="true"
        className={`absolute inset-0 sim-grain ${playing ? 'sim-playing' : ''}`}
      />
      <div aria-hidden="true" className="absolute inset-0 grid place-items-center text-center text-white/80">
        <div>
          <div className="text-[17px] font-bold tracking-wide">{title}</div>
          <div className="text-[13px] mt-[4px] uppercase tracking-[0.12em]">
            Simulated video {playing ? '· playing' : '· paused'}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="absolute left-[10px] bottom-[8px] text-[13px] text-white/80 tabular-nums">
        {formatTime(time, showHours)}
      </div>
    </div>
  )
}

/** Right-hand control column: play/pause, ±10 sec, full screen, optional extra button. */
export function ControlColumn({ player, title, screenRef, children, playRef }) {
  const fullScreen = () => {
    const el = screenRef.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else el.requestFullscreen?.()
  }
  return (
    <div className="flex flex-col items-center w-[156px] shrink-0 max-md:w-full max-md:flex-row max-md:flex-wrap max-md:justify-center max-md:gap-[10px]">
      <PlayToggle
        ref={playRef}
        size={97}
        playing={player.playing}
        label={`${player.playing ? 'Pause' : 'Play'} ${title}`}
        onClick={player.toggle}
        className="mt-[29px] max-md:mt-0 max-md:!w-[60px] max-md:!h-[60px]"
      />
      <div className="flex gap-[14px] mt-[18px] max-md:mt-0">
        <Button className="w-[70px]" aria-label="Back 10 seconds" onClick={() => player.seek(player.time - 10)}>
          -10 sec
        </Button>
        <Button className="w-[70px]" aria-label="Forward 10 seconds" onClick={() => player.seek(player.time + 10)}>
          +10 sec
        </Button>
      </div>
      <Button className="w-[156px] mt-[18px] max-md:mt-0" onClick={fullScreen}>
        Play full screen
      </Button>
      {children}
    </div>
  )
}

/** Full-video timeline: 9px track with the red playhead dot. */
export function VideoTimeline({ player, length, title }) {
  const trackRef = useRef(null)
  return (
    <div className="w-full max-w-[639px]">
      <div ref={trackRef} className="relative h-[22px] mt-[4px] cursor-pointer" onPointerDown={(e) => {
        // Clicking the track jumps the playhead there.
        const r = trackRef.current.getBoundingClientRect()
        player.seek(((e.clientX - r.left) / r.width) * length)
      }}>
        <div className="absolute left-0 right-0 top-[7px] h-[9px] rounded-[4px] bg-[#D7D7D7]" />
        <div
          className="absolute left-0 top-[7px] h-[9px] rounded-l-[4px] bg-[#b9b9b9]"
          style={{ width: `${(player.time / length) * 100}%` }}
        />
        <Thumb
          trackRef={trackRef}
          min={0}
          max={length}
          value={player.time}
          onChange={player.seek}
          label={`Playback position, ${title}`}
          className="top-0 -translate-x-1/2 w-[22px] h-[22px]"
        >
          <span className="focus-ring block w-[22px] h-[22px] rounded-full bg-[#C8102E]" />
        </Thumb>
      </div>
      <div className="text-right text-[15px] mt-[2px] tabular-nums" aria-hidden="true">
        {formatTime(player.time, length >= 3600)} / {formatTime(length, length >= 3600)}
      </div>
    </div>
  )
}

/**
 * Clip timeline. Shows only a window of the full video around the clip so the
 * endpoints stay adjustable on long tapes. Green = clip, red needle = playhead.
 * When `editable`, start/end handles (green dots above the track) can be dragged.
 */
export function ClipTimeline({ player, windowStart, windowEnd, start, end, onRange, editable, live, title }) {
  const trackRef = useRef(null)
  const span = windowEnd - windowStart
  const pos = (t) => `${((t - windowStart) / span) * 100}%`
  const hours = windowEnd >= 3600
  return (
    <div className="w-full max-w-[639px]">
      <div className="text-right text-[15px] tabular-nums" aria-hidden="true">
        {formatTime(player.time, hours)} / {formatTime(end, hours)}
      </div>
      <div
        ref={trackRef}
        className="relative h-[33px] mt-[10px] rounded-[4px] bg-[#D7D7D7] cursor-pointer"
        onPointerDown={(e) => {
          const r = trackRef.current.getBoundingClientRect()
          player.seek(windowStart + ((e.clientX - r.left) / r.width) * span)
        }}
      >
        {/* clip segment, with darker 4/5px in/out bars as in the design */}
        <div
          className="absolute top-0 h-[33px] bg-[#63A103]/70 border-x-[4px] border-[#63A103]"
          style={{ left: pos(start), width: `calc(${pos(end)} - ${pos(start)})` }}
          aria-hidden="true"
        />
        {live && (
          <span className="sr-only" aria-live="polite">
            Recording clip
          </span>
        )}
        {editable && (
          <>
            <Thumb
              trackRef={trackRef}
              min={windowStart}
              max={windowEnd}
              value={start}
              hi={end - 1}
              onChange={(v) => onRange(v, end)}
              label={`Clip start, ${title}`}
              className="-top-[15px] -translate-x-1/2 w-[15px] h-[48px] z-10"
            >
              <span className="focus-ring block w-[15px] h-[15px] rounded-full bg-[#63A103]" />
            </Thumb>
            <Thumb
              trackRef={trackRef}
              min={windowStart}
              max={windowEnd}
              value={end}
              lo={start + 1}
              onChange={(v) => onRange(start, v)}
              label={`Clip end, ${title}`}
              className="-top-[15px] -translate-x-1/2 w-[15px] h-[48px] z-10"
            >
              <span className="focus-ring block w-[15px] h-[15px] rounded-full bg-[#63A103]" />
            </Thumb>
          </>
        )}
        <Thumb
          trackRef={trackRef}
          min={windowStart}
          max={windowEnd}
          value={clamp(player.time, windowStart, windowEnd)}
          onChange={player.seek}
          label={`Playback position, ${title}`}
          className="top-0 -translate-x-1/2 w-[15px] h-[54px] z-20 flex flex-col items-center"
        >
          <span className="block w-[5px] h-[39px] bg-[#C8102E]" />
          <span className="focus-ring block w-[15px] h-[15px] -mt-[1px] rounded-full bg-[#C8102E]" />
        </Thumb>
      </div>
      <div className="flex justify-between text-[15px] mt-[5px] tabular-nums" aria-hidden="true">
        <span>{formatTime(windowStart, hours)}</span>
        <span>{formatTime(windowEnd, hours)}</span>
      </div>
    </div>
  )
}

/** Window of the full video shown around a clip: 1.5x clip length padding each side. */
export function clipWindow(start, end, length) {
  const pad = Math.max(30, (end - start) * 1.5)
  return [Math.max(0, Math.floor(start - pad)), Math.min(length, Math.ceil(end + pad))]
}
