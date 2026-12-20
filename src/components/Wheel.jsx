import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { INNER_PAGES, OUTER_PAGES } from '../lib/pages'
import { useT } from '../lib/i18n'

const CENTRE = 200

const point = (radius, degrees) => {
  const a = ((degrees - 90) * Math.PI) / 180
  return [CENTRE + radius * Math.cos(a), CENTRE + radius * Math.sin(a)]
}

/** The outline of one slice between two circles. */
function slicePath(inner, outer, from, to) {
  const [x1, y1] = point(outer, from)
  const [x2, y2] = point(outer, to)
  const [x3, y3] = point(inner, to)
  const [x4, y4] = point(inner, from)
  return `M${x1},${y1} A${outer},${outer} 0 0 1 ${x2},${y2} L${x3},${y3} A${inner},${inner} 0 0 0 ${x4},${y4} Z`
}

function Slices({ pages, inner, outer, textAt, fontSize, onPick }) {
  const { pathname } = useLocation()
  const t = useT()
  const step = 360 / pages.length
  return pages.map((page, i) => {
    const [x, y] = point(textAt, (i + 0.5) * step)
    const here = pathname === page.path
    return (
      <a key={page.path} href={`#${page.path}`} onClick={onPick} className="group outline-none" aria-current={here ? 'page' : undefined}>
        <path
          d={slicePath(inner, outer, i * step, (i + 1) * step)}
          className={`stroke-[1.5] transition-[fill] duration-200 group-hover:fill-pill group-focus-visible:fill-pill ${here ? 'fill-line' : 'fill-transparent'}`}
          stroke="var(--line)"
        />
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          style={{ fontSize: `calc(${fontSize}px * var(--wheel-text))`, fontStyle: 'var(--wheel-style)' }}
          className="title pointer-events-none fill-ink transition-[fill] group-hover:fill-pill-ink group-focus-visible:fill-pill-ink"
        >
          {t(page.name)}
        </text>
      </a>
    )
  })
}

/** The round menu. The intro shows only the inner six; the menu shows both rings. */
export function Wheel({ small, onPick, className = '' }) {
  return (
    <svg viewBox="0 0 400 400" className={`overflow-visible ${className}`} role="navigation" aria-label="Wheel menu">
      <circle cx={CENTRE} cy={CENTRE} r="194" fill="var(--panel)" />
      <circle cx={CENTRE} cy={CENTRE} r="194" fill="none" stroke="var(--ink)" strokeOpacity="0.75" strokeWidth="2" />
      {small ? (
        <Slices pages={INNER_PAGES} inner={0} outer={188} textAt={118} fontSize={31} onPick={onPick} />
      ) : (
        <>
          <Slices pages={OUTER_PAGES} inner={104} outer={188} textAt={147} fontSize={20} onPick={onPick} />
          <Slices pages={INNER_PAGES} inner={0} outer={104} textAt={68} fontSize={20} onPick={onPick} />
        </>
      )}
    </svg>
  )
}

/** Full-screen pop-up with the wheel. */
export function WheelMenu({ open, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    if (open) ref.current.showModal()
    else ref.current.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label="All pages"
      className="overflow-visible p-0"
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
    >
      {open && (
        <div className="wheel-in rounded-full shadow-[0_0_70px_12px_var(--accent)]">
          <Wheel className="size-[min(92vw,78dvh,36rem)]" onPick={onClose} />
        </div>
      )}
    </dialog>
  )
}
