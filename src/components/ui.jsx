import { forwardRef } from 'react'

/*
 * Button styles taken from the Axure export (data/styles.css + generated SVGs):
 *  - secondary: white -> #F5F5F5 gradient, #004579 border + text, uppercase 13px Arial
 *  - primary:   #015697 -> #053C69 gradient, white bold uppercase text
 *  - danger:    #C8102E, 5px radius (Stop New Clip)
 * Medium buttons are 31px tall, large modal buttons 40px tall with a 2px border.
 */
const variants = {
  secondary:
    'border border-[#004579] text-[#004579] bg-[linear-gradient(180deg,#ffffff_0%,#fcfcfc_28%,#fcfcfc_30%,#f5f5f5_100%)] hover:bg-[linear-gradient(180deg,#ffffff_0%,#eef4f9_100%)] active:bg-[#e3ecf4]',
    secondaryLg:
    'border-2 border-[#004579] text-[#004579] bg-[linear-gradient(180deg,#ffffff_0%,#fcfcfc_28%,#fcfcfc_30%,#f5f5f5_100%)] hover:bg-[linear-gradient(180deg,#ffffff_0%,#eef4f9_100%)] active:bg-[#e3ecf4]',
  primary:
    'font-bold text-white bg-[linear-gradient(180deg,#015697_0%,#053c69_100%)] hover:bg-[linear-gradient(180deg,#0167b3_0%,#064a82_100%)] active:bg-[#053c69]',
  danger: 'font-bold text-white bg-[#C8102E] hover:bg-[#a90d26] rounded-[5px]',
}

const sizes = {
  md: 'h-[31px]',
  lg: 'h-[40px]',
}

export const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', className = '', type = 'button', children, ...rest },
  ref,
) {
  const v = variant === 'secondary' && size === 'lg' ? 'secondaryLg' : variant
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-[6px] rounded-[4px] px-[6px] text-[13px] leading-none uppercase whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size]} ${variants[v]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
})

/** Green play circle / yellow pause circle used on cards, clips and modals. */
export const PlayToggle = forwardRef(function PlayToggle(
  { playing = false, size = 50, label, className = '', ...rest },
  ref,
) {
  const tri = size >= 90 ? [34, 39] : size >= 45 ? [22, 25] : [12, 14]
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={`shrink-0 rounded-full grid place-items-center cursor-pointer transition-[filter] hover:brightness-110 ${
        playing ? 'bg-[#F9DE00]' : 'bg-[#63A103]'
      } ${className}`}
      style={{ width: size, height: size }}
      {...rest}
    >
      {playing ? (
        <span aria-hidden="true" className="flex" style={{ gap: size * 0.07 }}>
          {[0, 1].map((i) => (
            <span
              key={i}
              className="bg-white border border-[#929292]"
              style={{ width: size * 0.165, height: size * 0.42 }}
            />
          ))}
        </span>
      ) : (
        <svg
          aria-hidden="true"
          width={tri[0]}
          height={tri[1]}
          viewBox="0 0 22 25"
          style={{ marginLeft: tri[0] * 0.18 }}
        >
          <path d="M21.6 13 .9 24.9C.4 25.2 0 24.9 0 24.3V.7C0 .1.4-.2.9.1L21.6 12c.5.3.5.7 0 1Z" fill="#fff" />
        </svg>
      )}
    </button>
  )
})

export function Checkbox({ checked }) {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 15 15" className="shrink-0">
      <rect x="0.5" y="0.5" width="14" height="14" rx="1.5" fill="#fff" stroke="#000" />
      {checked && <path d="M3.2 7.6 6.1 10.4 11.8 4.3" fill="none" stroke="#000" strokeWidth="1.8" />}
    </svg>
  )
}

export function Chevron({ up }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="14"
      viewBox="0 0 20 14"
      className={`shrink-0 transition-transform motion-reduce:transition-none ${up ? 'rotate-180' : ''}`}
    >
      <path d="M2 3.5 10 11 18 3.5" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function CloseX(props) {
  return (
    <button
      type="button"
      aria-label="Close"
      className="w-[28px] h-[24px] grid place-items-center rounded-[3px] bg-[linear-gradient(180deg,#015697_0%,#053c69_100%)] hover:brightness-125 cursor-pointer"
      {...props}
    >
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
        <path d="M1.5 1.5 10.5 10.5M10.5 1.5 1.5 10.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </button>
  )
}

/** Generated Legacybox wordmark: a keepsake box mark + lowercase wordmark. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-[10px]">
      <svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34">
        <rect width="34" height="34" rx="7" fill="#004579" />
        <path d="M8 12.5 17 8l9 4.5v10L17 27l-9-4.5z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M8 12.5 17 17l9-4.5M17 17v10" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12.5 10.2 21.5 14.7" stroke="#F9DE00" strokeWidth="2" />
      </svg>
      <span className="text-[26px] leading-none tracking-[-0.02em] text-[#1d2b36]">
        <span className="font-bold">legacy</span>box
      </span>
    </span>
  )
}
