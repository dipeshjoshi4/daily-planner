import { Pause, Play, RotateCcw } from 'lucide-react'
import { removeItem, showToast, update, useData, usePlanner } from '../lib/store'
import { newId } from '../lib/defaults'
import { useNow, useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { weekDays, WEEKDAYS } from '../lib/dates'
import { hoursLabel, minutesOn, percent, studyStreak } from '../lib/stats'
import { clock, elapsedMs, isActive, remainingMs, timer, useTimer } from '../lib/timer'
import { Bar, Card, CountUp, DeleteButton, Empty, PageHead, QuickAdd, Ring, Tick } from '../components/ui'
import { SimpleBars } from '../components/charts'

export default function Studies() {
  const t = useT()
  const { today } = useToday()
  const data = useData((d) => d)
  const { subjects, dailyTarget } = data.studies
  const week = weekDays(today)
  const weekMinutes = week.reduce((sum, key) => sum + minutesOn(data, key), 0)

  return (
    <>
      <PageHead title={t('Studies')} sub="Grind on the studies, one round at a time." />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="grid min-w-0 gap-4">
          <FocusTimer subjects={subjects} />
          <LogByHand subjects={subjects} today={today} />
        </div>
        <div className="grid min-w-0 gap-4">
          <Card title={t('This week')} aside={`${studyStreak(data, today)} day streak`}>
            <p className="title mb-4 text-5xl">
              <CountUp value={weekMinutes} format={(n) => hoursLabel(Math.round(n))} />
            </p>
            <SimpleBars items={week.map((key, i) => ({ label: WEEKDAYS[i], value: minutesOn(data, key) }))} format={hoursLabel} target={dailyTarget} />
            <label className="label mt-3 grid-cols-[1fr_auto] items-center">
              Daily target in minutes
              <input className="field w-24" type="number" min="0" max="960" step="5" value={dailyTarget || ''} onChange={(e) => update((d) => void (d.studies.dailyTarget = Math.max(0, Number(e.target.value))))} />
            </label>
          </Card>
          <Subjects subjects={subjects} data={data} />
        </div>
      </div>
    </>
  )
}

function FocusTimer({ subjects }) {
  const userId = usePlanner((s) => s.user.id)
  const saved = useTimer()
  // A timer started by another account on this browser is not ours.
  const isMine = !saved.userId || saved.userId === userId
  const running = saved.startedAt !== null && isMine
  const now = useNow(250, running)
  const left = remainingMs(saved, now)
  const active = isActive(saved)
  const total = saved.minutes * 60_000

  if (!isMine) {
    return (
      <Card title="Focus timer">
        <Empty action={<button className="btn btn-soft" onClick={timer.reset}>Reset the timer</button>}>Another account on this browser left a timer running.</Empty>
      </Card>
    )
  }

  return (
    <Card title="Focus timer">
      <div className="grid justify-items-center gap-5 py-2">
        <Ring percent={percent(elapsedMs(saved, now), total)} size={210} stroke={10} color="var(--accent)">
          <span className="title num text-6xl" role="timer">
            {clock(left)}
          </span>
        </Ring>
        {active ? (
          <p className="text-muted">{subjects.find((s) => s.id === saved.subjectId)?.name ?? 'Study'}</p>
        ) : (
          <>
            <div className="flex flex-wrap justify-center gap-2">
              {[25, 45, 60].map((m) => (
                <button key={m} className="chip" aria-pressed={saved.minutes === m} onClick={() => timer.set({ minutes: m })}>
                  {m} min
                </button>
              ))}
              <input
                className="field w-24"
                type="number"
                min="1"
                max="240"
                aria-label="Minutes"
                value={saved.minutes || ''}
                onChange={(e) => timer.set({ minutes: Math.min(240, Math.max(0, Math.round(Number(e.target.value)))) })}
              />
            </div>
            <SubjectSelect subjects={subjects} value={saved.subjectId ?? ''} onChange={(id) => timer.set({ subjectId: id || null })} className="field max-w-64" />
          </>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn btn-main min-h-12 px-8" disabled={!saved.minutes} onClick={running ? timer.pause : timer.start}>
            {running ? <Pause size={17} /> : <Play size={17} />} {running ? 'Pause' : active ? 'Go on' : 'Start'}
          </button>
          {active && (
            <>
              <button className="btn btn-soft min-h-12" onClick={timer.finish}>
                Stop and log
              </button>
              <button className="icon-btn size-12 bg-soft" aria-label="Reset without logging" title="Reset without logging" onClick={timer.reset}>
                <RotateCcw size={17} />
              </button>
            </>
          )}
        </div>
      </div>
    </Card>
  )
}

const SubjectSelect = ({ subjects, value, onChange, className = 'field', ...rest }) => (
  <select className={className} aria-label="Subject" value={value} onChange={onChange && ((e) => onChange(e.target.value))} {...rest}>
    <option value="">No subject</option>
    {subjects.map((s) => (
      <option key={s.id} value={s.id}>
        {s.name}
      </option>
    ))}
  </select>
)

function LogByHand({ subjects, today }) {
  return (
    <Card title="Log by hand">
      <form
        className="grid grid-cols-2 gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const form = Object.fromEntries(new FormData(event.currentTarget))
          const minutes = Math.round(Number(form.minutes))
          if (!(minutes > 0)) return
          update((d) => void d.studies.sessions.push({ id: newId(), date: form.date, subjectId: form.subject || null, minutes }))
          event.currentTarget.elements.minutes.value = ''
          showToast(`Logged ${hoursLabel(minutes)}.`)
        }}
      >
        <SubjectSelect subjects={subjects} name="subject" defaultValue="" value={undefined} />
        <input className="field" name="minutes" type="number" min="1" max="960" placeholder="Minutes" aria-label="Minutes" required />
        <input className="field" name="date" type="date" defaultValue={today} max={today} aria-label="Date" required />
        <button className="btn btn-soft">Log</button>
      </form>
    </Card>
  )
}

function Subjects({ subjects, data }) {
  const find = (d, id) => d.studies.subjects.find((s) => s.id === id)
  return (
    <Card title="Subjects">
      {subjects.length === 0 && <Empty>Add what you are learning, then break it into topics.</Empty>}
      <div className="grid gap-3">
        {subjects.map((subject) => {
          const done = subject.topics.filter((x) => x.done).length
          const minutes = data.studies.sessions.filter((s) => s.subjectId === subject.id).reduce((sum, s) => sum + s.minutes, 0)
          return (
            <details key={subject.id} className="rounded-2xl bg-soft px-4 py-3">
              <summary className="list-none">
                <span className="flex items-baseline justify-between gap-3">
                  <b className="min-w-0 truncate font-semibold">{subject.name}</b>
                  <span className="num flex-none text-sm text-muted">
                    {done} of {subject.topics.length} topics · {hoursLabel(minutes)}
                  </span>
                </span>
                <span className="mt-2 block">
                  <Bar percent={percent(done, subject.topics.length)} height={6} label={subject.name} />
                </span>
              </summary>
              <ul className="mt-3">
                {subject.topics.map((topic) => (
                  <li key={topic.id} className="flex items-center gap-2">
                    <Tick checked={topic.done} label={topic.name} onChange={() => update((d) => void (find(d, subject.id).topics.find((x) => x.id === topic.id).done = !topic.done))}>
                      <span className="break-words">{topic.name}</span>
                    </Tick>
                    <DeleteButton small label={topic.name} onClick={() => removeItem('Topic deleted', (d) => find(d, subject.id).topics, topic.id)} />
                  </li>
                ))}
              </ul>
              <QuickAdd placeholder="New topic" onAdd={(name) => update((d) => void find(d, subject.id).topics.push({ id: newId(), name, done: false }))} />
              <button className="mt-3 text-sm text-danger underline underline-offset-4" onClick={() => removeItem('Subject deleted', (d) => d.studies.subjects, subject.id)}>
                Delete subject
              </button>
            </details>
          )
        })}
      </div>
      <QuickAdd placeholder="New subject" onAdd={(name) => update((d) => void d.studies.subjects.push({ id: newId(), name, topics: [] }))} />
    </Card>
  )
}
