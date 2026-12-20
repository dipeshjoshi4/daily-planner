import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Droplet, Minus, Pencil, Plus } from 'lucide-react'
import { removeItem, update, updateDay, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { addDays, format, lastDays, shortDate, time12, weekDays } from '../lib/dates'
import { careTypeFor, comingUp, dayProgress, eventsOn, getDay, habitStreak, percent } from '../lib/stats'
import { CARE_PARTS, ENERGY_WORDS, MOOD_WORDS } from '../lib/constants'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { AreaSelect, AreaTag, Card, CountUp, DeleteButton, Empty, QuickAdd, Ring, Tick } from '../components/ui'
import { EventForm } from '../components/EventForm'
import { Pebbles } from '../components/Pebbles'

export default function Today() {
  const { today, time } = useToday()
  const [picked, setPicked] = useState(null) // null means "today", so it follows midnight
  const key = picked ?? today

  return (
    <>
      <Hero dateKey={key} today={today} time={time} />
      <WeekStrip dateKey={key} today={today} onPick={(day) => setPicked(day === today ? null : day)} />
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="grid min-w-0 gap-4">
          <OneThing dateKey={key} />
          <Schedule dateKey={key} today={today} time={time} />
          <TopThree dateKey={key} />
          <CareToday dateKey={key} />
          <Notes dateKey={key} />
        </div>
        <div className="grid min-w-0 gap-4">
          <Feelings dateKey={key} />
          <Water dateKey={key} />
          <HabitsToday dateKey={key} />
          <Trackers dateKey={key} />
          <Reminders today={today} />
          <ComingUp dateKey={key} />
        </div>
      </div>
    </>
  )
}

const greeting = (time) => {
  const hour = Number(time.slice(0, 2))
  if (hour < 4) return 'Good night'
  if (hour < 12) return 'Good morning'
  return hour < 17 ? 'Good afternoon' : 'Good evening'
}

function shortLine(progress, isToday) {
  if (!isToday) return progress.total ? 'Looking at another day.' : 'Nothing here yet.'
  if (progress.percent === 100) return 'Everything is done. Rest now.'
  if (progress.percent >= 60) return 'More than half the stones are in place.'
  if (progress.done > 0) return 'A good start. Keep stacking.'
  return 'Start with the smallest stone.'
}

function Hero({ dateKey, today, time }) {
  const t = useT()
  const data = useData((d) => d)
  const progress = dayProgress(data, dateKey)
  const isToday = dateKey === today
  const care = careTypeFor(data, dateKey)

  return (
    <section className="card grid items-center gap-5 p-6 md:grid-cols-[1.2fr_auto_1fr] md:gap-8 lg:p-8">
      <div>
        <h1 className="title t-xl">
          {isToday ? (
            <>
              {t(greeting(time))}, <em className="break-words">{data.profile.name}</em>
            </>
          ) : (
            format(dateKey, { weekday: 'long' })
          )}
        </h1>
        <p className="mt-3 text-muted">
          {format(dateKey, { weekday: 'long', day: 'numeric', month: 'long' })}
          {care && ` · ${care.name}`}
        </p>
        <p className="mt-1">{shortLine(progress, isToday)}</p>
      </div>
      <Pebbles sections={progress.sections} className="mx-auto h-52 lg:h-60" />
      <div>
        <p className="title text-[3.6rem] leading-none lg:text-[4.5rem]">
          <CountUp value={progress.percent} format={(n) => `${Math.round(n)}%`} />
        </p>
        <p className="num mt-1 mb-3 text-muted">
          {progress.done} / {progress.total} {t('done')}
        </p>
        <ul className="grid gap-1.5">
          {[...progress.sections].reverse().map((s) => (
            <li key={s.id} className="flex items-center gap-2.5">
              <i className="size-3 rounded-full" style={{ background: s.color }} />
              <span className="flex-1">{t(s.label)}</span>
              <span className="num">
                {s.done}/{s.total}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function WeekStrip({ dateKey, today, onPick }) {
  const data = useData((d) => d)
  const days = weekDays(dateKey)
  return (
    <section className="mt-5">
      <div className="mb-3 flex items-center gap-2">
        <button className="icon-btn bg-card" aria-label="Week before" onClick={() => onPick(addDays(dateKey, -7))}>
          <ChevronLeft size={18} />
        </button>
        <span className="num min-w-36 text-center font-semibold">
          {shortDate(days[0])} – {shortDate(days[6])}
        </span>
        <button className="icon-btn bg-card" aria-label="Week after" onClick={() => onPick(addDays(dateKey, 7))}>
          <ChevronRight size={18} />
        </button>
        {dateKey !== today && (
          <button className="btn btn-soft ml-auto" onClick={() => onPick(today)}>
            Back to today
          </button>
        )}
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
        {days.map((day) => {
          const { percent: value } = dayProgress(data, day)
          const on = day === dateKey
          return (
            <button
              key={day}
              aria-pressed={on}
              aria-label={`${format(day, { weekday: 'long', day: 'numeric', month: 'long' })}, ${value}% done`}
              className={`relative grid justify-items-center gap-1.5 rounded-2xl py-2.5 transition-colors sm:rounded-3xl sm:py-4 ${on ? 'text-pill-ink' : 'bg-card hover:bg-soft'}`}
              onClick={() => onPick(day)}
            >
              {on && <motion.span layoutId="week-day" className="absolute inset-0 rounded-[inherit] bg-pill" transition={{ type: 'spring', stiffness: 400, damping: 35 }} />}
              <span className="relative text-sm">
                {format(day, { weekday: 'short' })}
                {day === today && ' ·'}
              </span>
              <span className="relative">
                <Ring percent={value} size={40} stroke={4} color={on ? 'var(--pill-ink)' : 'var(--accent)'}>
                  <span className="text-sm">{Number(day.slice(8))}</span>
                </Ring>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function OneThing({ dateKey }) {
  const t = useT()
  const one = useData((d) => d.days[dateKey]?.oneThing)
  const [editing, setEditing] = useState(false)
  const save = (text) =>
    updateDay(dateKey, (day) => {
      day.oneThing = text.trim() ? { text: text.trim(), done: day.oneThing?.done ?? false } : null
    })

  return (
    <Card title={t('If I only do one thing')}>
      {one?.text && !editing ? (
        <div className="flex items-center gap-2">
          <Tick checked={one.done} label={one.text} onChange={() => updateDay(dateKey, (day) => void (day.oneThing.done = !one.done))}>
            <span className="title t-lg break-words">{one.text}</span>
          </Tick>
          <button className="icon-btn" aria-label="Change the one thing" onClick={() => setEditing(true)}>
            <Pencil size={16} />
          </button>
        </div>
      ) : (
        <form
          key={dateKey}
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save(new FormData(e.currentTarget).get('one'))
            setEditing(false)
          }}
        >
          <input className="field" name="one" aria-label="The one thing" placeholder="The one thing that would make today count" defaultValue={one?.text} maxLength={120} autoFocus={editing} />
          <button className="btn btn-main">Set</button>
        </form>
      )}
    </Card>
  )
}

function Schedule({ dateKey, today, time }) {
  const t = useT()
  const data = useData((d) => d)
  const [form, setForm] = useState(null)
  const events = eventsOn(data, dateKey)
  const isLate = (event) => dateKey < today || (dateKey === today && event.time && event.time < time)
  const toggle = (id) =>
    update((d) => {
      const event = d.events.find((e) => e.id === id)
      event.done ??= {}
      if (event.done[dateKey]) delete event.done[dateKey]
      else event.done[dateKey] = true
    })

  return (
    <Card
      title={t('Schedule')}
      aside={
        <button className="btn btn-soft min-h-9" onClick={() => setForm({ date: dateKey })}>
          <Plus size={16} /> Add
        </button>
      }
    >
      {events.length === 0 && <Empty>Nothing planned. Add a class, a call or a work block.</Empty>}
      <ul className="grid gap-1">
        {events.map((event) => {
          const done = Boolean(event.done?.[dateKey])
          return (
            <li key={event.id} className="flex items-center gap-2">
              <span className="num w-[4.6rem] flex-none text-sm text-muted">{time12(event.time) || 'Any time'}</span>
              <Tick checked={done} label={event.title} onChange={() => toggle(event.id)}>
                <span className="break-words">{event.title}</span>
              </Tick>
              {!done && isLate(event) && <span className="rounded-full bg-soft px-2.5 py-0.5 text-sm whitespace-nowrap text-muted">{t('not yet')}</span>}
              <span className="hidden sm:block">
                <AreaTag area={event.area} />
              </span>
              <button className="icon-btn" aria-label={`Edit ${event.title}`} onClick={() => setForm({ event })}>
                <Pencil size={15} />
              </button>
            </li>
          )
        })}
      </ul>
      {form && <EventForm {...form} onClose={() => setForm(null)} />}
    </Card>
  )
}

function TopThree({ dateKey }) {
  const t = useT()
  const top3 = useData((d) => d.days[dateKey]?.top3) ?? []
  const [time, setTime] = useState('')
  const [area, setArea] = useState('Work')

  return (
    <Card title={t("The day's three")} aside={`${top3.filter((x) => x.done).length} of ${top3.length}`}>
      <ul className="grid gap-1">
        {top3.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            <Tick checked={item.done} label={item.text} onChange={() => updateDay(dateKey, (day) => void (day.top3.find((x) => x.id === item.id).done = !item.done))}>
              <span className="break-words">{item.text}</span>
            </Tick>
            {item.time && <span className="num text-sm text-muted">{time12(item.time)}</span>}
            <span className="hidden sm:block">
              <AreaTag area={item.area} />
            </span>
            <DeleteButton small label={item.text} onClick={() => removeItem('Task deleted', (d) => d.days[dateKey].top3, item.id)} />
          </li>
        ))}
      </ul>
      {top3.length < 3 ? (
        <QuickAdd
          placeholder={['First thing', 'Second thing', 'Third thing'][top3.length]}
          onAdd={(text) => {
            updateDay(dateKey, (day) => {
              day.top3 ??= []
              day.top3.push({ id: newId(), text, time, area, done: false })
            })
            setTime('')
          }}
        >
          <input className="field w-32" type="time" aria-label="Time (optional)" value={time} onChange={(e) => setTime(e.target.value)} />
          <AreaSelect value={area} onChange={setArea} className="field w-28" />
        </QuickAdd>
      ) : (
        <p className="mt-3 text-sm text-muted">Three is enough. Anything else can wait for tomorrow.</p>
      )}
    </Card>
  )
}

function CareToday({ dateKey }) {
  const t = useT()
  const type = useData((d) => careTypeFor(d, dateKey))
  const ticks = useData((d) => d.days[dateKey]?.care) ?? {}
  if (!type) return null
  return (
    <Card title={`${t('Skin & Hair')}: ${type.name}`} aside={<Link to="/care" className="underline underline-offset-4">Change</Link>}>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {CARE_PARTS.map((part) => {
          const steps = type.steps.filter((s) => s.part === part.id)
          if (!steps.length) return null
          return (
            <div key={part.id}>
              <h3 className="mb-1 text-sm text-muted">{t(part.label)}</h3>
              {steps.map((step) => (
                <Tick
                  key={step.id}
                  checked={ticks[step.id]}
                  label={step.name}
                  onChange={() =>
                    updateDay(dateKey, (day) => {
                      day.care ??= {}
                      day.care[step.id] = !ticks[step.id]
                    })
                  }
                >
                  {step.name}
                </Tick>
              ))}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function Notes({ dateKey }) {
  const t = useT()
  const notes = useData((d) => d.days[dateKey]?.notes) ?? ''
  return (
    <Card title={t('Day notes')}>
      <textarea
        className="field min-h-28"
        aria-label="Day notes"
        placeholder="What happened today?"
        value={notes}
        onChange={(e) => updateDay(dateKey, (day) => void (day.notes = e.target.value))}
      />
    </Card>
  )
}

function Feelings({ dateKey }) {
  const t = useT()
  const { energy, mood } = getDay(
    useData((d) => d),
    dateKey,
  )
  return (
    <Card title={t('Energy')} aside={energy ? `${energy}/5 · ${t(ENERGY_WORDS[energy - 1])}` : 'Not set'}>
      <input
        type="range"
        min="1"
        max="5"
        step="1"
        className={`h-8 w-full accent-[var(--accent)] ${energy ? '' : 'opacity-60'}`}
        aria-label="Energy from 1, low, to 5, great"
        aria-valuetext={energy ? ENERGY_WORDS[energy - 1] : 'Not set'}
        value={energy ?? 3}
        onChange={(e) => updateDay(dateKey, (day) => void (day.energy = Number(e.target.value)))}
        onClick={(e) => !energy && updateDay(dateKey, (day) => void (day.energy = Number(e.target.value)))}
      />
      <div className="flex justify-between text-sm text-muted">
        <span>{t('Low')}</span>
        <span>{t('Great')}</span>
      </div>
      <h2 className="title t-md mt-5 mb-3">{t('Mood')}</h2>
      <div className="flex flex-wrap gap-1.5">
        {MOOD_WORDS.map((word, i) => (
          <button key={word} className="chip px-3" aria-pressed={mood === i + 1} onClick={() => updateDay(dateKey, (day) => void (day.mood = mood === i + 1 ? null : i + 1))}>
            {t(word)}
          </button>
        ))}
      </div>
    </Card>
  )
}

function Water({ dateKey }) {
  const t = useT()
  const target = useData((d) => d.profile.waterTarget)
  const water = useData((d) => d.days[dateKey]?.water) ?? 0
  const set = (n) => updateDay(dateKey, (day) => void (day.water = Math.max(0, n)))
  return (
    <Card title={t('Water')} aside={`${water} of ${target} glasses`}>
      <div className="flex flex-wrap gap-1">
        {Array.from({ length: Math.max(target, water) }, (_, i) => {
          const full = i < water
          return (
            <button key={i} className="icon-btn" aria-pressed={full} aria-label={`Glass ${i + 1}`} onClick={() => set(i + 1 === water ? i : i + 1)}>
              <motion.span animate={{ scale: full ? [1, 1.3, 1] : 1 }} transition={{ duration: 0.3 }}>
                <Droplet size={22} fill={full ? 'var(--cat-2)' : 'transparent'} stroke={full ? 'var(--cat-2)' : 'currentColor'} />
              </motion.span>
            </button>
          )
        })}
        <button className="icon-btn" aria-label="One more glass" onClick={() => set(water + 1)}>
          <Plus size={18} />
        </button>
      </div>
    </Card>
  )
}

function HabitsToday({ dateKey }) {
  const t = useT()
  const data = useData((d) => d)
  const habits = data.habits.filter((h) => h.createdAt <= dateKey)
  const ticks = getDay(data, dateKey).habits
  return (
    <Card title={t('Habits')} aside={<Link to="/habits" className="underline underline-offset-4">All habits</Link>}>
      {habits.length === 0 && <Empty>No habits on this day. Add some on the Habits page.</Empty>}
      <ul className="grid gap-1">
        {habits.map((habit) => {
          const days = habitStreak(data, habit.id, dateKey)
          return (
            <li key={habit.id} className="flex items-center gap-3">
              <Tick
                checked={ticks[habit.id]}
                label={habit.name}
                onChange={() =>
                  updateDay(dateKey, (day) => {
                    day.habits ??= {}
                    day.habits[habit.id] = !ticks[habit.id]
                  })
                }
              >
                <span className="break-words">{habit.name}</span>
              </Tick>
              <span className="flex flex-none gap-1" role="img" aria-label={`${days} days in a row`}>
                {lastDays(dateKey, 7).map((day) => (
                  <i key={day} className={`size-2 rounded-full ${data.days[day]?.habits?.[habit.id] ? 'bg-pill' : 'bg-line'}`} />
                ))}
              </span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function Trackers({ dateKey }) {
  const t = useT()
  const trackers = useData((d) => d.trackers).filter((x) => x.createdAt <= dateKey)
  const counts = useData((d) => d.days[dateKey]?.trackers) ?? {}
  const [target, setTarget] = useState('1')
  const set = (id, n) =>
    updateDay(dateKey, (day) => {
      day.trackers ??= {}
      day.trackers[id] = Math.max(0, n)
    })

  return (
    <Card title={t('Trackers')}>
      <ul className="grid gap-3">
        {trackers.map((item) => {
          const count = counts[item.id] ?? 0
          const jump = item.target >= 10 ? 5 : 1
          return (
            <li key={item.id} className="flex items-center gap-2">
              <Ring percent={percent(count, item.target)} size={38} stroke={4} color="var(--accent)" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{item.name}</span>
                <span className="num text-sm text-muted">
                  {count} of {item.target} {item.unit}
                </span>
              </span>
              <button className="icon-btn" aria-label={`Less ${item.name}`} onClick={() => set(item.id, count - jump)}>
                <Minus size={16} />
              </button>
              <button className="icon-btn bg-soft" aria-label={`More ${item.name}`} onClick={() => set(item.id, count + jump)}>
                <Plus size={16} />
              </button>
              <DeleteButton small label={item.name} onClick={() => removeItem('Tracker deleted', (d) => d.trackers, item.id)} />
            </li>
          )
        })}
      </ul>
      <QuickAdd
        placeholder="Vitamins, pages, steps…"
        onAdd={(name) => {
          update((d) => void d.trackers.push({ id: newId(), name, unit: '', target: Math.max(1, Number(target) || 1), createdAt: dateKey }))
          setTarget('1')
        }}
      >
        <input className="field w-20" type="number" min="1" max="100000" aria-label="How many a day" title="How many a day" value={target} onChange={(e) => setTarget(e.target.value)} />
      </QuickAdd>
    </Card>
  )
}

function Reminders({ today }) {
  const t = useT()
  const reminders = useData((d) => d.reminders)
  return (
    <Card title={t('Reminders')} aside="Stay until ticked">
      <ul className="grid gap-1">
        {reminders.map((item) => (
          <li key={item.id}>
            <Tick checked={false} label={item.text} onChange={() => removeItem('Reminder done', (d) => d.reminders, item.id)}>
              <span className="break-words">{item.text}</span>
              {item.createdAt < today && <span className="block text-sm text-muted">since {shortDate(item.createdAt)}</span>}
            </Tick>
          </li>
        ))}
      </ul>
      <QuickAdd placeholder="Remind me to…" onAdd={(text) => update((d) => void d.reminders.push({ id: newId(), text, createdAt: today }))} />
    </Card>
  )
}

function ComingUp({ dateKey }) {
  const t = useT()
  const items = comingUp(
    useData((d) => d),
    dateKey,
  )
  return (
    <Card title={t('Coming up')} aside="Next 7 days">
      {items.length === 0 && <Empty>Nothing in the next week.</Empty>}
      <ul className="grid gap-2.5">
        {items.map(({ date, event }) => (
          <li key={date + event.id} className="flex items-center gap-3">
            <span className="num w-20 flex-none text-sm text-muted">{format(date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            <span className="min-w-0 flex-1 break-words">{event.title}</span>
            <span className="num text-sm text-muted">{time12(event.time)}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
