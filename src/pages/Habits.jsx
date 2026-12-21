import { useState } from 'react'
import { motion } from 'motion/react'
import { CircleCheck, Flame, Smartphone, Sunrise } from 'lucide-react'
import { removeItem, update, updateDay, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { format, lastDays, nowTime, shortDate, time12 } from '../lib/dates'
import { habitPercent, habitStreak, hoursMinutes, screenStreak, underScreenLimit, wakeStreak, wokeOnTime } from '../lib/stats'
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
        <WakeUp today={today} />
        <ScreenTime today={today} />
        {data.habits.map((habit, i) => (
          <HabitCard key={habit.id} habit={habit} today={today} days={days} onToggle={toggle} delay={Math.min(i, 5) * 0.05} />
        ))}
        <NewHabit today={today} empty={data.habits.length === 0} />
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

function NewHabit({ today, empty }) {
  const [area, setArea] = useState('Health')
  return (
    <Card title="New habit">
      {empty ? <Empty>No habits yet. Start with one so small it feels silly.</Empty> : <p className="text-sm text-muted">Each habit you add gets its own box.</p>}
      <QuickAdd placeholder="New habit" onAdd={(name) => update((d) => void d.habits.push({ id: newId(), name, area, createdAt: today }))}>
        <AreaSelect value={area} onChange={setArea} className="field w-32" />
      </QuickAdd>
    </Card>
  )
}

/** Hours and minutes boxes for one amount of minutes. Both empty means not noted. */
function Duration({ minutes, onChange, label, size = 'w-14' }) {
  const has = typeof minutes === 'number'
  const hours = has ? Math.floor(minutes / 60) : ''
  const mins = has ? minutes % 60 : ''
  const set = (h, m) => onChange(h === '' && m === '' ? null : Math.min(24, Number(h) || 0) * 60 + Math.min(59, Number(m) || 0))
  return (
    <span className="inline-flex items-center gap-1">
      <input className={`field num min-h-9 px-1.5 py-1 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${size}`} type="number" min="0" max="24" inputMode="numeric" aria-label={`${label}, hours`} value={hours} onChange={(e) => set(e.target.value, mins)} />
      <span className="text-muted">h</span>
      <input className={`field num min-h-9 px-1.5 py-1 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${size}`} type="number" min="0" max="59" inputMode="numeric" aria-label={`${label}, minutes`} value={mins} onChange={(e) => set(hours, e.target.value)} />
      <span className="text-muted">m</span>
    </span>
  )
}

function ScreenTime({ today }) {
  const data = useData((d) => d)
  const target = data.screen.target
  const day = data.days[today]
  const has = typeof day?.screen === 'number'
  // A day keeps the limit it had, so changing the limit later does not rewrite history.
  const setScreen = (key, minutes) =>
    updateDay(key, (d) => {
      d.screen = minutes
      d.screenTarget ??= target
    })

  return (
    <Card title="Screen time" aside={`${screenStreak(data, today)} day streak`}>
      <div className="grid justify-items-center gap-3 py-3 text-center">
        <motion.div key={has ? 'noted' : 'none'} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
          <Smartphone size={44} strokeWidth={1.3} className="text-accent" />
        </motion.div>
        {has ? (
          <>
            <p className="title num text-5xl">{hoursMinutes(day.screen)}</p>
            <p className="text-muted">{underScreenLimit(day) ? 'Under your limit. Well done.' : `${hoursMinutes(day.screen - day.screenTarget)} over your limit.`}</p>
          </>
        ) : (
          <p className="title t-lg">Limit: {hoursMinutes(target)}</p>
        )}
        <div className="label grid-flow-col items-center gap-2">
          Today
          <Duration minutes={day?.screen ?? null} label="Screen time today" onChange={(m) => setScreen(today, m)} />
        </div>
        <p className="text-sm text-muted">Find it in your phone's Digital Wellbeing or Screen Time.</p>
      </div>
      <div className="label mt-2 grid-cols-[1fr_auto] items-center border-t border-line pt-4">
        Daily limit
        <Duration minutes={target} label="Daily limit" onChange={(m) => m && update((d) => void (d.screen.target = m))} />
      </div>
      <h3 className="mt-5 mb-1 text-sm text-muted">Last 7 days. Type a time to add or change it.</h3>
      <ul className="grid gap-1.5">
        {lastDays(today, 7)
          .reverse()
          .map((key) => {
            const past = data.days[key]
            const noted = typeof past?.screen === 'number'
            return (
              <li key={key} className="flex items-center gap-2 text-sm">
                <span className="w-20 flex-none text-muted">{format(key, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                <i className={`size-2.5 flex-none rounded-full ${underScreenLimit(past) ? 'bg-pill' : 'bg-line'}`} />
                <Duration size="w-11" minutes={past?.screen ?? null} label={`Screen time on ${format(key, { weekday: 'long', day: 'numeric', month: 'long' })}`} onChange={(m) => setScreen(key, m)} />
                <span className="whitespace-nowrap text-muted">{noted && (underScreenLimit(past) ? 'under' : 'over')}</span>
              </li>
            )
          })}
      </ul>
    </Card>
  )
}

function WakeUp({ today }) {
  const t = useT()
  const data = useData((d) => d)
  const target = data.wake.target
  const day = data.days[today]
  // A day keeps the target it had, so changing the target later does not rewrite history.
  const setWake = (key, wake) =>
    updateDay(key, (d) => {
      d.wake = wake || null
      d.wakeTarget ??= target
    })

  return (
    <Card title={t('Wake-up')} aside={`${wakeStreak(data, today)} day streak`}>
      <div className="grid justify-items-center gap-3 py-3 text-center">
        <motion.div key={day?.wake ?? 'none'} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
          <Sunrise size={44} strokeWidth={1.3} className="text-accent" />
        </motion.div>
        {day?.wake ? (
          <>
            <p className="title num text-5xl">{time12(day.wake)}</p>
            <p className="text-muted">{wokeOnTime(day) ? 'On time. Well done.' : `Later than ${time12(day.wakeTarget)}. Tomorrow is a new try.`}</p>
            <label className="label grid-flow-col items-center gap-2">
              I woke up at
              <input className="field w-36" type="time" value={day.wake} onChange={(e) => setWake(today, e.target.value)} />
            </label>
          </>
        ) : (
          <>
            <p className="title t-lg">Target: {time12(target)}</p>
            <button className="btn btn-main min-h-14 px-10 text-lg" onClick={() => setWake(today, nowTime())}>
              {t("I'm up")}
            </button>
            <form
              className="flex flex-wrap items-center justify-center gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                const { woke } = Object.fromEntries(new FormData(event.currentTarget))
                if (woke) setWake(today, woke)
              }}
            >
              <label className="label grid-flow-col items-center gap-2">
                or I woke up at
                <input className="field w-36" type="time" name="woke" required />
              </label>
              <button className="btn btn-soft">Save</button>
            </form>
            <p className="text-sm text-muted">Up to 15 minutes late still counts.</p>
          </>
        )}
      </div>
      <label className="label mt-2 grid-cols-[1fr_auto] items-center border-t border-line pt-4">
        Target time
        <input className="field w-36" type="time" required value={target} onChange={(e) => e.target.value && update((d) => void (d.wake.target = e.target.value))} />
      </label>
      <h3 className="mt-5 mb-1 text-sm text-muted">Last 7 days. Type a time to add or change it.</h3>
      <ul className="grid gap-1.5">
        {lastDays(today, 7)
          .reverse()
          .map((key) => {
            const past = data.days[key]
            return (
              <li key={key} className="flex items-center gap-3 text-sm">
                <span className="w-24 text-muted">{format(key, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                <i className={`size-2.5 flex-none rounded-full ${wokeOnTime(past) ? 'bg-pill' : 'bg-line'}`} />
                <input
                  className="field num min-h-9 w-32 py-1"
                  type="time"
                  aria-label={`Wake-up time on ${format(key, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                  value={past?.wake ?? ''}
                  onChange={(e) => setWake(key, e.target.value)}
                />
                <span className="whitespace-nowrap text-muted">{past?.wake && (wokeOnTime(past) ? 'on time' : 'late')}</span>
              </li>
            )
          })}
      </ul>
    </Card>
  )
}
