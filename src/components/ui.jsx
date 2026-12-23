// Small building blocks used on every page.

import { addDays } from '../lib/dates'
import { useEffect, useId, useRef, useState } from 'react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { Check, Plus, Trash2, X } from 'lucide-react'
import { AREAS, areaColor } from '../lib/constants'

/** The big heading at the top of a page, with room for buttons on the right. */
export function PageHead({ title, sub, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="title t-xl">{title}</h1>
        {sub && <p className="mt-1.5 text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

/** A card that fades up the first time it is seen. */
export function Card({ title, aside, className = '', delay = 0, children, ...rest }) {
  return (
    <motion.section
      className={`card ${className}`}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -40px' }}
      transition={{ duration: 0.45, delay, ease: [0.2, 0.7, 0.3, 1] }}
      {...rest}
    >
      {title && (
        <div className="mb-3 flex min-h-6 items-baseline justify-between gap-3">
          <h2 className="title t-md">{title}</h2>
          {aside && <div className="num text-right text-sm text-muted">{aside}</div>}
        </div>
      )}
      {children}
    </motion.section>
  )
}

/** A number that counts up when it first appears and glides when it changes. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-IN') }) {
  const ref = useRef(null)
  const shown = useRef(0)
  const formatRef = useRef(format)
  const still = useReducedMotion()

  useEffect(() => {
    formatRef.current = format
  })

  useEffect(() => {
    const write = (n) => {
      shown.current = n
      if (ref.current) ref.current.textContent = formatRef.current(n)
    }
    if (still) return write(value)
    const controls = animate(shown.current, value, { duration: 0.9, ease: 'easeOut', onUpdate: write })
    return () => controls.stop()
  }, [value, still])

  return (
    <span className="num" aria-label={format(value)}>
      <span ref={ref} aria-hidden="true">
        {format(0)}
      </span>
    </span>
  )
}

/** A circle that fills up. */
export function Ring({ percent, size = 64, stroke = 6, color = 'var(--pill)', children }) {
  const radius = (size - stroke) / 2
  return (
    <div className="relative grid flex-none place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        {percent > 0 && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: percent / 100 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        )}
      </svg>
      <span className="num relative">{children}</span>
    </div>
  )
}

export function Bar({ percent, color = 'var(--pill)', height = 8, label }) {
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-line"
      style={{ height }}
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className="h-full origin-left rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        whileInView={{ width: `${percent}%` }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </div>
  )
}

/** A round tick with its text; the text is struck through when done. */
export function Tick({ checked, onChange, label, children, strike = true, className = '' }) {
  return (
    <label className={`flex min-h-9 min-w-0 flex-1 items-center gap-3 ${className}`}>
      <input type="checkbox" className="peer sr-only" checked={Boolean(checked)} onChange={onChange} aria-label={label} />
      <span
        className={`grid size-6 flex-none place-items-center rounded-full border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${checked ? 'border-transparent bg-pill text-pill-ink' : 'border-muted'}`}
      >
        {checked && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
            <Check size={14} strokeWidth={3} />
          </motion.span>
        )}
      </span>
      <span className={`min-w-0 flex-1 transition-opacity ${checked && strike ? 'line-through opacity-60' : ''}`}>{children}</span>
    </label>
  )
}

export function DeleteButton({ label, onClick, small }) {
  return (
    <button type="button" className="icon-btn" aria-label={`Delete ${label}`} title="Delete" onClick={onClick}>
      {small ? <X size={15} /> : <Trash2 size={16} />}
    </button>
  )
}

/** One-line "type and add" form. Extra fields go in as children. */
export function QuickAdd({ placeholder, onAdd, children, button = 'Add' }) {
  const [text, setText] = useState('')
  return (
    <form
      className="mt-3 flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return
        onAdd(text.trim())
        setText('')
      }}
    >
      <input
        className="field min-w-32 flex-1"
        placeholder={placeholder}
        aria-label={placeholder}
        value={text}
        maxLength={200}
        onChange={(event) => setText(event.target.value)}
      />
      {children}
      <button className="btn btn-soft" disabled={!text.trim()}>
        <Plus size={16} /> {button}
      </button>
    </form>
  )
}

export function AreaSelect({ value, onChange, className = 'field', ...rest }) {
  return (
    <select className={className} value={value} onChange={(event) => onChange(event.target.value)} aria-label="Area" {...rest}>
      {AREAS.map((area) => (
        <option key={area}>{area}</option>
      ))}
    </select>
  )
}

export function AreaTag({ area }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted">
      <span className="size-2 rounded-full" style={{ background: areaColor(area) }} />
      {area}
    </span>
  )
}

export function Empty({ children, action }) {
  return (
    <div className="grid justify-items-center gap-3 px-4 py-7 text-center text-muted">
      <p className="max-w-sm">{children}</p>
      {action}
    </div>
  )
}

/** A row of buttons where one is chosen. The black pill slides between them. */
export function Tabs({ options, value, onChange, label }) {
  const id = useId()
  return (
    <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-soft p-1" role="group" aria-label={label}>
      {options.map((option) => {
        const { id: key, label: text } = typeof option === 'string' ? { id: option, label: option } : option
        const active = key === value
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            className={`relative min-h-9 flex-none rounded-full px-4 transition-colors ${active ? 'text-pill-ink' : 'text-muted hover:text-ink'}`}
            onClick={() => onChange(key)}
          >
            {active && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
            <span className="relative">{text}</span>
          </button>
        )
      })}
    </div>
  )
}

/** A pop-up built on <dialog>, so Escape and keyboard focus work by themselves. */
export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`max-h-[90dvh] w-[calc(100vw-1.5rem)] overflow-y-auto rounded-3xl border border-line bg-panel p-5 sm:p-6 ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => event.target === ref.current && onClose()}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="title t-lg">{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  )
}

/** Save and Cancel (and maybe Delete) at the bottom of a form in a Modal. */
export function FormActions({ onCancel, onDelete, save = 'Save' }) {
  return (
    <div className="mt-5 flex flex-wrap justify-end gap-2">
      {onDelete && (
        <button type="button" className="btn mr-auto text-danger hover:bg-soft" onClick={onDelete}>
          Delete
        </button>
      )}
      <button type="button" className="btn btn-soft" onClick={onCancel}>
        Cancel
      </button>
      <button className="btn btn-main">{save}</button>
    </div>
  )
}

/** Today, Yesterday, or any earlier date. Future days cannot be picked. */
export function DayChooser({ day, today, onChange, label }) {
  const yesterday = addDays(today, -1)
  return (
    <div className="flex flex-wrap items-center gap-2">
      {[
        [today, 'Today'],
        [yesterday, 'Yesterday'],
      ].map(([key, name]) => (
        <button key={name} type="button" className="chip min-h-9 px-3 text-sm" aria-pressed={day === key} onClick={() => onChange(key)}>
          {name}
        </button>
      ))}
      <input className="field min-h-9 w-40 py-1" type="date" max={today} aria-label={`${label} date`} value={day} onChange={(e) => e.target.value && e.target.value <= today && onChange(e.target.value)} />
    </div>
  )
}
