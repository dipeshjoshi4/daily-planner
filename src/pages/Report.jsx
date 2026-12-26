import { useState } from 'react'
import { motion } from 'motion/react'
import { Briefcase, CalendarCheck, ChevronLeft, ChevronRight, GraduationCap, Smartphone, Sparkle, Sunrise, Wallet } from 'lucide-react'
import { useData } from '../lib/store'
import { addMonths, format, monthName, monthOf, shortDate, time12 } from '../lib/dates'
import { buildReport, clockTime, firstUse, hoursLabel, reportRange, rupees } from '../lib/stats'
import { useToday } from '../lib/hooks'
import { Bar, Card, Empty, PageHead } from '../components/ui'
import { AreaGraph } from '../components/charts'

const longDate = (key) => format(key, { day: 'numeric', month: 'long', year: 'numeric' })
const dayName = (key) => format(key, { weekday: 'short', day: 'numeric', month: 'short' })
const wakeLabel = (minutes) => (minutes === null ? '–' : time12(clockTime(minutes)))

/** One report per month. The heading says exactly which days it covers. */
export default function Report() {
  const { today } = useToday()
  const data = useData((d) => d)
  const [month, setMonth] = useState(monthOf(today))
  const range = reportRange(data, month, today)
  const canGoBack = addMonths(month, -1) >= monthOf(firstUse(data))
  const canGoOn = month < monthOf(today)

  const title = range ? `${range.days.length}-day report` : 'Report'
  const sub = range ? `${longDate(range.start)} – ${longDate(range.end)} · ${range.kind}` : monthName(month)

  return (
    <>
      <PageHead title={title} sub={sub}>
        <div className="flex items-center gap-2">
          <button className="icon-btn bg-card disabled:opacity-40" aria-label="Month before" disabled={!canGoBack} onClick={() => setMonth(addMonths(month, -1))}>
            <ChevronLeft size={18} />
          </button>
          <span className="num min-w-36 text-center font-semibold">{monthName(month)}</span>
          <button className="icon-btn bg-card disabled:opacity-40" aria-label="Month after" disabled={!canGoOn} onClick={() => setMonth(addMonths(month, 1))}>
            <ChevronRight size={18} />
          </button>
        </div>
      </PageHead>
      {range ? <Body key={month} data={data} range={range} /> : <Card><Empty>Nothing was noted in {monthName(month)} yet.</Empty></Card>}
    </>
  )
}

function Body({ data, range }) {
  const r = buildReport(data, range)
  const n = range.days.length
  const lines = [
    r.wake.noted && `woke up at ${wakeLabel(r.wake.average)} on average`,
    r.screen.noted && `used your screen ${hoursLabel(r.screen.average)} a day`,
    r.focus.total && `focused for ${hoursLabel(r.focus.total)} in all`,
    data.habits.length && `kept ${r.habits.percent}% of your habits`,
    `finished ${r.progress.average}% of your planned things`,
  ].filter(Boolean)

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Card className="md:col-span-2">
        <p className="title t-lg">
          In these {n} {n === 1 ? 'day' : 'days'} you {lines.length > 1 ? `${lines.slice(0, -1).join(', ')} and ${lines.at(-1)}` : lines[0]}.
        </p>
      </Card>

      <Card title={<Titled icon={Sunrise}>Wake-up</Titled>}>
        <Tiles items={[['Average', wakeLabel(r.wake.average)], ['Earliest', wakeLabel(r.wake.earliest)], ['Latest', wakeLabel(r.wake.latest)], ['Days noted', `${r.wake.noted} of ${n}`]]} />
        {r.wake.noted > 0 && n > 1 ? (
          <div className="mt-4">
            <AreaGraph items={r.wake.days.map((d) => ({ label: dayName(d.key), value: d.value }))} min={r.wake.earliest - 30} max={r.wake.latest + 30} format={wakeLabel} />
            <p className="text-xs text-muted">Higher on the line means a later wake-up.</p>
          </div>
        ) : (
          <NoData />
        )}
      </Card>

      <Card title={<Titled icon={Smartphone}>Screen time</Titled>}>
        <Tiles items={[['Daily average', r.screen.average === null ? '–' : hoursLabel(r.screen.average)], ['Total', hoursLabel(r.screen.total)], ['Highest day', r.screen.highest ? hoursLabel(r.screen.highest.value) : '–'], ['Days noted', `${r.screen.noted} of ${n}`]]} />
        {r.screen.noted > 0 ? <DayBars items={r.screen.days} format={hoursLabel} label="Screen time" /> : <NoData />}
      </Card>

      <Card title={<Titled icon={GraduationCap}>Focus work</Titled>}>
        <Tiles items={[['Total', hoursLabel(r.focus.total)], ['Daily average', hoursLabel(r.focus.average)], ['Days with focus', `${r.focus.activeDays} of ${n}`], ['Best day', r.focus.best ? `${shortDate(r.focus.best.key)}, ${hoursLabel(r.focus.best.value)}` : '–']]} />
        {r.focus.total > 0 ? (
          <>
            <DayBars items={r.focus.days} format={hoursLabel} label="Focus" />
            <ul className="mt-3 grid gap-2.5">
              {r.focus.subjects.map((x) => (
                <li key={x.name} className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate">{x.name}</span>
                  <Bar percent={(x.minutes / r.focus.subjects[0].minutes) * 100} color="var(--accent)" label={x.name} />
                  <span className="num w-16 text-right">{hoursLabel(x.minutes)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <NoData text="No focus time in these days. The timer on Studies adds it." />
        )}
      </Card>

      <Card title={<Titled icon={Sparkle}>Habits</Titled>} aside={data.habits.length > 0 && `${r.habits.percent}% done`}>
        {r.habits.list.length ? (
          <ul className="grid gap-3">
            {r.habits.list.map((h) => (
              <li key={h.id} className="grid gap-1.5 text-sm">
                <span className="flex justify-between gap-3">
                  <span className="truncate">{h.name}</span>
                  <span className="num text-muted">
                    {h.done} of {h.total} days · {h.percent}%
                  </span>
                </span>
                <Bar percent={h.percent} label={h.name} />
              </li>
            ))}
          </ul>
        ) : (
          <NoData text="No habits yet." />
        )}
      </Card>

      <Card title={<Titled icon={CalendarCheck}>Your days</Titled>}>
        <Tiles items={[['Average done', `${r.progress.average}%`], ['Best day', r.progress.best ? `${shortDate(r.progress.best.key)}, ${r.progress.best.value}%` : '–']]} />
        <DayBars items={r.progress.days} format={(v) => `${v}% done`} label="Done" max={100} />
      </Card>

      <Card title={<Titled icon={Wallet}>Money</Titled>} aside={`all of ${monthName(range.month)}`}>
        <Tiles items={[['Income', rupees(r.money.income)], ['Spent', rupees(r.money.spent)], ['Invested', rupees(r.money.invested)], ['Left', rupees(r.money.left)], ...(r.money.extra > 0 ? [['Extra investment', rupees(r.money.extra)]] : [])]} />
      </Card>

      <Card title={<Titled icon={Briefcase}>Work</Titled>}>
        <Tiles items={[['Job applications sent', r.jobsSent], ['X posts posted', r.posted]]} />
        <p className="mt-4 mb-1 text-sm text-muted">Projects right now</p>
        <Tiles items={Object.entries(r.projects)} />
      </Card>
    </div>
  )
}

const Titled = ({ icon: Icon, children }) => (
  <span className="inline-flex items-center gap-2">
    <Icon size={20} strokeWidth={1.5} className="text-accent" /> {children}
  </span>
)

const NoData = ({ text = 'Nothing noted in these days yet.' }) => <p className="mt-4 text-sm text-muted">{text}</p>

function Tiles({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="title num t-md truncate">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** One thin bar per day. Days with nothing noted leave a gap. Hover or tap a bar to read it. */
function DayBars({ items, format, label, max }) {
  const [active, setActive] = useState(null)
  const top = max ?? Math.max(1, ...items.map((i) => i.value ?? 0))
  const picked = active !== null && items[active]
  return (
    <div className="mt-4">
      <div className="flex h-28 items-end gap-[2px] border-b border-line" onMouseLeave={() => setActive(null)}>
        {items.map((item, i) => (
          <div
            key={item.key}
            role="img"
            aria-label={`${label}, ${dayName(item.key)}: ${item.value === null ? 'not noted' : format(item.value)}`}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-end"
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
          >
            <motion.div
              className="w-full rounded-t-[3px]"
              style={{ background: 'var(--accent)', opacity: active === null || active === i ? 1 : 0.45, minHeight: item.value ? 3 : 0 }}
              initial={{ height: 0 }}
              whileInView={{ height: `${((item.value ?? 0) / top) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: Math.min(i, 30) * 0.012, ease: [0.2, 0.7, 0.3, 1] }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted">
        <span>{shortDate(items[0].key)}</span>
        <span>{shortDate(items.at(-1).key)}</span>
      </div>
      <p className="num mt-1 min-h-5 text-sm text-muted">{picked ? `${dayName(picked.key)}: ${picked.value === null ? 'not noted' : format(picked.value)}` : 'Hover or tap a bar to see the day.'}</p>
    </div>
  )
}
