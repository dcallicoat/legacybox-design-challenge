# Legacybox – Suggested Clip Approval prototype

Interactive prototype of the **My Media → My Videos** page, where a family reviews
AI-suggested information and clips for 12 newly digitized tapes (`src/data/library.json`).

React 19 + Tailwind CSS 4 + Vite. Sizes, colours and type are taken from the Axure export.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/ (Vercel: framework preset "Vite")
```

## Flow

1. Every tape starts in the **New video** state (yellow overlay). Tape 4 is still being processed by the AI; tape 5 has no suggestions.
2. **Review Suggested Information** opens the Approve Video Info modal, which shows how sure the AI is about the year and description. **Save & Approve** switches the card to the basic state and opens its clips. **Approve Later** leaves it as new.
3. Clip rows show their state: *Suggested – NN% sure* · *Approved* (approved with no changes) · *Edited* (title or endpoints changed) · *User generated* · *Hidden* (collapsed, with Show). **Ignore** (on the card or in the approval modal) asks to confirm, then removes the clip for good; the video itself is untouched.
4. Clip modals show a window around the clip (1.5× the clip length on each side), so the endpoints can be adjusted on long tapes. You can drag the green start/end handles and the red playhead, or move them with the arrow keys (1 s steps) and PageUp/PageDown (10 s steps).
5. **Start New Clip** in the Play Video modal starts recording at the playhead. **Stop New Clip** sets the end point, and you can still adjust both ends before saving.

Playback is simulated: a real-time clock moves the needle and timestamps.

## Accessibility (WCAG 2.2 AA)

- Modals are native `<dialog>` elements opened with `showModal()`. That gives a focus trap, Escape to close and an inert page behind. Focus returns to the control that opened the modal, or moves to the card's clip toggle when that control no longer exists.
- Cards in the New state make their content `inert` until reviewed. The clip list works as an accordion: the toggle has `aria-expanded` and controls a labelled region.
- The section nav is a vertical tablist with arrow, Home and End key support.
- Timeline handles are `role="slider"` elements with spoken time values.
- Status changes are announced through a polite live region.
- Contrast fixes that differ from the design: the white text on the green approved/edited badge uses `#4E8002` instead of `#63A103`, and the Show link uses `#0B6FA4` instead of `#1E98D7`. Both originals fall below 4.5:1.
