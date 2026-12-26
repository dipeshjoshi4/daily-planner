import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { removeItem, showToast, update, updateWithUndo, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { addDays, addMonths, daysInMonth, dayWords, format, monthName, monthOf, shortDate, weekDays, WEEKDAYS } from '../lib/dates'
import { dayMoney, extraTotal, monthMoney, percent, roundUpDays, rupees } from '../lib/stats'
import { INVEST_FILL, outColor, SPEND_CATEGORIES, spendColor } from '../lib/constants'
import { Bar, Card, CountUp, DayChooser, DeleteButton, Empty, PageHead, Tabs, Tick } from '../components/ui'
import { SimpleBars, StackedBar } from '../components/charts'

// Bills have their own card, so they are not offered in the expense form.
const EXPENSE_CATEGORIES = SPEND_CATEGORIES.filter((c) => c !== 'Bills')
const readForm = (event) => {
  event.preventDefault()
  return Object.fromEntries(new FormData(event.currentTarget))
}

/** The dates an investment of this month can have. The current month stops at today. */
const datesOf = (month, today) => {
  const last = `${month}-${daysInMonth(month)}`
  return { min: `${month}-01`, max: month === monthOf(today) ? today : last }
}

/** A small date box for one saved item. Dates outside min and max are ignored. */
function ItemDate({ label, name, value, min, max, onChange }) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      {label}
      <input className="field min-h-9 w-36 py-1 text-sm" type="date" aria-label={`${label}: ${name}`} min={min} max={max} value={value} onChange={(e) => e.target.value >= min && e.target.value <= max && onChange(e.target.value)} />
    </label>
  )
}

export default function Money() {
  const t = useT()
  const { today } = useToday()
  const [view, setView] = useState('month')
  const [month, setMonth] = useState(monthOf(today))
  const [weekDay, setWeekDay] = useState(today)
  const [day, setDay] = useState(today)
  const isMonth = view === 'month'
  const dayBox = (
    <>
      <DaySpending day={day} setDay={setDay} today={today} />
      <Extra today={today} />
    </>
  )
  const days = weekDays(weekDay)
  const move = (n) => (isMonth ? setMonth(addMonths(month, n)) : setWeekDay(addDays(weekDay, n * 7)))

  return (
    <>
      <PageHead title={t('Money')} sub={isMonth ? monthName(month) : `${shortDate(days[0])} – ${shortDate(days[6])}`}>
        <button className="icon-btn bg-card" aria-label="Before" onClick={() => move(-1)}>
          <ChevronLeft size={18} />
        </button>
        <button className="icon-btn bg-card" aria-label="After" onClick={() => move(1)}>
          <ChevronRight size={18} />
        </button>
        <Tabs
          label="Period"
          value={view}
          onChange={setView}
          options={[
            { id: 'month', label: 'Month' },
            { id: 'week', label: 'Week' },
          ]}
        />
      </PageHead>
      {isMonth ? (
        <MonthView month={month} today={today} dayBox={dayBox} />
      ) : (
        <WeekView days={days} today={today} dayBox={dayBox} />
      )}
    </>
  )
}

/** Everything paid on one day. The day can be changed, and each part is shown on its own. */
function DaySpending({ day, setDay, today }) {
  const money = dayMoney(
    useData((d) => d),
    day,
  )
  return (
    <Card title="Spending by day" aside={format(day, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}>
      <DayChooser day={day} today={today} onChange={setDay} label="Spending" />
      <p className="mt-4 text-muted">Total {dayWords(day, today)}</p>
      <p className="title num text-4xl">
        <CountUp value={money.total} format={rupees} />
      </p>
      <RoundUp day={day} money={money} />
      <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-4">
        {[
          ['My spending', money.spent],
          ['Bills', money.bills],
          ['Invested', money.invested],
          ['Extra investment', money.extra],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="num truncate font-semibold">{rupees(value)}</dd>
          </div>
        ))}
      </dl>
      {money.items.length > 0 ? (
        <ul className="mt-3 grid gap-1.5 border-t border-line pt-3">
          {money.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <i className="size-2.5 flex-none rounded-full" style={{ background: outColor(item.label) }} />
              <span className="min-w-0 flex-1 truncate">
                {item.name} {item.name !== item.label && <span className="text-sm text-muted">{item.label}</span>}
              </span>
              <span className="num">{rupees(item.amount)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">Nothing paid {dayWords(day, today)}.</p>
      )}
      {money.undated > 0 && (
        <p className="mt-3 text-sm text-muted">
          {rupees(money.undated)} of bills and investments in {monthName(monthOf(day))} have no date yet, so no day counts them. Set their dates in the bills and investments lists.
        </p>
      )}
    </Card>
  )
}

/** Rounds the day's total up to the next ₹10. The difference goes to Extra investment. */
function RoundUp({ day, money }) {
  if (money.extra > 0) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="num text-sm text-muted">
          Rounded up from {rupees(money.paid)}, {rupees(money.extra)} went to Extra investment
        </span>
        <button className="btn btn-soft min-h-9 py-1 text-sm" onClick={() => update((d) => void delete d.money.roundUps[day])}>
          Undo round up
        </button>
      </div>
    )
  }
  if (money.toRound === 0) return money.paid > 0 && <p className="mt-2 text-sm text-muted">Already a round amount.</p>
  return (
    <button
      className="btn btn-main mt-3"
      onClick={() => {
        update((d) => void (d.money.roundUps[day] = true))
        showToast(`${rupees(money.toRound)} added to Extra investment`)
      }}
    >
      Round up to {rupees(money.paid + money.toRound)}
    </button>
  )
}

/** The money that rounding up has added this month. It starts at zero on the 1st; moving it to the investments is done by hand. */
function Extra({ today }) {
  const [all, setAll] = useState(false)
  const data = useData((d) => d)
  const month = monthOf(today)
  const lastMonth = addMonths(month, -1)
  const days = roundUpDays(data, month)
  const last = extraTotal(roundUpDays(data, lastMonth))
  return (
    <Card title="Extra investment" aside={days.length > 0 && `${days.length} ${days.length === 1 ? 'day' : 'days'} rounded up`}>
      <p className="title num text-4xl">
        <CountUp value={extraTotal(days)} format={rupees} />
      </p>
      <p className="num text-sm text-muted">
        In {monthName(month)}
        {last > 0 && `. Last month: ${rupees(last)}`}
      </p>
      {days.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Round up a day in Spending by day, and the added rupees collect here. It starts at ₹0 on the 1st of every month.</p>
      ) : (
        <>
          <ul className="mt-3 grid gap-1.5 border-t border-line pt-3">
            {days.slice(0, all ? undefined : 5).map((d) => (
              <li key={d.date} className="flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate">{format(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                <span className="num text-sm text-muted">
                  {rupees(d.paid)} → {rupees(d.total)}
                </span>
                <span className="num w-12 text-right">+{rupees(d.extra)}</span>
              </li>
            ))}
          </ul>
          {days.length > 5 && (
            <button className="btn btn-soft mt-3" onClick={() => setAll(!all)}>
              {all ? 'Show less' : `Show all ${days.length}`}
            </button>
          )}
        </>
      )}
    </Card>
  )
}

function MonthView({ month, today, dayBox }) {
  const money = monthMoney(
    useData((d) => d),
    month,
  )
  // Spending plus investments: everything that left this month, biggest first.
  const outgoing = [...money.categories, ...(money.invested > 0 ? [{ label: 'Invested', value: money.invested }] : [])].sort((a, b) => b.value - a.value)
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
      <div className="grid min-w-0 gap-4">
        <Card>
          <p className="text-muted">Left this month</p>
          <p className={`title my-1 text-5xl sm:text-6xl ${money.left < 0 ? 'text-danger' : ''}`}>
            <CountUp value={money.left} format={rupees} />
          </p>
          <p className="num mb-5 text-muted">
            {rupees(money.income)} in, {rupees(money.spent)} spent
            {money.invested > 0 && `, ${rupees(money.invested)} invested`}
            {money.billsToPay > 0 && `, ${rupees(money.billsToPay)} in bills to pay`}
          </p>
          <StackedBar items={outgoing} color={outColor} format={rupees} />
        </Card>
        {dayBox}
        <AddExpense today={today} />
        <Card title="Where it went">
          {outgoing.length ? (
            <ul className="grid gap-3">
              {outgoing.map((c) => (
                <li key={c.label} className="grid grid-cols-[4.5rem_1fr_5.5rem] items-center gap-3">
                  <span>{c.label}</span>
                  <Bar percent={percent(c.value, outgoing[0].value)} color={outColor(c.label)} label={c.label} />
                  <span className="num text-right text-sm">
                    {rupees(c.value)} <span className="text-muted">{percent(c.value, money.spent + money.invested)}%</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing spent this month yet.</Empty>
          )}
        </Card>
        <ExpenseList items={money.items} />
      </div>
      <div className="grid min-w-0 gap-4">
        <Income month={month} />
        <Investments month={month} invested={money.invested} today={today} />
        <Bills bills={money.bills} month={month} today={today} />
        <Savings />
        <Card title="Spending by week" aside="Without bills">
          <SimpleBars items={money.weeks} format={rupees} color="var(--accent)" />
        </Card>
      </div>
    </div>
  )
}

function WeekView({ days, today, dayBox }) {
  const expenses = useData((d) => d.money.expenses).filter((e) => e.date >= days[0] && e.date <= days[6])
  const sumOf = (list) => list.reduce((total, e) => total + e.amount, 0)
  const categories = EXPENSE_CATEGORIES.map((label) => ({ label, value: sumOf(expenses.filter((e) => e.category === label)) }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="grid min-w-0 gap-4">
        <Card>
          <p className="text-muted">Spent this week, without bills</p>
          <p className="title my-1 mb-5 text-5xl sm:text-6xl">
            <CountUp value={sumOf(expenses)} format={rupees} />
          </p>
          <StackedBar items={categories} color={spendColor} format={rupees} />
        </Card>
        {dayBox}
        <AddExpense today={today} />
      </div>
      <div className="grid min-w-0 gap-4">
        <Card title="Day by day">
          <SimpleBars items={days.map((key, i) => ({ label: WEEKDAYS[i], value: sumOf(expenses.filter((e) => e.date === key)) }))} format={rupees} color="var(--accent)" />
        </Card>
        <ExpenseList items={expenses} />
      </div>
    </div>
  )
}

function AddExpense({ today }) {
  function add(event) {
    const form = readForm(event)
    const amount = Number(form.amount)
    if (!(amount > 0)) return
    update((d) => void d.money.expenses.push({ id: newId(), amount, category: form.category, note: form.note.trim(), date: form.date }))
    event.currentTarget.reset()
    event.currentTarget.elements.amount.focus()
    showToast(`${rupees(amount)} added to ${form.category}`)
  }
  return (
    <Card title="Add expense">
      <form className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1.4fr_1.2fr_auto]" onSubmit={add}>
        <input className="field" name="amount" type="number" min="0.01" step="any" inputMode="decimal" placeholder="₹ Amount" aria-label="Amount in rupees" required />
        <select className="field" name="category" aria-label="Category">
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input className="field" name="note" placeholder="Note" aria-label="Note" maxLength={60} />
        <input className="field" name="date" type="date" aria-label="Date" defaultValue={today} required />
        <button className="btn btn-main col-span-2 sm:col-span-1">Add</button>
      </form>
    </Card>
  )
}

function ExpenseList({ items }) {
  const [all, setAll] = useState(false)
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Card title="Expenses" aside={`${items.length}`}>
      {items.length === 0 && <Empty>No expenses here yet.</Empty>}
      <ul>
        {sorted.slice(0, all ? undefined : 8).map((e) => (
          <li key={e.id} className="flex items-center gap-3 py-0.5">
            <i className="size-2.5 flex-none rounded-full" style={{ background: spendColor(e.category) }} />
            <span className="min-w-0 flex-1 truncate">
              {e.note || e.category} <span className="text-sm text-muted">{format(e.date, { day: 'numeric', month: 'short' })}</span>
            </span>
            <span className="num">{rupees(e.amount)}</span>
            <DeleteButton small label={e.note || e.category} onClick={() => removeItem('Expense deleted', (d) => d.money.expenses, e.id)} />
          </li>
        ))}
      </ul>
      {sorted.length > 8 && (
        <button className="btn btn-soft mt-3" onClick={() => setAll(!all)}>
          {all ? 'Show less' : `Show all ${sorted.length}`}
        </button>
      )}
    </Card>
  )
}

function NameAmountForm({ name, button, onAdd, children }) {
  return (
    <form
      className="mt-3 flex flex-wrap gap-2"
      onSubmit={(event) => {
        const form = readForm(event)
        const amount = Number(form.amount)
        if (!form.name.trim() || !(amount > 0)) return
        onAdd({ name: form.name.trim(), amount, ...(form.day && { day: Number(form.day) }), ...(form.date && { date: form.date }) })
        event.currentTarget.reset()
      }}
    >
      <input className="field min-w-24 flex-1" name="name" placeholder={name} aria-label={name} maxLength={40} required />
      <input className="field w-24" name="amount" type="number" min="0.01" step="any" inputMode="decimal" placeholder="₹" aria-label="Amount in rupees" required />
      {children}
      <button className="btn btn-soft">{button}</button>
    </form>
  )
}

function Income({ month }) {
  const income = useData((d) => d.money.income)
  const items = income.filter((i) => i.month === month)
  const last = income.filter((i) => i.month === addMonths(month, -1))
  return (
    <Card title="Income">
      {items.length === 0 && (
        <Empty
          action={
            last.length > 0 && (
              <button className="btn btn-soft" onClick={() => updateWithUndo('Copied last month', (d) => void d.money.income.push(...last.map((i) => ({ ...i, id: newId(), month }))))}>
                Copy last month
              </button>
            )
          }
        >
          No income added for this month.
        </Empty>
      )}
      <ul>
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-3">
            <span className="min-w-0 flex-1 truncate">{i.name}</span>
            <span className="num">{rupees(i.amount)}</span>
            <DeleteButton small label={i.name} onClick={() => removeItem('Income deleted', (d) => d.money.income, i.id)} />
          </li>
        ))}
      </ul>
      <NameAmountForm name="Salary, freelance…" button="Add" onAdd={(item) => update((d) => void d.money.income.push({ id: newId(), month, ...item }))} />
    </Card>
  )
}

function Investments({ month, invested, today }) {
  const { min, max } = datesOf(month, today)
  const startDate = month === monthOf(today) ? today : min
  const { investments, investTarget } = useData((d) => d.money)
  const items = investments.filter((i) => i.month === month)
  const last = investments.filter((i) => i.month === addMonths(month, -1))
  return (
    <Card title="Invested this month" aside={investTarget > 0 && `${percent(invested, investTarget)}% of target`}>
      <p className="title num t-lg">
        {rupees(invested)} {investTarget > 0 && <span className="text-base font-normal text-muted">of {rupees(investTarget)}</span>}
      </p>
      {investTarget > 0 && (
        <div className="mt-2">
          <Bar percent={percent(invested, investTarget)} color={INVEST_FILL} label="Invested this month" />
        </div>
      )}
      {items.length === 0 && last.length > 0 && (
        <button className="btn btn-soft mt-3" onClick={() => updateWithUndo('Copied last month', (d) => void d.money.investments.push(...last.map((i) => ({ ...i, id: newId(), month, date: startDate }))))}>
          Copy last month
        </button>
      )}
      <ul className="mt-2">
        {items.map((i) => (
          <li key={i.id} className="py-1">
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate">{i.name}</span>
              <span className="num">{rupees(i.amount)}</span>
              <DeleteButton small label={i.name} onClick={() => removeItem('Investment deleted', (d) => d.money.investments, i.id)} />
            </div>
            <ItemDate label="Invested on" name={i.name} min={min} max={max} value={i.date ?? ''} onChange={(date) => update((d) => void (d.money.investments.find((x) => x.id === i.id).date = date))} />
          </li>
        ))}
      </ul>
      <NameAmountForm key={month} name="SIP, stocks, gold…" button="Add" onAdd={(item) => update((d) => void d.money.investments.push({ id: newId(), month, ...item }))}>
        <input className="field w-40" name="date" type="date" aria-label="Investment date" min={min} max={max} defaultValue={startDate} required />
      </NameAmountForm>
      <label className="label mt-3 grid-cols-[1fr_auto] items-center">
        Monthly target
        <input className="field w-32" type="number" min="0" placeholder="₹" value={investTarget || ''} onChange={(e) => update((d) => void (d.money.investTarget = Math.max(0, Number(e.target.value))))} />
      </label>
      <p className="mt-2 text-sm text-muted">Investments count as money that has left this month, but not as spending.</p>
    </Card>
  )
}

function Bills({ bills, month, today }) {
  const dueText = (bill) => {
    if (bill.paid?.[month]) return 'Paid'
    const due = `${month}-${String(Math.min(bill.day, daysInMonth(month))).padStart(2, '0')}`
    return `${due < today ? 'Was due' : 'Due'} ${shortDate(due)}`
  }
  return (
    <Card title="Monthly bills">
      {bills.length === 0 && <Empty>Rent, internet, phone: add them once and tick them each month.</Empty>}
      <ul>
        {[...bills]
          .sort((a, b) => a.day - b.day)
          .map((bill) => (
            <li key={bill.id} className="flex flex-wrap items-center gap-x-2">
              <Tick
                strike={false}
                checked={Boolean(bill.paid?.[month])}
                label={`${bill.name} paid`}
                onChange={() =>
                  update((d) => {
                    const b = d.money.bills.find((x) => x.id === bill.id)
                    b.paid ??= {}
                    // The date it was paid. Bills ticked before dates existed hold `true`.
                    b.paid[month] = b.paid[month] ? false : today
                  })
                }
              >
                <span className="block truncate">{bill.name}</span>
                <span className="block text-sm text-muted">{dueText(bill)}</span>
              </Tick>
              <span className="num">{rupees(bill.amount)}</span>
              <DeleteButton small label={bill.name} onClick={() => removeItem('Bill deleted from every month', (d) => d.money.bills, bill.id)} />
              {bill.paid?.[month] && (
                <div className="w-full pb-1 pl-9">
                  <ItemDate
                    label="Paid on"
                    name={bill.name}
                    min={`${addMonths(month, -1)}-01`}
                    max={today}
                    value={bill.paid[month] === true ? '' : bill.paid[month]}
                    onChange={(date) => update((d) => void (d.money.bills.find((x) => x.id === bill.id).paid[month] = date))}
                  />
                </div>
              )}
            </li>
          ))}
      </ul>
      <NameAmountForm name="Bill" button="Add" onAdd={(item) => update((d) => void d.money.bills.push({ id: newId(), from: month, paid: {}, ...item }))}>
        <input className="field w-20" name="day" type="number" min="1" max="31" placeholder="Day" aria-label="Due day of the month" required />
      </NameAmountForm>
    </Card>
  )
}

function Savings() {
  const savings = useData((d) => d.money.savings)
  const set = (key, value) => update((d) => void (d.money.savings[key] = value))
  const done = percent(savings.current, savings.target)
  return (
    <Card title="Savings" aside={savings.target > 0 && `${done}%`}>
      <p className="title num t-lg mb-3">
        {rupees(savings.current)} {savings.target > 0 && <span className="text-base font-normal text-muted">of {rupees(savings.target)}</span>}
      </p>
      <Bar percent={done} label="Savings" />
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          const { amount } = readForm(event)
          set('current', Math.max(0, savings.current + Number(amount)))
          event.currentTarget.reset()
        }}
      >
        <input className="field" name="amount" type="number" step="any" placeholder="₹ Add (or −)" aria-label="Add to savings" required />
        <button className="btn btn-soft">Add</button>
      </form>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="label">
          Name
          <input className="field" value={savings.label} maxLength={24} onChange={(e) => set('label', e.target.value)} />
        </label>
        <label className="label">
          Target
          <input className="field" type="number" min="0" value={savings.target || ''} onChange={(e) => set('target', Math.max(0, Number(e.target.value)))} />
        </label>
      </div>
    </Card>
  )
}
