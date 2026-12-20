// The opening animation: your wishes float as words, swirl into a glowing
// ring, and the ring becomes the wheel menu.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { useData } from '../lib/store'
import { GOAL_IDEAS, HABIT_IDEAS } from '../lib/defaults'
import { Wheel } from '../components/Wheel'

// When each part starts, in seconds.
const SWIRL = 2.6
const RING = 4.4
const WHEEL = 5.9

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => n * n * (3 - 2 * n)
const between = (t, from, to) => smooth(clamp((t - from) / (to - from)))

/** Words spread over a loose grid so they rarely touch each other. */
function scatter(words, width, height) {
  const columns = width < 640 ? 2 : 4
  const rows = Math.ceil(words.length / columns)
  return words.map((text, i) => ({
    text,
    x: ((i % columns) + 0.5 + (Math.random() - 0.5) * 0.35) * (width / columns),
    y: (Math.floor(i / columns) + 0.5 + (Math.random() - 0.5) * 0.5) * (height / rows),
    size: (width < 640 ? 17 : 22) + Math.random() * (width < 640 ? 6 : 14),
    phase: Math.random() * 6.28,
  }))
}

function play(canvas, words, getRing, onWheel) {
  const context = canvas.getContext('2d')
  const ratio = Math.min(window.devicePixelRatio, 2)
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  canvas.width = width * ratio
  canvas.height = height * ratio
  context.scale(ratio, ratio)
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  const floating = scatter(words, width, height)
  const dust = Array.from({ length: 170 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 0.7 + Math.random() * 1.8,
    phase: Math.random() * 6.28,
  }))

  let frame = 0
  let start = null
  let wheelShown = false

  const draw = (ms) => {
    start ??= ms
    const t = (ms - start) / 1000
    const ring = getRing()
    context.clearRect(0, 0, width, height)

    // Moves a thing from where it floats to its place on the spinning ring.
    const place = (item, delay) => {
      const x = item.x + Math.sin(t * 0.7 + item.phase) * 9
      const y = item.y + Math.cos(t * 0.6 + item.phase) * 9
      const p = between(t, SWIRL + delay, RING + delay + 0.5)
      const angle = Math.atan2(y - ring.y, x - ring.x) + p * p * 7 + Math.max(0, t - RING) * 1.6
      const far = Math.hypot(x - ring.x, y - ring.y)
      const radius = far + (ring.radius - far) * p
      return { x: ring.x + Math.cos(angle) * radius, y: ring.y + Math.sin(angle) * radius, p }
    }

    const fadeOut = 1 - between(t, WHEEL, WHEEL + 0.8)

    context.fillStyle = '#fff4ee'
    for (const item of dust) {
      const { x, y } = place(item, (item.phase / 6.28) * 0.7)
      context.globalAlpha = between(t, 0.2, 1.4) * 0.7 * fadeOut
      context.beginPath()
      context.arc(x, y, item.size, 0, 6.29)
      context.fill()
    }

    for (const word of floating) {
      const { x, y, p } = place(word, (word.phase / 6.28) * 0.5)
      context.globalAlpha = between(t, word.phase * 0.12, word.phase * 0.12 + 0.8) * (1 - clamp((p - 0.55) / 0.4))
      if (context.globalAlpha <= 0) continue
      context.font = `italic 500 ${word.size * (1 - p * 0.6)}px "Cormorant Garamond Variable", serif`
      context.fillText(word.text, x, y)
    }

    // The ring: a wide soft glow, then a bright line with a spinning highlight.
    const ringAlpha = between(t, RING - 0.7, RING + 0.7)
    if (ringAlpha > 0) {
      const spin = context.createConicGradient(t * 5, ring.x, ring.y)
      spin.addColorStop(0, 'rgba(255,255,255,1)')
      spin.addColorStop(0.45, 'rgba(255,214,196,0.35)')
      spin.addColorStop(1, 'rgba(255,255,255,1)')
      context.strokeStyle = spin
      for (const [line, alpha] of [[46, 0.06], [30, 0.09], [16, 0.16], [4, 1]]) {
        context.globalAlpha = ringAlpha * alpha * (line === 4 ? 0.35 + 0.65 * fadeOut : 1)
        context.lineWidth = line
        context.beginPath()
        context.arc(ring.x, ring.y, ring.radius, 0, 6.29)
        context.stroke()
      }
    }

    if (t > WHEEL && !wheelShown) {
      wheelShown = true
      onWheel()
    }
    frame = requestAnimationFrame(draw)
  }

  frame = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(frame)
}

export default function Intro() {
  const navigate = useNavigate()
  const still = useReducedMotion()
  const canvasRef = useRef(null)
  const spotRef = useRef(null)
  const [ready, setReady] = useState(Boolean(still))
  const { year, setupDone } = useData((d) => d.profile)
  const goals = useData((d) => d.goals)
  const habits = useData((d) => d.habits)

  useEffect(() => {
    if (still) return
    const own = [...goals.map((g) => g.title), ...habits.map((h) => h.name)]
    const ideas = [...GOAL_IDEAS.map((g) => g.title), ...HABIT_IDEAS.map((h) => h.name)]
    const words = [...new Set([...own, ...ideas])].slice(0, window.innerWidth < 640 ? 14 : 18)
    const getRing = () => {
      const box = spotRef.current.getBoundingClientRect()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, radius: box.width / 2 }
    }
    return play(canvasRef.current, words, getRing, () => setReady(true))
    // Play once with the words we had at the start.
    // eslint-disable-next-line react/exhaustive-deps
  }, [still])

  const rise = (delay) => ({
    initial: { opacity: 0, y: 16 },
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
    transition: { duration: 0.7, delay },
  })

  return (
    <main className="relative grid min-h-dvh place-items-center content-center gap-8 overflow-hidden px-5 py-8 text-center">
      {!still && <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />}
      <div ref={spotRef} className="relative size-[min(74vw,44dvh,23rem)]">
        {ready && (
          <motion.div
            className="size-full rounded-full shadow-[0_0_80px_14px_var(--accent)]"
            initial={still ? false : { scale: 0.2, rotate: -200, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <div inert={!setupDone} className="size-full">
              <Wheel small />
            </div>
          </motion.div>
        )}
      </div>
      <div className="relative">
        <motion.h1 className="title t-xl" {...rise(0.5)}>
          {year} starts
          <br />
          <em>with one small stone.</em>
        </motion.h1>
        <motion.p className="mt-3 text-muted" {...rise(0.7)}>
          Your goals, habits, studies and money, planned in one calm place.
        </motion.p>
        <motion.div className="mt-6" {...rise(0.9)}>
          <button className="btn btn-main min-h-12 px-9" disabled={!ready} onClick={() => navigate(setupDone ? '/year' : '/setup')}>
            Begin
          </button>
        </motion.div>
      </div>
      {!ready && (
        <button className="btn btn-soft absolute right-4 bottom-4" onClick={() => navigate(setupDone ? '/year' : '/setup')}>
          Skip
        </button>
      )}
    </main>
  )
}
