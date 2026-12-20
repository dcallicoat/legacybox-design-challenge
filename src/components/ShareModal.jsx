import { useId, useMemo, useRef, useState } from 'react'
import Modal, { Field, ModalActions, inputClass, textareaClass } from './Modal'
import { Button, Checkbox, PlayToggle } from './ui'
import { formatDuration, formatTime, invited } from '../data/videos'

/**
 * Share a video or a single clip with family. Extends the modal design:
 * same frame, type scale, buttons and field styles as the edit/approve modals.
 */
export default function ShareModal({ video, clip, onClose, onShared, onCopied }) {
  const subject = clip ? clip.title : video.title
  const [people, setPeople] = useState(() => new Set())
  const [email, setEmail] = useState('')
  const [extra, setExtra] = useState([])
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [emailError, setEmailError] = useState('')
  const firstRef = useRef(null)
  const ids = { email: useId(), msg: useId(), link: useId(), err: useId(), group: useId() }

  const link = useMemo(() => {
    const slug = (clip ? `${video.id}-${clip.id.split('-').pop()}` : video.id).replace(/[^a-z0-9-]/gi, '')
    return `https://legacybox.com/s/${slug}`
  }, [video, clip])

  const toggle = (id) =>
    setPeople((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })

  const addEmail = () => {
    const v = email.trim()
    if (!v) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      setEmailError('Enter an email address like name@example.com.')
      return
    }
    setEmailError('')
    if (!extra.includes(v)) setExtra((x) => [...x, v])
    setEmail('')
  }

  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(link)
    } catch {
      /* clipboard can be blocked; the link is still selectable in the field */
    }
    setCopied(true)
    onCopied()
    setTimeout(() => setCopied(false), 2500)
  }

  const recipients = [...invited.filter((p) => people.has(p.id)).map((p) => p.name), ...extra]
  const names =
    recipients.length <= 2 ? recipients.join(' and ') : `${recipients.slice(0, -1).join(', ')} and ${recipients.at(-1)}`

  return (
    <Modal
      title={clip ? `Share Clip:  ${clip.title}` : `Share:  ${video.title}`}
      subtitle="(Only the people you choose can watch.)"
      onClose={onClose}
      initialFocusRef={firstRef}
      width={640}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (recipients.length) onShared(names)
        }}
      >
        {/* What is being shared */}
        <div className="mt-[21px] flex gap-[19px] items-start">
          <div className="relative w-[140px] h-[101px] shrink-0 bg-[#606060] grid place-items-center" aria-hidden="true">
            <PlayToggle size={28} label="" tabIndex={-1} className="pointer-events-none" />
          </div>
          <div className="min-w-0">
            <p className="text-[17px] leading-[20px] font-bold">{subject}</p>
            <p className="mt-[6px] text-[15px] leading-[17px]">
              {clip
                ? `From ${video.title}  ·  ${formatTime(clip.start)} - ${formatTime(clip.end)}  (${Math.round(clip.end - clip.start)} sec)`
                : [formatDuration(video.length), video.year].filter(Boolean).join('  ·  ')}
            </p>
            {video.sensitive && (
              <p className="mt-[10px] text-[15px] leading-[19px] bg-[#FFF7CD] border border-[#FFE561] px-[10px] py-[6px]">
                Marked as a sensitive video. Only the people you invite below can open it.
              </p>
            )}
          </div>
        </div>

        {/* Family */}
        <fieldset className="mt-[22px] border-0 p-0 m-0" aria-describedby={ids.group}>
          <legend className="text-[15px] leading-[17px] p-0">Share with family</legend>
          <p id={ids.group} className="sr-only">
            Choose one or more people.
          </p>
          <div className="mt-[7px] flex flex-col gap-[8px]">
            {invited.map((p, i) => {
              const on = people.has(p.id)
              return (
                <button
                  key={p.id}
                  ref={i === 0 ? firstRef : undefined}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(p.id)}
                  className={`flex items-center gap-[12px] w-full text-left min-h-[44px] px-[12px] rounded-[4px] border cursor-pointer ${
                    on ? 'border-[#004579] bg-[#eef4f9]' : 'border-[#797979] bg-white hover:bg-[#f6f9fb]'
                  }`}
                >
                  <Checkbox checked={on} />
                  <span className="text-[17px] text-black">{p.name}</span>
                  <span className="text-[13px] text-[#5f5f5f]">{p.detail}</span>
                </button>
              )
            })}
            {extra.map((e) => (
              <div key={e} className="flex items-center justify-between min-h-[44px] px-[12px] rounded-[4px] border border-[#004579] bg-[#eef4f9]">
                <span className="text-[17px] text-black">{e}</span>
                <button
                  type="button"
                  className="text-[14px] text-[#0B6FA4] underline cursor-pointer"
                  aria-label={`Remove ${e}`}
                  onClick={() => setExtra((x) => x.filter((y) => y !== e))}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </fieldset>

        <Field label="Add someone by email" id={ids.email} className="mt-[17px]">
          <div className="flex gap-[10px]">
            <input
              id={ids.email}
              type="email"
              autoComplete="off"
              className={inputClass}
              value={email}
              aria-invalid={!!emailError}
              aria-describedby={emailError ? ids.err : undefined}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addEmail()
                }
              }}
              placeholder="name@example.com"
            />
            <Button size="lg" className="w-[80px]" onClick={addEmail}>
              Add
            </Button>
          </div>
          {emailError && (
            <p id={ids.err} className="mt-[6px] text-[14px] text-[#C8102E]">
              {emailError}
            </p>
          )}
        </Field>

        <Field label="Message (optional)" id={ids.msg} className="mt-[17px]">
          <textarea
            id={ids.msg}
            className={`${textareaClass} !h-[72px]`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Found this on our old tapes: ${subject}`}
          />
        </Field>

        <Field label="Private link" id={ids.link} className="mt-[17px]">
          <div className="flex gap-[10px]">
            <input id={ids.link} readOnly className={`${inputClass} !text-[15px] bg-[#f5f5f5]`} value={link} onFocus={(e) => e.target.select()} />
            <Button size="lg" className="w-[118px]" onClick={copy}>
              {copied ? 'Copied' : 'Copy link'}
            </Button>
          </div>
        </Field>

        <ModalActions className="mt-[26px]">
          <Button size="lg" className="w-[98px]" onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" variant="primary" type="submit" className="w-[133px]" disabled={!recipients.length}>
            Send
          </Button>
        </ModalActions>
        {!recipients.length && (
          <p className="mt-[8px] text-right text-[13px] text-[#5f5f5f]">Choose someone to share with.</p>
        )}
      </form>
    </Modal>
  )
}
