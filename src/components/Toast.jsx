import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { hideToast, usePlanner } from '../lib/store'

/** The small message at the bottom, sometimes with an Undo button. */
export function Toast() {
  const toast = usePlanner((s) => s.toast)

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => hideToast(toast.id), toast.undo ? 7000 : 4000)
    return () => clearTimeout(id)
  }, [toast])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8" role="status">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-4 rounded-full bg-pill px-5 py-2.5 text-pill-ink shadow-lg"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
          >
            {toast.message}
            {toast.undo && (
              <button className="font-semibold underline underline-offset-4" onClick={toast.undo}>
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
