import { useState } from 'react'
import { motion } from 'motion/react'
import { Flame, Sunrise } from 'lucide-react'
import { removeItem, update, updateDay, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { format, lastDays, nowTime, shortDate, time12 } from '../lib/dates'
import { habitPercent, habitStreak, wakeStreak, wokeOnTime } from '../lib/stats'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { AreaSelect, AreaTag, Card, CountUp, DeleteButton, Empty, PageHead, QuickAdd } from '../components/ui'
import { HabitGrid } from '../components/charts'

export default function Habits() {
  const t = useT()
  const { today } = useToday()
  const data = useData((d) => d)
  const [area, setArea] = useState('Health')
  const days = lastDays(today, 14)

  const toggle = (id, key) =>
    updateDay(key, (day) => {
      day.habits ??= {}
      day.habits[id] = !day.habits[id]
    })

  return (
    <>
      <PageHead title={t('Habits')} sub="Small things, done often." />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.6fr]">
        <WakeUp today={today} />
        <Card title="Last 2 weeks" aside={data.habits.length > 0 && <CountUp value={habitPercent(data, days)} format={(n) => `${Math.round(n)}% done`} />}>
          {data.habits.length === 0 && <Empty>No habits yet. Start with one so small it feels silly.</Empty>}
          <ul className="grid gap-5">
            {data.habits.map((habit) => {
              const streak = habitStreak(data, habit.id, today)
              return (
                <li key={habit.id}>
                  <div className="mb-1.5 flex items-center gap-3">
                    <input
                      className="min-w-0 flex-1 truncate rounded-md bg-transparent py-1 font-semibold"
                      aria-label="Habit name"
                      value={habit.name}
                      maxLength={80}
                      onChange={(e) => update((d) => void (d.habits.find((h) => h.id === habit.id).name = e.target.value))}
                    />
                    <span className="hidden sm:block">
                      <AreaTag area={habit.area} />
                    </span>
                    <span className="num inline-flex items-center gap-1 text-sm" title="Days in a row">
                      <Flame size={15} className={streak ? 'text-accent' : 'text-muted'} /> {streak}
                    </span>
                    <DeleteButton small label={habit.name} onClick={() => removeItem('Habit deleted', (d) => d.habits, habit.id)} />
                  </div>
                  <HabitGrid days={days} dayLabel={shortDate} onToggle={toggle} rows={[{ id: habit.id, name: habit.name, isDone: (key) => Boolean(data.days[key]?.habits?.[habit.id]) }]} />
                </li>
              )
            })}
          </ul>
          {data.habits.length > 0 && (
            <p className="mt-3 flex justify-between text-sm text-muted">
              <span>{shortDate(days[0])}</span>
              <span>Tap a square to change it</span>
              <span>Today</span>
            </p>
          )}
          <QuickAdd placeholder="New habit" onAdd={(name) => update((d) => void d.habits.push({ id: newId(), name, area, createdAt: today }))}>
            <AreaSelect value={area} onChange={setArea} className="field w-32" />
          </QuickAdd>
        </Card>
      </div>
    </>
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
