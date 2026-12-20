import { useId, useMemo, useRef, useState } from 'react'
import Modal, { Field, ModalActions, inputClass } from './Modal'
import { Button } from './ui'
import ConfirmDialog from './ConfirmDialog'
import { ClipTimeline, ControlColumn, VideoScreen, clipWindow, usePlayback } from './player'
import { pct } from '../data/videos'

const statusLabel = {
  suggested: 'Suggested Clip',
  approved: 'Suggested Clip - Approved',
  edited: 'Suggested Clip - Edited',
}

/**
 * Clip modals. Modes:
 *  play    – Play Clip Modal (Edit / Close Clip). Plays from clip in to out.
 *  edit    – Edit Clip Modal (endpoints exposed, Cancel / Save)
 *  approve – Approve Suggested Clip (Ignore This Clip / Approve & Save Info)
 */
export default function ClipModal({ video, clip, initialMode, onClose, onSave, onIgnore }) {
  const [mode, setMode] = useState(initialMode)
  const [range, setRange] = useState({ start: clip.start, end: clip.end })
  const [title, setTitle] = useState(clip.title)
  const [confirmIgnore, setConfirmIgnore] = useState(false)
  const [windowStart, windowEnd] = useMemo(() => clipWindow(clip.start, clip.end, video.length), [clip, video.length])
  const player = usePlayback({
    min: windowStart,
    max: windowEnd,
    initial: range.start,
    stopAt: mode === 'play' ? range.end : undefined,
  })
  const screenRef = useRef(null)
  const playRef = useRef(null)
  const titleId = useId()

  const len = Math.round(range.end - range.start)
  const changed = title.trim() !== clip.title || Math.round(range.start) !== clip.start || Math.round(range.end) !== clip.end
  const tag = clip.status === 'user' ? null : `(${statusLabel[clip.status]})`

  const heading = {
    play: clip.title,
    edit: `Edit:  ${clip.title}`,
    approve: `Approve Suggested Clip - ${pct(clip.confidence)} Sure`,
  }[mode]
  const subtitle = mode === 'approve' ? '(Suggested information may be inaccurate.  Please verify.)' : tag

  const submit = (e) => {
    e.preventDefault()
    const patch = { title: title.trim() || clip.title, start: Math.round(range.start), end: Math.round(range.end) }
    let status = clip.status
    if (clip.status !== 'user') {
      // Approving without changes keeps "Approved"; any change marks it "Edited".
      if (changed) status = 'edited'
      else if (clip.status === 'suggested') status = 'approved'
    }
    onSave({ ...patch, status })
  }

  return (
    <Modal title={heading} subtitle={subtitle} onClose={onClose} initialFocusRef={playRef}>
      <div className="flex gap-[10px] mt-[21px] max-md:flex-col">
        <VideoScreen screenRef={screenRef} title={`${video.title} – ${clip.title}`} time={player.time} playing={player.playing} showHours={video.length >= 3600} />
        <ControlColumn player={player} title={clip.title} screenRef={screenRef} playRef={playRef} />
      </div>
      <div className="mt-[3px]">
        <ClipTimeline
          player={player}
          windowStart={windowStart}
          windowEnd={windowEnd}
          start={range.start}
          end={range.end}
          editable={mode !== 'play'}
          title={clip.title}
          onRange={(s, en) => setRange({ start: s, end: en })}
        />
      </div>

      {mode === 'play' ? (
        <>
          <p className="mt-[19px] text-[17px] leading-[20px]">
            <span className="font-bold">{clip.title}</span>  -  ({len} sec)
          </p>
          <ModalActions className="mt-[29px]">
            <Button size="lg" className="w-[98px]" onClick={() => setMode('edit')}>
              Edit
            </Button>
            <Button size="lg" variant="primary" className="w-[133px]" onClick={onClose}>
              Close clip
            </Button>
          </ModalActions>
        </>
      ) : (
        <form onSubmit={submit}>
          <Field label="Clip Title" id={titleId} className={`mt-[19px] ${mode === 'approve' ? 'max-w-[804px]' : 'max-w-[395px]'}`}>
            <input id={titleId} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} required />
          </Field>
          <p className="sr-only" aria-live="polite">
            Clip is {len} seconds long.
          </p>
          <ModalActions className="mt-[30px]">
            {mode === 'approve' ? (
              <>
                <Button size="lg" className="w-[158px]" onClick={() => setConfirmIgnore(true)}>
                  Ignore this clip
                </Button>
                <Button size="lg" variant="primary" type="submit" className="w-[196px]">
                  Approve &amp; save info
                </Button>
              </>
            ) : (
              <>
                <Button size="lg" className="w-[98px]" onClick={() => (initialMode === 'play' ? setMode('play') : onClose())}>
                  Cancel
                </Button>
                <Button size="lg" variant="primary" type="submit" className="w-[89px]">
                  Save
                </Button>
              </>
            )}
          </ModalActions>
        </form>
      )}
      {confirmIgnore && (
        <ConfirmDialog
          title="Remove this suggested clip?"
          message="This will remove the suggested clip but will not affect your video.  Your video remains safe."
          confirmLabel="Remove"
          onCancel={() => setConfirmIgnore(false)}
          onConfirm={onIgnore}
        />
      )}
    </Modal>
  )
}
