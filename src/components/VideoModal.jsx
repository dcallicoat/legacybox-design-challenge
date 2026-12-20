import { useId, useRef, useState } from 'react'
import Modal, { Field, ModalActions, inputClass, textareaClass } from './Modal'
import { Button, Checkbox } from './ui'
import { ClipTimeline, ControlColumn, VideoScreen, VideoTimeline, usePlayback } from './player'
import { formatTime, pct } from '../data/videos'

/**
 * One modal for a whole video. Modes:
 *  play    – Play Video Modal (Edit / Close Video, Start New Clip)
 *  edit    – Edit Video Info Modal (Cancel / Save Info)
 *  approve – Approve Video Info Modal (Approve Later / Save & Approve Information)
 *  create  – Create New Video Clip (entered from play via Start New Clip)
 */
export default function VideoModal({ video, initialMode, onClose, onSave, onApprove, onCreateClip, onToggleSensitive }) {
  const [mode, setMode] = useState(initialMode)
  const player = usePlayback({ max: video.length })
  const screenRef = useRef(null)
  const playRef = useRef(null)
  const ids = { title: useId(), year: useId(), desc: useId(), clip: useId() }

  const [form, setForm] = useState({ title: video.title, year: video.year, description: video.description })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // New-clip state
  const [clip, setClip] = useState(null) // { start, end, recording, title, window }
  const startClip = () => {
    const start = Math.floor(player.time)
    setClip({ start, end: start + 1, recording: true, title: '' })
    player.setPlaying(true)
    setMode('create')
  }
  const recordingEnd = clip?.recording ? Math.max(clip.start + 1, player.time) : clip?.end
  const winStart = clip ? Math.max(0, clip.start - 57) : 0
  const winEnd = clip ? Math.min(video.length, Math.max(clip.start + 95, recordingEnd + 30)) : 0

  const showHours = video.length >= 3600
  const meta = [video.title, video.year].filter(Boolean).join('  -  ')

  const titles = {
    play: video.title,
    edit: `Edit:  ${video.title}`,
    approve: 'Approve Suggested Information',
    create: 'Create New Video Clip',
  }
  const subtitles = {
    approve: '(Suggested information may be inaccurate.  Please verify.)',
    create: clip?.recording
      ? '(Click Stop New Clip to set the end of your clip.  Endpoints are adjustable.)'
      : '(Drag the green endpoints to adjust your clip.)',
  }

  const media = (
    <div className="flex gap-[10px] mt-[21px] max-md:flex-col">
      <VideoScreen screenRef={screenRef} title={video.title} time={player.time} playing={player.playing} showHours={showHours} />
      <ControlColumn player={player} title={video.title} screenRef={screenRef} playRef={playRef}>
        {mode === 'play' && (
          <Button variant="primary" className="w-[156px] mt-[18px] max-md:mt-0" onClick={startClip}>
            Start new clip
          </Button>
        )}
        {mode === 'create' && clip?.recording && (
          <Button
            variant="danger"
            className="w-[154px] mt-[18px] max-md:mt-0"
            onClick={() => {
              setClip((c) => ({ ...c, end: Math.max(c.start + 1, Math.round(player.time)), recording: false }))
              player.setPlaying(false)
            }}
          >
            Stop new clip
          </Button>
        )}
      </ControlColumn>
    </div>
  )

  return (
    <Modal title={titles[mode]} subtitle={subtitles[mode]} onClose={onClose} initialFocusRef={playRef}>
      {media}

      {mode !== 'create' && (
        <div className="mt-[4px]">
          <VideoTimeline player={player} length={video.length} title={video.title} />
        </div>
      )}

      {mode === 'play' && (
        <>
          <p className="mt-[20px] text-[17px] leading-[20px] font-bold">{meta}</p>
          <p className="mt-[18px] text-[17px] leading-[1.3] text-black max-w-[804px] min-h-[66px]">
            {video.description || <span className="text-[#5f5f5f]">No description yet.</span>}
          </p>
          <ModalActions className="mt-[30px]">
            <Button size="lg" className="w-[98px]" onClick={() => setMode('edit')}>
              Edit
            </Button>
            <Button size="lg" variant="primary" className="w-[133px]" onClick={onClose}>
              Close video
            </Button>
          </ModalActions>
        </>
      )}

      {(mode === 'edit' || mode === 'approve') && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const info = { title: form.title.trim() || video.title, year: form.year.trim(), description: form.description.trim() }
            if (mode === 'approve') return onApprove(info)
            // Edit opened from the view modal returns to the view; opened directly, it closes.
            const backToView = initialMode === 'play'
            onSave(info, { keepOpen: backToView })
            if (backToView) setMode('play')
          }}
        >
          <div className="mt-[20px] grid grid-cols-2 gap-x-[14px] max-w-[804px] max-md:grid-cols-1 max-md:gap-y-[14px]">
            <Field label="Video Title" id={ids.title}>
              <input id={ids.title} className={inputClass} value={form.title} onChange={set('title')} required />
            </Field>
            <Field
              label="Year(s)"
              id={ids.year}
              hint={mode === 'approve' && video.yearConfidence != null ? `AI is ${pct(video.yearConfidence)} sure` : null}
            >
              <input id={ids.year} className={inputClass} value={form.year} onChange={set('year')} placeholder="e.g. 1994 or 1988–1992" />
            </Field>
          </div>
          <Field
            label="Description"
            id={ids.desc}
            className="mt-[17px] max-w-[804px]"
            hint={mode === 'approve' && video.descriptionConfidence != null ? `AI is ${pct(video.descriptionConfidence)} sure` : null}
          >
            <textarea
              id={ids.desc}
              className={textareaClass}
              value={form.description}
              onChange={set('description')}
              placeholder={video.note ? `${video.note} Add a description here.` : 'Add a description here'}
            />
          </Field>
          <ModalActions className="mt-[20px]">
            {mode === 'approve' && (
              <Button size="lg" className="w-[188px] mr-auto" aria-pressed={video.sensitive} onClick={onToggleSensitive}>
                <Checkbox checked={video.sensitive} />
                Sensitive video
              </Button>
            )}
            {mode === 'approve' ? (
              <>
                <Button size="lg" className="w-[148px]" onClick={onClose}>
                  Approve later
                </Button>
                <Button size="lg" variant="primary" type="submit" className="w-[252px]">
                  Save &amp; approve information
                </Button>
              </>
            ) : (
              <>
                <Button size="lg" className="w-[98px]" onClick={() => (initialMode === 'play' ? setMode('play') : onClose())}>
                  Cancel
                </Button>
                <Button size="lg" variant="primary" type="submit" className="w-[133px]">
                  Save info
                </Button>
              </>
            )}
          </ModalActions>
        </form>
      )}

      {mode === 'create' && clip && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const end = clip.recording ? Math.max(clip.start + 1, Math.round(player.time)) : clip.end
            onCreateClip({ start: clip.start, end, title: clip.title.trim() || `My clip at ${formatTime(clip.start)}` })
          }}
        >
          <div className="mt-[3px]">
            <ClipTimeline
              player={player}
              windowStart={winStart}
              windowEnd={winEnd}
              start={clip.start}
              end={recordingEnd}
              editable={!clip.recording}
              live={clip.recording}
              title="new clip"
              onRange={(s, en) => setClip((c) => ({ ...c, start: Math.round(s), end: Math.round(en) }))}
            />
          </div>
          <Field label="Clip Title" id={ids.clip} className="mt-[14px] max-w-[804px]">
            <input
              id={ids.clip}
              className={inputClass}
              value={clip.title}
              onChange={(e) => setClip((c) => ({ ...c, title: e.target.value }))}
              placeholder="Add a clip title here"
            />
          </Field>
          <ModalActions className="mt-[30px]">
            <Button
              size="lg"
              className="w-[158px]"
              onClick={() => {
                setClip(null)
                player.setPlaying(false)
                setMode('play')
              }}
            >
              Cancel this clip
            </Button>
            <Button size="lg" variant="primary" type="submit" className="w-[157px]">
              Save new clip
            </Button>
          </ModalActions>
        </form>
      )}
    </Modal>
  )
}
