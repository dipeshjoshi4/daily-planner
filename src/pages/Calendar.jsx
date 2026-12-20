import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import { useData } from '../lib/store'
import { useToday } from '../lib/hooks'
import { addMonths, format, monthGrid, monthName, monthOf, time12, WEEKDAYS } from '../lib/dates'
import { eventsOn } from '../lib/stats'
import { areaColor } from '../lib/constants'
import { AreaTag, Card, Empty, PageHead } from '../components/ui'
import { EventForm } from '../components/EventForm'

export default function Calendar() {
  const { today } = useToday()
  const data = useData((d) => d)
  const [month, setMonth] = useState(monthOf(today))
  const [picked, setPicked] = useState(today)
  const [form, setForm] = useState(null)
  const [showDaily, setShowDaily] = useState(false)

  const visible = (day) => eventsOn(data, day).filter((e) => showDaily || (e.repeat !== 'daily' && e.repeat !== 'weekdays'))
  const pickedEvents = eventsOn(data, picked)

  function move(n) {
    const next = addMonths(month, n)
    setMonth(next)
    setPicked(next === monthOf(today) ? today : `${next}-01`)
  }

  return (
    <>
      <PageHead title={monthName(month)}>
        <button className="icon-btn bg-card" aria-label="Month before" onClick={() => move(-1)}>
          <ChevronLeft size={18} />
        </button>
        <button className="icon-btn bg-card" aria-label="Month after" onClick={() => move(1)}>
          <ChevronRight size={18} />
        </button>
        {month !== monthOf(today) && (
          <button
            className="btn btn-soft"
            onClick={() => {
              setMonth(monthOf(today))
              setPicked(today)
            }}
          >
            Today
          </button>
        )}
        <button className="chip" aria-pressed={showDaily} onClick={() => setShowDaily(!showDaily)}>
          Show daily plans
        </button>
        <button className="btn btn-main" onClick={() => setForm({ date: picked })}>
          <Plus size={17} /> Add
        </button>
      </PageHead>

      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="card overflow-hidden p-2 sm:p-4">
          <div className="grid grid-cols-7 pb-2 text-center text-sm text-muted">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={month} className="grid grid-cols-7 gap-1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {monthGrid(month).map((day) => {
                const events = visible(day)
                const on = day === picked
                return (
                  <button
                    key={day}
                    aria-pressed={on}
                    aria-label={`${format(day, { day: 'numeric', month: 'long' })}, ${events.length} planned`}
                    className={`flex min-h-14 min-w-0 flex-col items-center gap-1 rounded-xl p-1 text-left transition-colors sm:min-h-24 sm:items-stretch sm:p-1.5 ${on ? 'bg-soft outline-2 -outline-offset-2 outline-pill' : 'hover:bg-soft'} ${monthOf(day) === month ? '' : 'opacity-45'}`}
                    onClick={() => setPicked(day)}
                    onDoubleClick={() => setForm({ date: day })}
                  >
                    <span className={`num grid size-7 place-items-center rounded-full text-sm ${day === today ? 'bg-pill font-semibold text-pill-ink' : ''}`}>{Number(day.slice(8))}</span>
                    {/* Dots on phones, names on wider screens */}
                    <span className="flex gap-0.5 sm:hidden">
                      {events.slice(0, 4).map((e) => (
                        <i key={e.id} className="size-1.5 rounded-full" style={{ background: areaColor(e.area) }} />
                      ))}
                    </span>
                    {events.slice(0, 2).map((e) => (
                      <span key={e.id} className="hidden truncate rounded-md border-l-[3px] bg-soft px-1.5 text-xs leading-5 sm:block" style={{ borderColor: areaColor(e.area) }}>
                        {e.title}
                      </span>
                    ))}
                    {events.length > 2 && <span className="hidden text-xs text-muted sm:block">+{events.length - 2} more</span>}
                  </button>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        <Card title={format(picked, { weekday: 'long', day: 'numeric', month: 'long' })}>
          {pickedEvents.length === 0 && (
            <Empty
              action={
                <button className="btn btn-soft" onClick={() => setForm({ date: picked })}>
                  Add to this day
                </button>
              }
            >
              Nothing planned.
            </Empty>
          )}
          <ul className="grid gap-3">
            {pickedEvents.map((event) => (
              <li key={event.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className={`break-words ${event.done?.[picked] ? 'line-through opacity-60' : ''}`}>{event.title}</p>
                  <p className="num flex gap-3 text-sm text-muted">
                    {time12(event.time) || 'Any time'} <AreaTag area={event.area} />
                  </p>
                </div>
                <button className="icon-btn" aria-label={`Edit ${event.title}`} onClick={() => setForm({ event })}>
                  <Pencil size={15} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {form && <EventForm {...form} onClose={() => setForm(null)} />}
    </>
  )
}
