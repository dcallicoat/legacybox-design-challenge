import { useEffect, useReducer, useRef, useState } from 'react'
import { Logo } from './components/ui'
import VideoCard from './components/VideoCard'
import VideoModal from './components/VideoModal'
import ClipModal from './components/ClipModal'
import ShareModal from './components/ShareModal'
import ConfirmDialog from './components/ConfirmDialog'
import { buildVideos, family } from './data/videos'

function reducer(state, a) {
  const mapVideo = (fn) => state.videos.map((v) => (v.id === a.videoId ? fn(v) : v))
  const mapClip = (fn) => mapVideo((v) => ({ ...v, clips: v.clips.map((c) => (c.id === a.clipId ? fn(c) : c)) }))
  switch (a.type) {
    case 'approveVideo':
      return { ...state, videos: mapVideo((v) => ({ ...v, ...a.info, status: 'approved' })), expandedId: a.videoId }
    case 'updateVideo':
      return { ...state, videos: mapVideo((v) => ({ ...v, ...a.info })) }
    case 'toggleSensitive':
      return { ...state, videos: mapVideo((v) => ({ ...v, sensitive: !v.sensitive })) }
    case 'toggleExpanded':
      return { ...state, expandedId: state.expandedId === a.videoId ? null : a.videoId }
    case 'removeClip':
      return { ...state, videos: mapVideo((v) => ({ ...v, clips: v.clips.filter((c) => c.id !== a.clipId) })) }
    case 'updateClip':
      return { ...state, videos: mapClip((c) => ({ ...c, ...a.patch })) }
    case 'addClip':
      return {
        ...state,
        expandedId: a.videoId,
        videos: mapVideo((v) => ({
          ...v,
          clips: [...v.clips, { ...a.clip, id: `${v.id}-user-${Date.now()}`, status: "user", confidence: 1, hidden: false }].sort(
            (x, y) => x.start - y.start,
          ),
        })),
      }
    default:
      return state
  }
}

const sections = [
  { id: 'videos', label: 'My Videos' },
  { id: 'photos', label: 'My Photos' },
  { id: 'audio', label: 'My Audio Clips' },
]

function SideNav({ active, onChange }) {
  const refs = useRef([])
  const onKeyDown = (e, i) => {
    const n = sections.length
    const next = { ArrowDown: (i + 1) % n, ArrowRight: (i + 1) % n, ArrowUp: (i - 1 + n) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    refs.current[next].focus()
    onChange(sections[next].id)
  }
  return (
    <nav aria-label="My Media sections" className="w-[200px] shrink-0 pt-[32px] max-md:w-full max-md:pt-0 max-md:border-b max-md:border-[#c9c9c9]">
      <div role="tablist" aria-orientation="vertical" className="flex flex-col max-md:flex-row max-md:overflow-x-auto">
        {sections.map((s, i) => {
          const selected = active === s.id
          return (
            <button
              key={s.id}
              ref={(el) => (refs.current[i] = el)}
              role="tab"
              id={`tab-${s.id}`}
              aria-selected={selected}
              aria-controls={`panel-${s.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(s.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`text-left text-[15px] leading-[17px] py-[12px] pl-[20px] pr-[12px] border-l-[4px] cursor-pointer whitespace-nowrap max-md:border-l-0 max-md:border-b-[4px] max-md:px-[14px] ${
                selected ? 'border-[#004579] font-bold text-[#004579] bg-white' : 'border-transparent text-[#333] hover:bg-white/70'
              }`}
            >
              {s.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () => ({ videos: buildVideos(), expandedId: null }))
  const [section, setSection] = useState('videos')
  const [modal, setModal] = useState(null) // { kind: 'video'|'clip', mode, videoId, clipId }
  const [toast, setToast] = useState('')
  const [announce, setAnnounce] = useState('')
  const toggleRefs = useRef({})
  const pendingFocus = useRef(null)

  const say = (msg) => {
    setAnnounce('')
    requestAnimationFrame(() => setAnnounce(msg))
  }
  const showToast = (msg) => {
    setToast(msg)
    say(msg)
  }
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  // After the review modal closes, its trigger is gone: move focus to the card's clip toggle.
  useEffect(() => {
    if (modal || !pendingFocus.current) return
    const id = pendingFocus.current
    pendingFocus.current = null
    requestAnimationFrame(() => {
      const el = toggleRefs.current[id] ?? document.querySelector(`[data-card="${id}"] button`)
      el?.focus()
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
  }, [modal, state.videos])

  const video = modal && state.videos.find((v) => v.id === modal.videoId)
  const clip = modal?.clipId && video?.clips.find((c) => c.id === modal.clipId)
  const close = () => setModal(null)

  const cardAction = (v) => (action, c) => {
    const open = (kind, mode) => setModal({ kind, mode, videoId: v.id, clipId: c?.id })
    switch (action) {
      case 'review-info':
        return open('video', 'approve')
      // A clip that hasn't been approved yet always goes through the approval modal.
      case 'play':
        return c ? open('clip', c.status === 'suggested' ? 'approve' : 'play') : open('video', 'play')
      case 'edit':
        return c ? open('clip', c.status === 'suggested' ? 'approve' : 'edit') : open('video', 'edit')
      case 'review':
        return open('clip', 'approve')
      case 'sensitive':
        dispatch({ type: 'toggleSensitive', videoId: v.id })
        return say(`${v.title} ${v.sensitive ? 'is no longer' : 'marked as'} a sensitive video.`)
      case 'share':
        return open('share')
      case 'ignore':
        // Removing is permanent, so confirm first (no draft: Cancel just closes).
        return setModal({ kind: 'confirmIgnore', videoId: v.id, clipId: c.id })
      case 'hide':
      case 'show': {
        const patch = { hide: { hidden: true }, show: { hidden: false } }[action]
        dispatch({ type: 'updateClip', videoId: v.id, clipId: c.id, patch })
        // The row's button disappears; keep focus on the card's toggle.
        requestAnimationFrame(() => toggleRefs.current[v.id]?.focus())
        return say(`Clip “${c.title}” ${action === 'hide' ? 'hidden' : 'shown'}.`)
      }
    }
  }

  const needsReview = state.videos.filter((v) => v.status === 'new').length

  return (
    <div className="min-h-dvh flex flex-col bg-[#F4F4F4] text-[#333]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-[12px] focus:top-[12px] focus:z-50 focus:bg-white focus:px-[12px] focus:py-[8px] focus:rounded-[4px]">
        Skip to content
      </a>
      <header className="h-[80px] shrink-0 bg-[#D7D7D7] border-b border-[#797979] flex items-center justify-between px-[32px] max-md:h-[64px] max-md:px-[16px]">
        <a href="/" aria-label="Legacybox home" className="rounded-[4px]">
          <Logo />
        </a>
        <p className="text-[15px] max-md:hidden">{family}</p>
      </header>

      <div className="flex flex-1 max-md:flex-col">
        <SideNav active={section} onChange={setSection} />

        <main id="main" tabIndex={-1} className="flex-1 min-w-0 px-[32px] pt-[32px] pb-[64px] bg-white border-l border-[#d6d6d6] max-md:px-[12px] max-md:pt-[20px] max-md:border-l-0">
          {sections.map((s) => (
            <section key={s.id} id={`panel-${s.id}`} role="tabpanel" aria-labelledby={`tab-${s.id}`} hidden={section !== s.id}>
              {s.id === 'videos' ? (
                <>
                  <div className="max-w-[744px] mb-[24px]">
                    <h1 className="text-[24px] leading-[28px] font-normal">My Media: My Videos</h1>
                    <p className="text-[15px] mt-[6px]">
                      {state.videos.length} videos recently digitized.{' '}
                      {needsReview > 0 ? `${needsReview} need${needsReview === 1 ? 's' : ''} your review.` : 'All reviewed.'}
                    </p>
                  </div>
                  <ul className="flex flex-col gap-[24px] list-none m-0 p-0">
                    {state.videos.map((v) => (
                      <li key={v.id} data-card={v.id}>
                        <VideoCard
                          video={v}
                          expanded={state.expandedId === v.id}
                          onToggle={() => dispatch({ type: 'toggleExpanded', videoId: v.id })}
                          onAction={cardAction(v)}
                          toggleRef={(el) => (toggleRefs.current[v.id] = el)}
                        />
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="max-w-[744px]">
                  <h1 className="text-[24px] leading-[28px] font-normal">My Media: {s.label}</h1>
                  <p className="text-[15px] mt-[12px]">Coming soon. This prototype covers videos only.</p>
                </div>
              )}
            </section>
          ))}
        </main>
      </div>

      {modal?.kind === 'video' && video && (
        <VideoModal
          key={`${video.id}-${modal.mode}`}
          video={video}
          initialMode={modal.mode}
          onClose={close}
          onToggleSensitive={() => {
            dispatch({ type: 'toggleSensitive', videoId: video.id })
            say(`${video.title} ${video.sensitive ? 'is no longer' : 'marked as'} a sensitive video.`)
          }}
          onSave={(info, { keepOpen } = {}) => {
            dispatch({ type: 'updateVideo', videoId: video.id, info })
            say(`${info.title} info saved.`)
            if (!keepOpen) close()
          }}
          onApprove={(info) => {
            dispatch({ type: 'approveVideo', videoId: video.id, info })
            const n = video.clips.length
            say(`${info.title} approved.${n ? ` ${n} suggested clip${n === 1 ? '' : 's'} shown below.` : ''}`)
            pendingFocus.current = video.id
            close()
          }}
          onCreateClip={(c) => {
            dispatch({ type: 'addClip', videoId: video.id, clip: c })
            say(`New clip “${c.title}” saved.`)
            pendingFocus.current = video.id
            close()
          }}
        />
      )}
      {modal?.kind === 'clip' && video && clip && (
        <ClipModal
          key={`${clip.id}-${modal.mode}`}
          video={video}
          clip={clip}
          initialMode={modal.mode}
          onClose={close}
          onSave={(patch, { keepOpen } = {}) => {
            dispatch({ type: 'updateClip', videoId: video.id, clipId: clip.id, patch })
            say(`Clip “${patch.title}” ${patch.status === 'approved' ? 'approved' : 'saved'}.`)
            if (!keepOpen) close()
          }}
          draft={modal.draft}
          // One modal at a time: close the approval modal and hold the ignore
          // until the user confirms. Cancel brings the approval modal back.
          onIgnore={(draft) => setModal({ kind: 'confirmIgnore', videoId: video.id, clipId: clip.id, draft })}
        />
      )}

      {modal?.kind === 'confirmIgnore' && video && clip && (
        <ConfirmDialog
          title="Remove this suggested clip?"
          message="This will remove the suggested clip but will not affect your video.  Your video remains safe."
          confirmLabel="Remove"
          // From the approval modal, Cancel brings it back with unsaved edits; from the card it just closes.
          onCancel={() =>
            modal.draft ? setModal({ kind: 'clip', mode: 'approve', videoId: video.id, clipId: clip.id, draft: modal.draft }) : close()
          }
          onConfirm={() => {
            dispatch({ type: 'removeClip', videoId: video.id, clipId: clip.id })
            say(`Clip “${clip.title}” removed.`)
            pendingFocus.current = video.id
            close()
          }}
        />
      )}
      {modal?.kind === 'share' && video && (
        <ShareModal
          video={video}
          clip={clip || null}
          onClose={close}
          onCopied={() => say('Link copied.')}
          onShared={(names) => {
            showToast(`Shared “${clip ? clip.title : video.title}” with ${names}.`)
            close()
          }}
        />
      )}

      <div aria-live="polite" className="sr-only">
        {announce}
      </div>
      {toast && (
        <div aria-hidden="true" className="fixed left-1/2 -translate-x-1/2 bottom-[24px] z-40 bg-[#053c69] text-white text-[15px] px-[18px] py-[12px] rounded-[6px] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}
