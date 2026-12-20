import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const GLOW = {
  backgroundImage: `
    radial-gradient(55rem 42rem at 78% 8%, var(--glow-c), transparent 70%),
    radial-gradient(60rem 50rem at 12% 30%, var(--glow-a), transparent 72%),
    radial-gradient(60rem 46rem at 70% 100%, var(--glow-b), transparent 70%)`,
}

/** The glow behind every page, plus slowly drifting sparkles at night. */
export function Backdrop({ mode }) {
  return (
    <div className="fixed inset-0 -z-10 bg-bg transition-colors duration-700" style={GLOW} aria-hidden="true">
      {mode === 'night' && <Sparkles />}
    </div>
  )
}

function Sparkles() {
  const ref = useRef(null)
  const still = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    const context = canvas.getContext('2d')
    let frame = 0
    let stars = []

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2)
      const { clientWidth: w, clientHeight: h } = canvas
      canvas.width = w * ratio
      canvas.height = h * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      const count = Math.min(70, Math.round((w * h) / 16000))
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        size: 0.6 + Math.random() * 1.4,
        speed: 2 + Math.random() * 7, // pixels per second
        phase: Math.random() * 6.28,
      }))
      if (still) draw(0)
    }

    const draw = (ms) => {
      const { clientWidth: w, clientHeight: h } = canvas
      const t = ms / 1000
      context.clearRect(0, 0, w, h)
      context.fillStyle = '#fff2ea'
      for (const star of stars) {
        const y = (((star.y - star.speed * t) % h) + h) % h
        const x = star.x + Math.sin(t * 0.2 + star.phase) * 14
        const glow = 0.35 + 0.3 * Math.sin(t * 0.9 + star.phase)
        context.globalAlpha = glow * 0.22
        context.beginPath()
        context.arc(x, y, star.size * 3.6, 0, 6.29)
        context.fill()
        context.globalAlpha = glow + 0.2
        context.beginPath()
        context.arc(x, y, star.size, 0, 6.29)
        context.fill()
      }
    }

    const loop = (ms) => {
      draw(ms)
      frame = requestAnimationFrame(loop)
    }

    resize()
    window.addEventListener('resize', resize)
    if (!still) frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [still])

  return <canvas ref={ref} className="size-full" />
}
