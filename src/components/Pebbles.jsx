import { useId } from 'react'
import { motion } from 'motion/react'
import { percent } from '../lib/stats'

// Size and place of each stone, bottom to top. Same order as SECTIONS.
const STONES = [
  { rx: 96, ry: 33, y: 226, x: 130, tilt: 0 },
  { rx: 79, ry: 28, y: 171, x: 135, tilt: -2 },
  { rx: 66, ry: 25, y: 123, x: 127, tilt: 2 },
  { rx: 52, ry: 21, y: 81, x: 133, tilt: -3 },
  { rx: 39, ry: 17, y: 46, x: 129, tilt: 3 },
]

/** The stack of stones on the Today page. Each one fills as its part gets done. */
export function Pebbles({ sections, className = '' }) {
  const id = useId()
  return (
    <svg viewBox="0 0 260 280" className={className} role="img" aria-label={sections.map((s) => `${s.label}: ${s.done} of ${s.total}`).join(', ')}>
      <defs>
        <radialGradient id={`${id}shine`} cx="0.32" cy="0.2" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.1" />
        </radialGradient>
        {STONES.map((s, i) => (
          <clipPath key={i} id={`${id}clip${i}`}>
            <ellipse cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} />
          </clipPath>
        ))}
      </defs>
      <ellipse cx="130" cy="263" rx="102" ry="8" fill="#000" opacity="0.13" />
      {sections.map((section, i) => {
        const s = STONES[i]
        return (
          <motion.g
            key={section.id}
            initial={{ y: -70, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 170, damping: 15, delay: 0.12 + i * 0.11 }}
          >
            <g transform={`rotate(${s.tilt} ${s.x} ${s.y})`}>
              <ellipse cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill="var(--panel)" />
              <ellipse cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={section.color} opacity="0.38" />
              <g clipPath={`url(#${id}clip${i})`}>
                <motion.rect
                  x={s.x - s.rx}
                  y={s.y - s.ry}
                  height={s.ry * 2}
                  fill={section.color}
                  initial={{ width: 0 }}
                  animate={{ width: (s.rx * 2 * percent(section.done, section.total)) / 100 }}
                  transition={{ duration: 0.9, delay: 0.5, ease: 'easeOut' }}
                />
              </g>
              <ellipse cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={`url(#${id}shine)`} stroke="#000" strokeOpacity="0.14" />
            </g>
          </motion.g>
        )
      })}
    </svg>
  )
}

/** The same stones, tiny, as the logo. */
export function Logo({ size = 30 }) {
  return (
    <svg viewBox="8 6 48 52" width={size} height={size} aria-hidden="true">
      <ellipse cx="32" cy="48" rx="20" ry="7.5" fill="#8fb487" />
      <ellipse cx="32" cy="35" rx="15.5" ry="6.5" fill="#f0a3a8" />
      <ellipse cx="32" cy="23.5" rx="12" ry="5.5" fill="#ee8a3c" />
      <ellipse cx="32" cy="14" rx="8" ry="4.2" fill="#cbb592" />
    </svg>
  )
}
