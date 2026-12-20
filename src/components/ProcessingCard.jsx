import { useEffect, useId, useState } from 'react'
import { Button, Checkbox, PlayToggle } from './ui'
import { formatDuration } from '../data/videos'

/**
 * Looping illustration: the family's tape playing (reels turning) while a
 * yellow scan line reads across a strip of frames and marks moments.
 * Colours are the design palette; motion stops under prefers-reduced-motion.
 */
function TapeScan() {
  return (
    <svg viewBox="0 0 140 97" width="136" height="97" aria-hidden="true" className="tape-scan block">
      <rect width="140" height="97" fill="#D7D7D7" />
      {/* VHS cassette */}
      <g transform="translate(0 -5)">
      <rect x="22" y="9" width="96" height="50" rx="4" fill="#333" />
      <rect x="34" y="14" width="72" height="11" rx="1.5" fill="#FFF7CD" />
      <rect x="39" y="18" width="34" height="2" fill="#797979" />
      <rect x="39" y="21.5" width="22" height="1.5" fill="#B9B9B9" />
      <rect x="40" y="30" width="60" height="22" rx="3" fill="#1d1d1d" />
      <path d="M55 41 h30" stroke="#5a3d23" strokeWidth="5" />
      {[55, 85].map((cx, i) => (
        <g key={cx} className={`reel ${i ? 'reel-b' : ''}`}>
          <circle cx={cx} cy="41" r="8.5" fill="#5a3d23" />
          <circle cx={cx} cy="41" r="5" fill="#F5F5F5" />
          <path d={`M${cx} 36.5v9M${cx - 4.5} 41h9`} stroke="#333" strokeWidth="1.6" />
        </g>
      ))}
      </g>
      {/* frame strip read by the AI */}
      <g>
        <rect x="6" y="56" width="128" height="18" fill="#606060" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={10 + i * 21} y="58" width="17" height="14" fill="#8a8a8a" className={`frame f${i}`} />
        ))}
        <rect x="6" y="56" width="128" height="18" fill="none" stroke="#333" strokeWidth="1" />
      </g>
      {/* scan line */}
      <g className="scan">
        <rect x="6" y="53" width="3" height="24" fill="#F9DE00" />
        <rect x="9" y="56" width="10" height="18" fill="#F9DE00" opacity="0.25" />
      </g>
      {/* sparkle = a moment found */}
      <path className="spark" d="M122 38l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#F9DE00" stroke="#333" strokeWidth="0.6" />
    </svg>
  )
}

/** Simulated AI progress for a tape that is digitized but not yet analysed. */
function useAiProgress(start = 64) {
  const [p, setP] = useState(start)
  useEffect(() => {
    const t = setInterval(() => setP((v) => (v >= 99 ? 99 : v + 1)), 4000)
    return () => clearInterval(t)
  }, [])
  return p
}

export default function ProcessingCard({ video, onAction }) {
  const headingId = useId()
  const labelId = useId()
  const progress = useAiProgress()
  // Rough estimate: AI review runs at ~1/5 of tape length.
  const minutesLeft = Math.max(1, Math.round(((100 - progress) / 100) * (video.length / 60 / 5)))

  return (
    <article
      aria-labelledby={headingId}
      className="relative w-full max-w-[744px] rounded-[14px] border border-[#797979] bg-white shadow-[5px_5px_2.5px_rgba(0,0,0,0.15)]"
    >
      {/* Card content is covered and unreachable until the AI finishes, like the New Video state. */}
      <div inert aria-hidden="true">
      <div className="relative pt-[20px] pl-[13px] pr-[20px] pb-[20px] min-h-[173px]">
        <div className="flex justify-between gap-[16px] max-md:flex-col max-md:gap-[2px]">
          <p className="text-[20px] leading-[23px]">{video.title}</p>
          <p className="text-[15px] leading-[17px] mt-[3px] whitespace-pre text-right max-md:text-left">
            {formatDuration(video.length)}    Digitized
          </p>
        </div>
        <p className="mt-[10px] text-[15px] leading-[19.5px] max-w-[640px] min-h-[59px] pr-[64px] max-md:pr-0">
          Your tape is digitized and safe to watch now. Our AI is still looking for moments, a title and a year.
        </p>
        <div className="mt-[10px] flex flex-wrap gap-[10px] pr-[64px]">
          <Button className="w-[72px]" aria-label={`Share ${video.title}`} onClick={() => onAction('share')}>
            Share
          </Button>
          <Button className="w-[61px]" aria-label={`Edit info for ${video.title}`} onClick={() => onAction('edit')}>
            Edit
          </Button>
          <Button className="w-[160px]" aria-pressed={video.sensitive} onClick={() => onAction('sensitive')}>
            <Checkbox checked={video.sensitive} />
            Sensitive video
          </Button>
        </div>
        <PlayToggle size={50} label={`Play ${video.title}`} onClick={() => onAction('play')} className="absolute right-[20px] bottom-[20px]" />
      </div>

      </div>

      <div className="absolute inset-0 rounded-[14px] bg-[#FFF7CD] flex items-center justify-center px-[24px] py-[16px]">
        <div className="flex items-center gap-[19px] w-full max-w-[560px] max-md:flex-col max-md:gap-[10px]">
          <div className="relative w-[140px] h-[101px] shrink-0 border-2 border-[#FFE561] bg-[#D7D7D7]">
            <TapeScan />
            <span className="absolute left-0 right-0 bottom-0 h-[21px] -mx-[2px] -mb-[2px] px-[6px] text-[11px] leading-[21px] whitespace-nowrap bg-[#FFE561] text-[#333]">
              Finding moments…
            </span>
          </div>
          <div className="flex flex-col justify-center flex-1 min-w-0 w-full">
            <h3 id={headingId} className="text-[20px] leading-[23px] font-normal">
              {video.title}
            </h3>
            <p id={labelId} className="mt-[6px] text-[15px] leading-[17px]">
              Digitized and safe. Our AI is finding suggested clips.
            </p>
            <div
              role="progressbar"
              aria-labelledby={labelId}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-valuetext={`${progress}% done, about ${minutesLeft} minutes left`}
              className="relative mt-[12px] h-[9px] rounded-[4px] bg-[#D7D7D7] overflow-hidden"
            >
              <div
                className="progress-fill absolute inset-y-0 left-0 rounded-[4px] bg-[#63A103] transition-[width] duration-700 motion-reduce:transition-none"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-[8px] text-[15px] leading-[17px] flex justify-between tabular-nums" aria-hidden="true">
              <span>{progress}%</span>
              <span>About {minutesLeft} min left</span>
            </p>
          </div>
        </div>
      </div>
    </article>
  )
}
