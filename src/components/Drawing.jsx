// The drawing layer on top of a notebook page.
// A stroke is { tool, color, points: [[x, y], …] }. Keeping strokes instead of
// pixels keeps the saved data small and makes undo and erase easy.

import { useEffect, useRef } from 'react'

const WIDTH = { pencil: 2.2, marker: 16 }
const ERASER_SIZE = 14

function drawStroke(context, stroke) {
  const { points, tool } = stroke
  context.globalAlpha = tool === 'marker' ? 0.35 : 1
  context.strokeStyle = stroke.color === 'ink' ? getComputedStyle(context.canvas).color : stroke.color
  context.lineWidth = WIDTH[tool]
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.beginPath()
  context.moveTo(...points[0])
  if (points.length === 1) context.lineTo(points[0][0] + 0.1, points[0][1])
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]
    const [nextX, nextY] = points[i + 1]
    context.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2)
  }
  if (points.length > 1) context.lineTo(...points.at(-1))
  context.stroke()
}

const touches = (stroke, [x, y]) => stroke.points.some(([px, py]) => Math.hypot(px - x, py - y) < ERASER_SIZE + WIDTH[stroke.tool] / 2)

export function Drawing({ strokes, mode, color, onChange, themeKey }) {
  const ref = useRef(null)
  const current = useRef(null) // the stroke being drawn, or the list while erasing
  const canDraw = mode !== 'type'

  useEffect(() => {
    const canvas = ref.current
    const context = canvas.getContext('2d')
    const paint = () => {
      const ratio = Math.min(window.devicePixelRatio, 2)
      const { clientWidth: w, clientHeight: h } = canvas
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio)
        canvas.height = Math.round(h * ratio)
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.globalAlpha = 1
      context.clearRect(0, 0, w, h)
      const { stroke, kept } = current.current ?? {}
      ;(kept ?? strokes).forEach((s) => drawStroke(context, s))
      if (stroke) drawStroke(context, stroke)
    }
    canvas.paint = paint
    paint()
    const observer = new ResizeObserver(paint)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [strokes, themeKey])

  const position = (event) => {
    const box = ref.current.getBoundingClientRect()
    return [Math.round((event.clientX - box.left) * 10) / 10, Math.round((event.clientY - box.top) * 10) / 10]
  }

  function start(event) {
    if (!canDraw || event.button !== 0) return
    ref.current.setPointerCapture(event.pointerId)
    current.current = mode === 'eraser' ? { kept: strokes } : { stroke: { tool: mode, color, points: [position(event)] } }
    move(event)
  }

  function move(event) {
    if (!current.current) return
    const events = event.nativeEvent.getCoalescedEvents?.() ?? []
    for (const e of events.length ? events : [event]) {
      if (current.current.stroke) current.current.stroke.points.push(position(e))
      else current.current.kept = current.current.kept.filter((s) => !touches(s, position(e)))
    }
    ref.current.paint()
  }

  function end() {
    const { stroke, kept } = current.current ?? {}
    current.current = null
    if (stroke) onChange([...strokes, stroke])
    else if (kept && kept.length !== strokes.length) onChange(kept)
  }

  return (
    <canvas
      ref={ref}
      aria-label="Drawing layer"
      className={`absolute inset-0 size-full text-ink ${canDraw ? 'touch-none' : 'pointer-events-none'} ${mode === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'}`}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  )
}
