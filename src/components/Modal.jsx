import { useEffect, useId, useRef } from 'react'
import { CloseX } from './ui'

/**
 * Native <dialog> opened with showModal(): gives us a focus trap, Escape to
 * close and an inert page behind it for free. 873px wide per the design.
 */
let openCount = 0

export default function Modal({ title, subtitle, onClose, children, initialFocusRef, width = 873, role }) {
  const ref = useRef(null)
  const pressedBackdrop = useRef(false)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    dialog.showModal()
    initialFocusRef?.current?.focus()
    openCount += 1
    document.documentElement.classList.add('overflow-hidden')
    return () => {
      openCount -= 1
      if (openCount === 0) document.documentElement.classList.remove('overflow-hidden')
      if (dialog.open) dialog.close()
      // Return focus to whatever opened us, if it still exists.
      if (opener && document.contains(opener)) opener.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault()
        // Stacked dialogs: React propagates the inner dialog's cancel to the outer one.
        if (e.target === ref.current) onClose()
      }}
      onPointerDown={(e) => {
        pressedBackdrop.current = e.target === ref.current
      }}
      onClick={(e) => {
        // Close only when the press both started and ended on the backdrop, so a
        // text-selection drag that ends outside the modal doesn't discard edits.
        if (e.target === ref.current && pressedBackdrop.current) onClose()
      }}
      style={{ width }}
      className="m-auto p-0 max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] rounded-[14px] border border-[#797979] bg-white text-[#333] shadow-[5px_5px_5px_rgba(0,0,0,0.15)] backdrop:bg-black/50"
    >
      <div className="relative pl-[25px] pr-[41px] pt-[20px] pb-[30px] max-md:px-[16px]">
        <div className="absolute right-[17px] top-[16px] max-md:right-[10px]">
          <CloseX onClick={onClose} />
        </div>
        <div className="flex flex-wrap items-baseline gap-x-[14px] pr-[24px] min-h-[23px]">
          <h2 id={titleId} className="text-[20px] leading-[23px] font-normal">
            {title}
          </h2>
          {subtitle && (
            <p id={descId} className="text-[15px] leading-[17px]">
              {subtitle}
            </p>
          )}
        </div>
        <div className="pl-[2px] max-md:pl-0">{children}</div>
      </div>
    </dialog>
  )
}

/** Right-aligned modal footer buttons, 15px apart. */
export function ModalActions({ children, className = '' }) {
  return <div className={`flex justify-end gap-[15px] flex-wrap ${className}`}>{children}</div>
}

export function Field({ label, hint, id, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[15px] leading-[17px]">
        {label}
        {hint && <span className="ml-[8px] text-[13px] text-[#5f5f5f]">{hint}</span>}
      </label>
      <div className="mt-[7px]">{children}</div>
    </div>
  )
}

export const inputClass =
  'w-full h-[44px] px-[10px] text-[17px] text-black bg-white border border-[#797979] rounded-[4px] placeholder:text-[#767676]'
export const textareaClass =
  'w-full h-[92px] px-[10px] pt-[10px] text-[17px] leading-[1.25] text-black bg-white border border-[#797979] rounded-[4px] resize-none placeholder:text-[#767676]'
