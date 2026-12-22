import { useState } from 'react'
import { motion } from 'motion/react'
import { CircleCheck, Flame, Smartphone, Sunrise } from 'lucide-react'
import { removeItem, update, updateDay, updateWithUndo, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { addDays, lastDays, nowTime, shortDate, time12 } from '../lib/dates'
import { habitPercent, habitStreak, hoursMinutes, screenStreak, wakeStreak } from '../lib/stats'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { AreaSelect, AreaTag, Card, DeleteButton, Empty, PageHead, QuickAdd } from '../components/ui'
import { HabitGrid } from '../components/charts'

export default function Habits() {
  const t = useT()
  const { today } = useToday()
  const data = useData((d) => d)
  const days = lastDays(today, 14)

  const toggle = (id, key) =>
    updateDay(key, (day) => {
      day.habits ??= {}
      day.habits[id] = !day.habits[id]
    })

  return (
    <>
      <PageHead title={t('Habits')} sub={data.habits.length ? `Small things, done often. ${habitPercent(data, days)}% done in the last 2 weeks.` : 'Small things, done often.'} />
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {!data.wake.hidden && <WakeUp today={today} />}
        {!data.screen.hidden && <ScreenTime today={today} />}
        {data.habits.map((habit, i) => (
          <HabitCard key={habit.id} habit={habit} today={today} days={days} onToggle={toggle} delay={Math.min(i, 5) * 0.05} />
        ))}
        <NewHabit today={today} empty={data.habits.length === 0} hidden={[data.wake.hidden && ['Wake-up', 'wake'], data.screen.hidden && ['Screen time', 'screen']].filter(Boolean)} />
      </div>
    </>
  )
}

function HabitCard({ habit, today, days, onToggle, delay }) {
  const data = useData((d) => d)
  const done = (key) => Boolean(data.days[key]?.habits?.[habit.id])
  const doneToday = done(today)
  const streak = habitStreak(data, habit.id, today)
  const count = days.filter(done).length

  return (
    <Card title={habit.name || 'Habit'} aside={`${streak} day streak`} delay={delay}>
      <div className="grid justify-items-center gap-3 py-3 text-center">
        <motion.div key={String(doneToday)} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }}>
          {doneToday ? <CircleCheck size={44} strokeWidth={1.3} className="text-accent" /> : <Flame size={44} strokeWidth={1.3} className={streak ? 'text-accent' : 'text-muted'} />}
        </motion.div>
        <AreaTag area={habit.area} />
        {doneToday ? (
          <>
            <p className="title t-lg">Done today. Well done.</p>
            <button className="btn btn-soft" onClick={() => onToggle(habit.id, today)}>
              Undo
            </button>
          </>
        ) : (
          <button className="btn btn-main min-h-14 px-10 text-lg" onClick={() => onToggle(habit.id, today)}>
            Done today
          </button>
        )}
      </div>
      <p className="mt-2 mb-2 flex justify-between border-t border-line pt-4 text-sm text-muted">
        <span>Last 2 weeks</span>
        <span className="num">{count} of {days.length} days</span>
      </p>
      <HabitGrid days={days} dayLabel={shortDate} onToggle={onToggle} rows={[{ id: habit.id, name: habit.name, isDone: done }]} />
      <p className="mt-1.5 flex justify-between text-xs text-muted">
        <span>{shortDate(days[0])}</span>
        <span>Today</span>
      </p>
      <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
        <label className="label min-w-0 flex-1 grid-cols-[auto_1fr] items-center gap-2">
          Name
          <input className="field min-w-0" value={habit.name} maxLength={80} onChange={(e) => update((d) => void (d.habits.find((x) => x.id === habit.id).name = e.target.value))} />
        </label>
        <DeleteButton small label={habit.name} onClick={() => removeItem('Habit deleted', (d) => d.habits, habit.id)} />
      </div>
    </Card>
  )
}

function NewHabit({ today, empty, hidden }) {
  const [area, setArea] = useState('Health')
  return (
    <Card title="New habit">
      {empty ? <Empty>No habits yet. Start with one so small it feels silly.</Empty> : <p className="text-sm text-muted">Each habit you add gets its own box.</p>}
      <QuickAdd placeholder="New habit" onAdd={(name) => update((d) => void d.habits.push({ id: newId(), name, area, createdAt: today }))}>
        <AreaSelect value={area} onChange={setArea} className="field w-32" />
      </QuickAdd>
      {hidden.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {hidden.map(([name, field]) => (
            <button key={field} className="btn btn-soft" onClick={() => update((d) => void (d[field].hidden = false))}>
              Add {name} back
            </button>
          ))}
        </div>
      )}
    </Card>
  )
}

/** Hours and minutes boxes for one amount of minutes. Both empty means not noted. */
const NUMBER_FIELD = 'field num min-h-9 px-1.5 py-1 text-center'
const digits = (text) => text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 2)

/** Hours and minutes boxes for one amount of minutes. Both empty means not noted. */
function Duration({ minutes, onChange, label, size = 'w-14' }) {
  const has = typeof minutes === 'number'
  const hours = has ? String(Math.floor(minutes / 60)) : ''
  const mins = has ? String(minutes % 60) : ''
  const set = (h, m) => onChange(h === '' && m === '' ? null : Math.min(24, Number(h) || 0) * 60 + Math.min(59, Number(m) || 0))
  // Text boxes with a number keyboard: they never show a leading zero like "058".
  return (
    <span className="inline-flex items-center gap-1">
      <input className={`${NUMBER_FIELD} ${size}`} inputMode="numeric" aria-label={`${label}, hours`} value={hours} onChange={(e) => set(digits(e.target.value), mins)} />
      <span className="text-muted">h</span>
      <input className={`${NUMBER_FIELD} ${size}`} inputMode="numeric" aria-label={`${label}, minutes`} value={mins} onChange={(e) => set(hours, digits(e.target.value))} />
      <span className="text-muted">m</span>
    </span>
  )
}

/** Today, Yesterday, or any earlier date. Future days cannot be picked. */
function DayChooser({ day, today, onChange, label }) {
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

const dayWords = (day, today) => (day === today ? 'today' : day === addDays(today, -1) ? 'yesterday' : `on ${shortDate(day)}`)

/** The delete button in the corner of the Wake-up and Screen time boxes. */
function HideBox({ name, field }) {
  return <DeleteButton small label={`${name} box`} onClick={() => updateWithUndo(`${name} box removed`, (d) => void (d[field].hidden = true))} />
}

function ScreenTime({ today }) {
  const data = useData((d) => d)
  const [day, setDay] = useState(today)
  const minutes = data.days[day]?.screen
  const has = typeof minutes === 'number'
  return (
    <Card
      title="Screen time"
      aside={
        <span className="inline-flex items-center gap-2">
          {screenStreak(data, today)} day streak <HideBox name="Screen time" field="screen" />
        </span>
      }
    >
      <div className="flex items-center gap-4">
        <Smartphone size={32} strokeWidth={1.3} className="flex-none text-accent" />
        <motion.p key={`${day}${minutes}`} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={has ? 'title num t-lg' : 'text-muted'}>
          {has ? hoursMinutes(minutes) : `Not noted ${dayWords(day, today)}`}
        </motion.p>
        {has && day !== today && <span className="ml-auto text-sm text-muted">{shortDate(day)}</span>}
      </div>
      <div className="mt-3 grid gap-3 border-t border-line pt-3">
        <DayChooser day={day} today={today} onChange={setDay} label="Screen time" />
        <div className="label grid-cols-[1fr_auto] items-center">
          Screen time {dayWords(day, today)}
          <Duration
            minutes={has ? minutes : null}
            label={`Screen time ${dayWords(day, today)}`}
            onChange={(m) =>
              updateDay(day, (d) => {
                d.screen = m
              })
            }
          />
        </div>
      </div>
    </Card>
  )
}

function WakeUp({ today }) {
  const t = useT()
  const data = useData((d) => d)
  const [day, setDay] = useState(today)
  const wake = data.days[day]?.wake
  const setWake = (value) =>
    updateDay(day, (d) => {
      d.wake = value || null
    })

  return (
    <Card
      title={t('Wake-up')}
      aside={
        <span className="inline-flex items-center gap-2">
          {wakeStreak(data, today)} day streak <HideBox name="Wake-up" field="wake" />
        </span>
      }
    >
      <div className="flex items-center gap-4">
        <Sunrise size={32} strokeWidth={1.3} className="flex-none text-accent" />
        <motion.p key={`${day}${wake}`} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={`min-w-0 flex-1 ${wake ? 'title num t-lg' : 'text-muted'}`}>
          {wake ? time12(wake) : `Not noted ${dayWords(day, today)}`}
        </motion.p>
        {wake && day !== today && <span className="text-sm text-muted">{shortDate(day)}</span>}
        {!wake && day === today && (
          <button className="btn btn-main" onClick={() => setWake(nowTime())}>
            {t("I'm up")}
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-3 border-t border-line pt-3">
        <DayChooser day={day} today={today} onChange={setDay} label="Wake-up" />
        <label className="label grid-cols-[1fr_auto] items-center">
          I woke up {dayWords(day, today)} at
          <input className="field w-36" type="time" value={wake ?? ''} onChange={(e) => setWake(e.target.value)} />
        </label>
      </div>
    </Card>
  )
}
