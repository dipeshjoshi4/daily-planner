// Hand-made SVG and CSS charts. Hovering, tapping or tabbing to a mark shows
// its exact value in the line under the chart, so it works on phones too.

import { useId, useState } from 'react'
import { motion } from 'motion/react'
import { percent } from '../lib/stats'

const grow = { duration: 0.7, ease: [0.2, 0.7, 0.3, 1] }

const hoverProps = (index, setActive) => ({
  tabIndex: 0,
  onPointerEnter: () => setActive(index),
  onPointerLeave: () => setActive(null),
  onFocus: () => setActive(index),
  onBlur: () => setActive(null),
})

const Readout = ({ children }) => <p className="num mt-2 min-h-5 text-sm text-muted">{children}</p>

/** Bars with a solid "done" part and a pale "left" part on top. */
export function DoneLeftBars({ days }) {
  const [active, setActive] = useState(null)
  const max = Math.max(1, ...days.map((d) => d.total))
  return (
    <div>
      <div className="flex h-36 items-end gap-2.5 sm:gap-4">
        {days.map((day, i) => (
          <div
            key={day.label}
            role="img"
            aria-label={`${day.label}: ${day.done} of ${day.total} done`}
            className="flex h-full flex-1 flex-col justify-end gap-[2px] rounded-lg"
            {...hoverProps(i, setActive)}
          >
            <motion.div
              className="rounded-[4px] bg-accent"
              style={{ opacity: 0.55 }}
              initial={{ height: 0 }}
              whileInView={{ height: `${((day.total - day.done) / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ ...grow, delay: i * 0.05 + 0.2 }}
            />
            <motion.div
              className="rounded-[4px] bg-pill"
              initial={{ height: 0 }}
              whileInView={{ height: `${(day.done / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ ...grow, delay: i * 0.05 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2.5 text-center text-sm text-muted sm:gap-4">
        {days.map((day, i) => (
          <span key={day.label} className={`flex-1 ${i === active || day.isToday ? 'font-semibold text-ink' : ''}`}>
            {day.label.slice(0, 1)}
          </span>
        ))}
      </div>
      <Readout>
        {active !== null ? (
          `${days[active].label}: ${days[active].done} of ${days[active].total} done`
        ) : (
          <span className="flex gap-4">
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-[3px] bg-pill" /> Done
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-[3px] bg-accent opacity-55" /> Left
            </span>
          </span>
        )}
      </Readout>
    </div>
  )
}

/** One series of plain bars, for example study hours or spending by week. */
export function SimpleBars({ items, format, color = 'var(--pill)', height = 120, target }) {
  const [active, setActive] = useState(null)
  const max = Math.max(1, target ?? 0, ...items.map((i) => i.value))
  return (
    <div>
      <div className="relative flex items-end gap-2.5" style={{ height }}>
        {target > 0 && (
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted" style={{ bottom: `${(target / max) * 100}%` }} />
        )}
        {items.map((item, i) => (
          <div
            key={item.label}
            role="img"
            aria-label={`${item.label}: ${format(item.value)}`}
            className="flex h-full flex-1 items-end rounded-lg"
            {...hoverProps(i, setActive)}
          >
            <motion.div
              className="min-h-[3px] w-full rounded-t-[4px]"
              style={{ background: color, opacity: active === null || active === i ? 1 : 0.5 }}
              initial={{ height: 0 }}
              whileInView={{ height: `${(item.value / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ ...grow, delay: i * 0.05 }}
            />
          </div>
        ))}
      </div>
      <div className="num mt-2 flex gap-2.5 text-center text-sm text-muted">
        {items.map((item) => (
          <span key={item.label} className="flex-1 truncate">
            {item.label}
          </span>
        ))}
      </div>
      <Readout>{active !== null ? `${items[active].label}: ${format(items[active].value)}` : target > 0 ? `Dashed line: daily target, ${format(target)}` : ''}</Readout>
    </div>
  )
}

/** A smooth path through points that never overshoots up or down. */
function smoothPath(points) {
  return points.reduce((path, [x, y], i) => {
    if (i === 0) return `M${x},${y}`
    const [px, py] = points[i - 1]
    const mid = (px + x) / 2
    return `${path} C${mid},${py} ${mid},${y} ${x},${y}`
  }, '')
}

/** A line that draws itself, with a soft fill. Days with no value are skipped. */
export function AreaGraph({ items, min, max, format }) {
  const id = useId()
  const [active, setActive] = useState(null)
  const W = 400
  const H = 130
  const x = (i) => 6 + (i / (items.length - 1)) * (W - 12)
  const y = (value) => H - 12 - ((value - min) / (max - min)) * (H - 28)
  const points = items.map((item, i) => (item.value === null ? null : [x(i), y(item.value)])).filter(Boolean)
  const line = smoothPath(points)
  const picked = active !== null && items[active]

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={items.filter((i) => i.value !== null).map((i) => `${i.label}: ${format(i.value)}`).join(', ')}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={H - 2} y2={H - 2} stroke="var(--line)" />
        {points.length > 1 && (
          <>
            <motion.path
              d={`${line} L${points.at(-1)[0]},${H - 2} L${points[0][0]},${H - 2} Z`}
              fill={`url(#${id})`}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.9 }}
            />
            <motion.path
              d={line}
              fill="none"
              stroke="var(--pill)"
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, ease: 'easeInOut' }}
            />
          </>
        )}
        {points.length === 1 && <circle cx={points[0][0]} cy={points[0][1]} r="5" fill="var(--pill)" />}
        {picked?.value && (
          <>
            <line x1={x(active)} x2={x(active)} y1="6" y2={H - 2} stroke="var(--muted)" strokeDasharray="3 3" />
            <circle cx={x(active)} cy={y(picked.value)} r="5" fill="var(--pill)" stroke="var(--panel)" strokeWidth="2" />
          </>
        )}
        {items.map((item, i) => (
          <rect
            key={item.label}
            x={x(i) - W / items.length / 2}
            width={W / items.length}
            y="0"
            height={H}
            fill="transparent"
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
          />
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-sm text-muted">
        {picked ? (
          <span className="num">
            {picked.label}: {picked.value === null ? 'not noted' : format(picked.value)}
          </span>
        ) : (
          <>
            <span>{items[0].label}</span>
            <span>{items.at(-1).label}</span>
          </>
        )}
      </div>
    </div>
  )
}

/** A donut with its names and shares listed next to it. */
export function Donut({ items, color, centre }) {
  const [active, setActive] = useState(null)
  const shown = items.filter((item) => item.value > 0)
  const total = shown.reduce((sum, item) => sum + item.value, 0)
  const R = 44
  const around = 2 * Math.PI * R
  const startOf = (i) => (shown.slice(0, i).reduce((sum, item) => sum + item.value, 0) / total) * around

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
      <div className="relative size-36 flex-none">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
          {shown.map((item, i) => {
            const share = (item.value / total) * around
            return (
              <motion.circle
                key={item.label}
                cx="60"
                cy="60"
                r={R}
                fill="none"
                stroke={color(item.label)}
                strokeWidth={active === i ? 20 : 16}
                strokeDashoffset={-startOf(i)}
                initial={{ strokeDasharray: `0 ${around}` }}
                whileInView={{ strokeDasharray: `${Math.max(1, share - 2)} ${around}` }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: i * 0.08, ease: 'easeOut' }}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <b className="title num t-md">{active === null ? total : shown[active].value}</b>
          <span className="text-xs text-muted">{active === null ? centre : shown[active].label}</span>
        </div>
      </div>
      <ul className="grid min-w-36 flex-1 gap-1 text-sm">
        {shown.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <i className="size-2.5 rounded-full" style={{ background: color(item.label) }} />
            <span className="flex-1">{item.label}</span>
            <span className="num text-muted">{percent(item.value, total)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** One long bar split by category. */
export function StackedBar({ items, color, format }) {
  const [active, setActive] = useState(null)
  const total = items.reduce((sum, item) => sum + item.value, 0)
  if (!total) return null
  return (
    <div>
      <div className="flex h-5 gap-[2px] overflow-hidden rounded-full">
        {items.map((item, i) => (
          <motion.div
            key={item.label}
            role="img"
            aria-label={`${item.label}: ${format(item.value)}`}
            className="h-full rounded-[3px]"
            style={{ background: color(item.label), opacity: active === null || active === i ? 1 : 0.45 }}
            initial={{ width: 0 }}
            animate={{ width: `${(item.value / total) * 100}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            {...hoverProps(i, setActive)}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {items.map((item, i) => (
          <li key={item.label} className={`flex items-center gap-1.5 ${active === i ? 'font-semibold' : 'text-muted'}`}>
            <i className="size-2.5 rounded-full" style={{ background: color(item.label) }} />
            {item.label} <span className="num">{format(item.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Squares for each day: one row per habit, newest day on the right. */
export function HabitGrid({ rows, days, dayLabel, onToggle }) {
  return (
    <div className="grid gap-1.5">
      {rows.map((row, r) => (
        <div key={row.id} className="grid gap-1 sm:gap-1.5" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
          {days.map((key, i) => {
            const done = row.isDone(key)
            return (
              <motion.button
                key={key}
                type="button"
                disabled={!onToggle}
                aria-pressed={done}
                aria-label={`${row.name}, ${dayLabel(key)}: ${done ? 'done' : 'not done'}`}
                title={`${row.name}, ${dayLabel(key)}`}
                className={`aspect-square max-h-9 w-full rounded-[28%] transition-colors disabled:cursor-default disabled:opacity-100 ${done ? 'bg-pill' : 'bg-line hover:bg-muted/50'}`}
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, delay: i * 0.02 + r * 0.03 }}
                onClick={() => onToggle?.(row.id, key)}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
