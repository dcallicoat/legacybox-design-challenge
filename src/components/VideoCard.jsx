import { useId } from 'react'
import { Button, Checkbox, Chevron, PlayToggle } from './ui'
import { formatDuration, formatTime, pct } from '../data/videos'

const range = (c) => `(${formatTime(c.start)} - ${formatTime(c.end)})`

/*
 * Badge colours from the design. The approved/edited green is darkened from
 * #63A103 to #4E8002 so the white label meets WCAG AA contrast (4.5:1).
 */
const badge = {
  suggested: { border: 'border-[#FFE561]', bar: 'bg-[#FFE561] text-[#333]', text: (c) => `Suggested - ${pct(c.confidence)} sure` },
  approved: { border: 'border-[#63A103]', bar: 'bg-[#4E8002] text-[#FDFDFD]', text: () => 'Suggested - Approved' },
  edited: { border: 'border-[#63A103]', bar: 'bg-[#4E8002] text-[#FDFDFD]', text: () => 'Suggested - Edited' },
  user: { border: 'border-transparent', bar: '', text: () => null },
}

function ClipRow({ clip, onAction }) {
  const b = badge[clip.status]
  const label = b.text(clip)
  return (
    <li className="flex gap-[19px] max-md:gap-[12px]">
      <div className={`relative w-[140px] h-[101px] shrink-0 bg-[#D7D7D7] border-2 ${b.border} max-md:w-[104px] max-md:h-[80px]`}>
        <PlayToggle
          size={28}
          label={`Play clip: ${clip.title}`}
          onClick={() => onAction('play', clip)}
          className="absolute left-1/2 -translate-x-1/2 top-[25px] max-md:top-[16px]"
        />
        {label && (
          <span className={`absolute left-0 right-0 bottom-0 h-[21px] -mx-[2px] -mb-[2px] px-[6px] text-[11px] leading-[21px] whitespace-nowrap overflow-hidden ${b.bar}`}>
            {label}
          </span>
        )}
      </div>
      <div className="flex flex-col min-w-0 min-h-[101px]">
        <h4 className="text-[15px] leading-[17px] font-normal">
          <span className="font-bold">{clip.title}</span> <span className="whitespace-nowrap">{range(clip)}</span>
        </h4>
        <p className="mt-[6px] text-[15px] leading-[17px] text-[#5f5f5f]">
          {clip.status === 'user' ? 'Clip you created.' : `AI found this moment, ${pct(clip.confidence)} sure.`}
        </p>
        <div className="mt-auto pt-[10px] flex flex-wrap gap-[10px]">
          <Button className="w-[72px]" aria-label={`Share clip: ${clip.title}`} onClick={() => onAction('share', clip)}>
            Share
          </Button>
          <Button className="w-[61px]" aria-label={`Edit clip: ${clip.title}`} onClick={() => onAction('edit', clip)}>
            Edit
          </Button>
          <Button className="w-[59px]" aria-label={`Hide clip: ${clip.title}`} onClick={() => onAction('hide', clip)}>
            Hide
          </Button>
          {clip.status !== 'user' && (
            <Button className="w-[73px]" aria-label={`Ignore clip: ${clip.title}`} onClick={() => onAction('ignore', clip)}>
              Ignore
            </Button>
          )}
          {clip.status === 'suggested' && (
            <Button variant="primary" className="w-[133px]" aria-label={`Review clip: ${clip.title}`} onClick={() => onAction('review', clip)}>
              Review clip
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

/** Collapsed line for hidden or ignored clips, with a link-style restore. */
function CollapsedClip({ clip, onAction }) {
  const kind = clip.status === 'user' ? 'Your Clip' : 'Suggested Clip'
  const state = clip.ignored ? 'Ignored' : 'Hidden'
  return (
    <li className="text-[15px] leading-[17px]">
      <span className="font-bold">{kind}</span> ({state})  -  <span className="font-bold">{clip.title}</span>{' '}
      {range(clip)}
      <button
        type="button"
        className="ml-[14px] text-[14px] text-[#0B6FA4] underline cursor-pointer"
        aria-label={`${clip.ignored ? 'Restore' : 'Show'} clip: ${clip.title}`}
        onClick={() => onAction(clip.ignored ? 'restore' : 'show', clip)}
      >
        {clip.ignored ? 'Restore' : 'Show'}
      </button>
    </li>
  )
}

export default function VideoCard({ video, expanded, onToggle, onAction, toggleRef }) {
  const regionId = useId()
  const headingId = useId()
  const isNew = video.status === 'new'
  const processing = video.status === 'processing'
  const locked = isNew || processing
  const visible = video.clips.filter((c) => !c.hidden && !c.ignored)
  const collapsed = video.clips.filter((c) => c.hidden || c.ignored)
  const toReview = video.clips.filter((c) => c.status === 'suggested' && !c.ignored).length
  const hasClips = video.clips.length > 0
  const meta = [formatDuration(video.length), video.year].filter(Boolean).join('    ')

  return (
    <article
      aria-labelledby={headingId}
      className="relative w-full max-w-[744px] rounded-[14px] border border-[#797979] bg-white shadow-[5px_5px_2.5px_rgba(0,0,0,0.15)]"
    >
      {/* Everything under the overlay is inert until the info is reviewed. */}
      <div inert={locked} aria-hidden={locked || undefined} className={processing ? 'opacity-60' : ''}>
        <div className="relative pt-[20px] pl-[13px] pr-[20px] pb-[20px] min-h-[173px]">
          <div className="flex justify-between gap-[16px] max-md:flex-col max-md:gap-[2px]">
            <h3 id={headingId} className="text-[20px] leading-[23px] font-normal">
              {video.title}
            </h3>
            <p className="text-[15px] leading-[17px] mt-[3px] whitespace-pre text-right max-md:text-left">{meta}</p>
          </div>
          <p className="mt-[10px] text-[15px] leading-[19.5px] max-w-[640px] min-h-[59px] pr-[64px] max-md:pr-0">
            {video.description || <span className="text-[#5f5f5f]">{video.note || 'No description yet.'}</span>}
          </p>
          <div className="mt-[10px] flex flex-wrap gap-[10px] pr-[64px]">
            <Button className="w-[72px]" aria-label={`Share ${video.title}`} onClick={() => onAction('share')}>
              Share
            </Button>
            <Button className="w-[61px]" aria-label={`Edit info for ${video.title}`} onClick={() => onAction('edit')}>
              Edit
            </Button>
            <Button
              className="w-[160px]"
              aria-pressed={video.sensitive}
              onClick={() => onAction('sensitive')}
            >
              <Checkbox checked={video.sensitive} />
              Sensitive video
            </Button>
          </div>
          <PlayToggle
            size={50}
            label={`Play ${video.title}`}
            onClick={() => onAction('play')}
            className="absolute right-[20px] bottom-[20px]"
          />
        </div>

        {hasClips && (
          <>
            <div className="border-t border-[#797979]" />
            <h3 className="m-0">
              <button
                ref={toggleRef}
                type="button"
                aria-expanded={expanded}
                aria-controls={regionId}
                onClick={onToggle}
                className="w-full flex items-center justify-between gap-[12px] pt-[11px] pb-[12px] pl-[16px] pr-[20px] text-left text-[15px] leading-[17px] cursor-pointer rounded-b-[14px] hover:bg-[#f6f9fb]"
              >
                <span>
                  View Video Clips<span className="ml-[24px]" />
                  {toReview > 0
                    ? `(${toReview} suggested clip${toReview === 1 ? '' : 's'} to approve)`
                    : `(${video.clips.length} clip${video.clips.length === 1 ? '' : 's'})`}
                  <span className="sr-only">, {video.title}</span>
                </span>
                <Chevron up={expanded} />
              </button>
            </h3>
            <div id={regionId} role="region" aria-labelledby={headingId} hidden={!expanded}>
              <ul className="pt-[5px] pl-[16px] pr-[20px] pb-[36px] flex flex-col gap-[30px] list-none m-0 max-md:pl-[12px] max-md:pr-[12px]">
                {visible.map((c) => (
                  <ClipRow key={c.id} clip={c} onAction={onAction} />
                ))}
                {collapsed.map((c) => (
                  <CollapsedClip key={c.id} clip={c} onAction={onAction} />
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      {isNew && (
        <div className="absolute inset-0 rounded-[14px] bg-[#FFF7CD]/74 flex justify-center items-start">
          <span className="sr-only">{video.title}: new video. Suggested information needs review.</span>
          <Button
            size="lg"
            className="w-[295px] max-w-[calc(100%-24px)]"
            style={{ marginTop: hasClips ? 86 : 66 }}
            aria-label={`Review suggested information for ${video.title}`}
            onClick={() => onAction('review-info')}
          >
            Review suggested information
          </Button>
        </div>
      )}
      {processing && (
        <div className="absolute inset-0 rounded-[14px] bg-[#EFEFEF]/80 grid place-items-center text-center px-[24px]">
          <p role="status" className="text-[15px] leading-[19px] text-[#333]">
            <span className="font-bold">{video.title}</span>
            <br />
            Digitized. Our AI is still finding moments in this video. Check back soon.
          </p>
        </div>
      )}
    </article>
  )
}
