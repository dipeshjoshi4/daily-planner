import { Link } from 'react-router'
import { useData } from '../lib/store'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { format, lastDays, shortDate, time12, weekDays } from '../lib/dates'
import { areaProgress, dayProgress, dayStreak, doneByArea, habitPercent, minutesOn, nextUp, percent, rupees, wakeStreak } from '../lib/stats'
import { AREAS, areaColor, ENERGY_WORDS } from '../lib/constants'
import { AreaTag, Bar, Card, CountUp, Empty } from '../components/ui'
import { AreaGraph, Donut, DoneLeftBars, HabitGrid } from '../components/charts'

export default function Year() {
  const t = useT()
  const { today, time } = useToday()
  const data = useData((d) => d)
  const { profile, money, studies } = data
  const twoWeeks = lastDays(today, 14)

  const week = weekDays(today).map((key) => ({ label: format(key, { weekday: 'long' }), isToday: key === today, ...dayProgress(data, key) }))
  const weekDone = week.reduce((sum, d) => sum + d.done, 0)
  const weekTotal = week.reduce((sum, d) => sum + d.total, 0)
  const energy = twoWeeks.map((key) => ({ label: shortDate(key), value: data.days[key]?.energy ?? null }))
  const balance = doneByArea(data, lastDays(today, 30), AREAS)
  const areas = areaProgress(data, AREAS)
  const next = nextUp(data, today, time)

  const weekMinutes = weekDays(today).reduce((sum, key) => sum + minutesOn(data, key), 0)
  const weekHours = Math.round((studies.dailyTarget * 7) / 60)
  const tiles = [
    { label: 'Study this week', value: weekMinutes / 60, format: (n) => `${n.toFixed(1)}h`, note: `of ${weekHours}h`, percent: percent(weekMinutes / 60, weekHours), to: '/studies' },
    { label: money.savings.label, value: money.savings.current, format: rupees, note: money.savings.target ? `of ${rupees(money.savings.target)}` : 'Set a target', percent: percent(money.savings.current, money.savings.target), to: '/money' },
    { label: 'Day streak', value: dayStreak(data, today), note: 'days with something done', to: '/today' },
    { label: 'Wake-up streak', value: wakeStreak(data, today), note: `up by ${time12(data.wake.target)}`, to: '/habits' },
  ]

  return (
    <>
      <section className="card mb-4 grid items-end gap-6 p-6 lg:grid-cols-[1fr_1.3fr] lg:p-8">
        <div>
          <p className="text-muted">
            {profile.name}, {profile.year}
          </p>
          <h1 className="title t-xl mt-1">
            {profile.word ? (
              <>
                My word is <em>{profile.word.toLowerCase()}.</em>
              </>
            ) : (
              <>
                A year, <em>stone by stone.</em>
              </>
            )}
          </h1>
          <Link to="/intro" className="mt-3 inline-block text-sm text-muted underline underline-offset-4">
            Play the opening again
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {tiles.map((tile) => (
            <Link key={tile.label} to={tile.to} className="flex flex-col rounded-2xl bg-soft p-4 transition-colors hover:bg-line">
              <span className="truncate text-sm text-muted">{tile.label}</span>
              <span className="title t-lg mt-1">
                <CountUp value={tile.value} format={tile.format} />
              </span>
              <span className="num text-sm text-muted">{tile.note}</span>
              {tile.percent !== undefined && (
                <span className="mt-auto pt-2">
                  <Bar percent={tile.percent} height={5} label={tile.label} />
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card title={t('This week')} aside={`${weekDone} of ${weekTotal} ${t('done')}`}>
          <DoneLeftBars days={week} />
        </Card>

        <Card title={t('Energy')} aside="Last 2 weeks" delay={0.05}>
          {energy.some((e) => e.value) ? (
            <AreaGraph items={energy} min={1} max={5} format={(n) => `${n}/5, ${t(ENERGY_WORDS[n - 1])}`} />
          ) : (
            <Empty>Set your energy on the Today page and the line will grow here.</Empty>
          )}
        </Card>

        <Card title={t('Habits')} aside="Last 2 weeks" delay={0.1}>
          {data.habits.length ? (
            <>
              <p className="mb-4 flex items-baseline gap-2">
                <span className="title text-5xl">
                  <CountUp value={habitPercent(data, twoWeeks)} format={(n) => `${Math.round(n)}%`} />
                </span>
                <span className="text-muted">of habits done</span>
              </p>
              <HabitGrid
                days={twoWeeks}
                dayLabel={shortDate}
                rows={data.habits.slice(0, 6).map((h) => ({ id: h.id, name: h.name, isDone: (key) => Boolean(data.days[key]?.habits?.[h.id]) }))}
              />
            </>
          ) : (
            <Empty action={<Link className="btn btn-soft" to="/habits">Add a habit</Link>}>No habits yet.</Empty>
          )}
        </Card>

        <Card title={t('Areas')} aside="Goal progress">
          {areas.length ? (
            <ul className="grid gap-3.5">
              {areas.map((row) => (
                <li key={row.area} className="grid grid-cols-[5rem_1fr_2.75rem] items-center gap-3">
                  <span>{row.area}</span>
                  <Bar percent={row.percent} label={row.area} />
                  <span className="num text-right text-sm text-muted">{row.percent}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty action={<Link className="btn btn-soft" to="/goals">Add a goal</Link>}>Goals fill these bars.</Empty>
          )}
        </Card>

        <Card title={t('Life balance')} aside="Last 30 days" delay={0.05}>
          {balance.some((b) => b.value) ? (
            <Donut items={balance} color={areaColor} centre="things done" />
          ) : (
            <Empty>Finish a few things and you will see where your time goes.</Empty>
          )}
        </Card>

        <Card title={t('Next up')} delay={0.1}>
          {next ? (
            <div className="grid gap-2">
              <p className="num text-muted">
                {next.date === today ? t('Today') : format(next.date, { weekday: 'long', day: 'numeric', month: 'short' })}
                {next.event.time && `, ${time12(next.event.time)}`}
              </p>
              <p className="title t-lg break-words">{next.event.title}</p>
              <AreaTag area={next.event.area} />
              <Link to="/today" className="btn btn-main mt-3 justify-self-start">
                Open today
              </Link>
            </div>
          ) : (
            <Empty action={<Link className="btn btn-soft" to="/calendar">Open calendar</Link>}>Nothing planned this week.</Empty>
          )}
        </Card>
      </div>
    </>
  )
}
