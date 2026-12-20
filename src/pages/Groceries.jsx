import { useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, Plus } from 'lucide-react'
import { removeItem, showToast, update, updateWithUndo, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { addDays, shortDate, WEEKDAYS, weekday, weekStart } from '../lib/dates'
import { MEALS } from '../lib/constants'
import { Card, DeleteButton, Empty, PageHead, QuickAdd, Tick } from '../components/ui'

export default function Groceries() {
  const t = useT()
  return (
    <>
      <PageHead title={t('Groceries')} sub="Lists to shop from, and meals for the week." />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.7fr]">
        <Lists />
        <Meals />
      </div>
    </>
  )
}

function Lists() {
  const lists = useData((d) => d.groceries.lists)
  const [pickedId, setPickedId] = useState(null)
  const [quantity, setQuantity] = useState('')
  const list = lists.find((l) => l.id === pickedId) ?? lists[0]
  const getItems = (d) => d.groceries.lists.find((l) => l.id === list.id).items
  const left = list?.items.filter((i) => !i.done).length

  function addList() {
    const id = newId()
    update((d) => void d.groceries.lists.push({ id, name: `List ${lists.length + 1}`, items: [] }))
    setPickedId(id)
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap gap-2">
        {lists.map((l) => (
          <button key={l.id} className="chip" aria-pressed={l.id === list?.id} onClick={() => setPickedId(l.id)}>
            {l.name || 'No name'}
          </button>
        ))}
        <button className="chip" onClick={addList}>
          <Plus size={15} /> List
        </button>
      </div>
      {!list && <Empty>Make a list to start.</Empty>}
      {list && (
        <>
          <div className="flex items-center gap-2">
            <input
              className="title t-lg min-w-0 flex-1 rounded-md bg-transparent py-1"
              aria-label="List name"
              maxLength={30}
              value={list.name}
              onChange={(e) => update((d) => void (d.groceries.lists.find((l) => l.id === list.id).name = e.target.value))}
            />
            <span className="num text-sm text-muted">{left} left</span>
            <DeleteButton label={`list ${list.name}`} onClick={() => removeItem('List deleted', (d) => d.groceries.lists, list.id)} />
          </div>
          <ul className="mt-2 grid">
            {list.items.map((item) => (
              <li key={item.id} className="flex items-center gap-2">
                <Tick checked={item.done} label={item.name} onChange={() => update((d) => void (getItems(d).find((i) => i.id === item.id).done = !item.done))}>
                  <span className="break-words">{item.name}</span>
                </Tick>
                <span className="text-sm text-muted">{item.qty}</span>
                <DeleteButton small label={item.name} onClick={() => removeItem('Item deleted', getItems, item.id)} />
              </li>
            ))}
          </ul>
          <QuickAdd
            placeholder="Item"
            onAdd={(name) => {
              update((d) => void getItems(d).push({ id: newId(), name, qty: quantity.trim(), done: false }))
              setQuantity('')
            }}
          >
            <input className="field w-24" placeholder="How much" aria-label="How much" maxLength={20} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </QuickAdd>
          {list.items.some((i) => i.done) && (
            <button
              className="btn btn-soft mt-3"
              onClick={() =>
                updateWithUndo('Ticked items removed', (d) => {
                  const target = d.groceries.lists.find((l) => l.id === list.id)
                  target.items = target.items.filter((i) => !i.done)
                })
              }
            >
              Remove ticked
            </button>
          )}
        </>
      )}
    </Card>
  )
}

function Meals() {
  const { today } = useToday()
  const [week, setWeek] = useState(weekStart(today))
  const meals = useData((d) => d.groceries.meals)
  const plan = meals[week] ?? {}
  const before = meals[addDays(week, -7)]
  const isThisWeek = week === weekStart(today)

  const set = (day, meal, text) =>
    update((d) => {
      d.groceries.meals[week] ??= {}
      d.groceries.meals[week][day] ??= {}
      d.groceries.meals[week][day][meal] = text
    })

  function copyLastWeek() {
    if (!before) return showToast('There are no meals in the week before this one.')
    updateWithUndo('Copied last week', (d) => void (d.groceries.meals[week] = structuredClone(before)))
  }

  return (
    <Card
      title={isThisWeek ? 'Meals this week' : `Meals, ${shortDate(week)} – ${shortDate(addDays(week, 6))}`}
      aside={
        <span className="flex flex-wrap justify-end gap-1">
          <button className="icon-btn" aria-label="Week before" onClick={() => setWeek(addDays(week, -7))}>
            <ChevronLeft size={18} />
          </button>
          <button className="icon-btn" aria-label="Week after" onClick={() => setWeek(addDays(week, 7))}>
            <ChevronRight size={18} />
          </button>
          <button className="btn btn-soft min-h-9" onClick={copyLastWeek}>
            <Copy size={15} /> Copy last week
          </button>
        </span>
      }
    >
      <div className="grid gap-3">
        {WEEKDAYS.map((name, day) => (
          <div key={name} className={`grid gap-2 rounded-2xl p-3 sm:grid-cols-[3rem_1fr] sm:items-center ${isThisWeek && weekday(today) === day ? 'bg-soft' : ''}`}>
            <h3 className="font-semibold">{name}</h3>
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              {MEALS.map((meal) => (
                <input
                  key={meal}
                  className="field"
                  placeholder={meal}
                  aria-label={`${name} ${meal}`}
                  maxLength={60}
                  value={plan[day]?.[meal] ?? ''}
                  onChange={(e) => set(day, meal, e.target.value)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
