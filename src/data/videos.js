import library from './library.json'

/** "1:58:00" | "4:12" -> seconds */
export function parseTime(str) {
  if (!str) return 0
  return str.split(':').map(Number).reduce((acc, n) => acc * 60 + n, 0)
}

/** seconds -> "4:12" or "1:12:05" (hours shown when >= 1h or forceHours) */
export function formatTime(sec, forceHours = false) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  if (h > 0 || forceHours) return `${h}:${String(m).padStart(2, '0')}:${r}`
  return `${m}:${r}`
}

/** seconds -> "4 minutes 12 seconds" for screen readers */
export function spokenTime(sec) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const parts = []
  if (h) parts.push(`${h} hour${h === 1 ? '' : 's'}`)
  if (m) parts.push(`${m} minute${m === 1 ? '' : 's'}`)
  if (r || parts.length === 0) parts.push(`${r} second${r === 1 ? '' : 's'}`)
  return parts.join(' ')
}

/** seconds -> "1 hr 58 min" */
export function formatDuration(sec) {
  const h = Math.floor(sec / 3600)
  const m = Math.round((sec % 3600) / 60)
  if (h && m) return `${h} hr ${m} min`
  if (h) return `${h} hr`
  return `${m} min`
}

/** AI year guesses below this confidence are shown as "About YYYY". */
const SURE_YEAR = 0.85

function yearText(est) {
  if (!est) return ''
  return est.confidence >= SURE_YEAR ? String(est.value) : `About ${est.value}`
}

export const pct = (c) => `${Math.round(c * 100)}%`

export function buildVideos() {
  return library.tapes.map((tape) => {
    const length = parseTime(tape.length)
    const processing = tape.ai_status !== 'done'
    return {
      id: `tape-${tape.tape}`,
      tape: tape.tape,
      title: tape.label || `Untitled tape ${tape.tape}`,
      length,
      year: yearText(tape.estimated_year),
      yearConfidence: tape.estimated_year?.confidence ?? null,
      description: tape.summary?.text ?? '',
      descriptionConfidence: tape.summary?.confidence ?? null,
      note: tape.note ?? '',
      // Every tape was just digitized: it starts as "new", waiting on review.
      status: processing ? 'processing' : 'new',
      sensitive: false,
      clips: (tape.moments ?? [])
        .map((m, i) => {
          const start = parseTime(m.at)
          return {
            id: `tape-${tape.tape}-clip-${i + 1}`,
            title: m.title,
            start,
            end: start + m.length_s,
            confidence: m.confidence,
            // suggested | approved | edited | user
            status: 'suggested',
            hidden: false,
            ignored: false,
          }
        })
        .sort((a, b) => a.start - b.start),
    }
  })
}

export const family = library.family

/** "Maureen Brennan (Kate's mother, 78, watches on an iPad)" -> { name, detail } */
export const invited = library.invited.map((s, i) => {
  const m = s.match(/^([^(]+)\((.*)\)$/)
  return { id: `person-${i}`, name: (m ? m[1] : s).trim(), detail: m ? m[2] : '' }
})
