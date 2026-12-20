import { useState } from 'react'
import { Plus, RotateCcw } from 'lucide-react'
import { removeItem, update, updateWithUndo, useData } from '../lib/store'
import { newId, starterCare } from '../lib/defaults'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { careTypeFor } from '../lib/stats'
import { CARE_PARTS } from '../lib/constants'
import { WEEKDAYS, weekday } from '../lib/dates'
import { Card, DeleteButton, Empty, PageHead, QuickAdd, Tabs } from '../components/ui'

export default function Care() {
  const t = useT()
  const [tab, setTab] = useState('routine')
  const care = useData((d) => d.care)
  const isEmpty = care.types.length === 0 && care.products.length === 0

  const loadStarter = () => updateWithUndo(isEmpty ? 'Starter routine added' : 'Back to the starter routine', (d) => void (d.care = starterCare()))

  return (
    <>
      <PageHead title={t('Skin & Hair')} sub="A named routine for each day of the week.">
        <Tabs
          label="Skin and hair"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'routine', label: 'Routine' },
            { id: 'products', label: 'Products' },
          ]}
        />
        {!isEmpty && (
          <button className="btn btn-soft" onClick={loadStarter}>
            <RotateCcw size={15} /> Reset to default
          </button>
        )}
      </PageHead>
      {tab === 'products' && <Products />}
      {tab === 'routine' &&
        (care.types.length ? (
          <Routine />
        ) : (
          <div className="card">
            <Empty
              action={
                <button className="btn btn-main" onClick={loadStarter}>
                  Use the starter routine
                </button>
              }
            >
              No routine yet. Load a simple one and change anything you like.
            </Empty>
          </div>
        ))}
    </>
  )
}

function Routine() {
  const t = useT()
  const { today } = useToday()
  const data = useData((d) => d)
  const { types, week, swaps } = data.care
  const todayType = careTypeFor(data, today)
  const [pickedId, setPickedId] = useState(null)
  const type = types.find((x) => x.id === pickedId) ?? todayType ?? types[0]
  const findType = (d) => d.care.types.find((x) => x.id === type.id)

  function addType() {
    const id = newId()
    update((d) => void d.care.types.push({ id, name: 'New day type', steps: [] }))
    setPickedId(id)
  }

  const options = (
    <>
      <option value="">Nothing</option>
      {types.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name || 'No name'}
        </option>
      ))}
    </>
  )

  return (
    <div className="grid gap-4">
      <Card title="The week">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {WEEKDAYS.map((name, i) => (
            <label key={name} className={`label rounded-2xl p-2 ${weekday(today) === i ? 'bg-soft' : ''}`}>
              {name}
              <select className="field" value={week[i] ?? ''} onChange={(e) => update((d) => void (d.care.week[i] = e.target.value || null))}>
                {options}
              </select>
            </label>
          ))}
        </div>
        <label className="label mt-4 max-w-md grid-cols-[auto_1fr] items-center gap-3">
          Swap only today
          <select
            className="field"
            value={swaps[today] ?? ''}
            onChange={(e) =>
              update((d) => {
                if (e.target.value) d.care.swaps[today] = e.target.value
                else delete d.care.swaps[today]
              })
            }
          >
            <option value="">Keep the plan</option>
            {types.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name || 'No name'}
              </option>
            ))}
          </select>
        </label>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          {types.map((x) => (
            <button key={x.id} className="chip" aria-pressed={x.id === type.id} onClick={() => setPickedId(x.id)}>
              {x.name || 'No name'}
            </button>
          ))}
          <button className="chip" onClick={addType}>
            <Plus size={15} /> Day type
          </button>
        </div>
        <div className="mb-4 flex items-center gap-2">
          <input
            className="title t-lg min-w-0 flex-1 rounded-md bg-transparent py-1"
            aria-label="Day type name"
            maxLength={30}
            value={type.name}
            onChange={(e) => update((d) => void (findType(d).name = e.target.value))}
          />
          <DeleteButton
            label={type.name}
            onClick={() =>
              updateWithUndo('Day type deleted', (d) => {
                d.care.types = d.care.types.filter((x) => x.id !== type.id)
                d.care.week = d.care.week.map((id) => (id === type.id ? null : id))
              })
            }
          />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {CARE_PARTS.map((part) => (
            <section key={part.id}>
              <h3 className="title t-md mb-2">{t(part.label)}</h3>
              <ul className="grid gap-3">
                {type.steps
                  .filter((s) => s.part === part.id)
                  .map((step) => (
                    <CareStep key={step.id} step={step} findType={findType} />
                  ))}
              </ul>
              <QuickAdd placeholder={`${part.label} step`} onAdd={(name) => update((d) => void findType(d).steps.push({ id: newId(), part: part.id, name, note: '', toBuy: false }))} />
            </section>
          ))}
        </div>
      </Card>
    </div>
  )
}

function CareStep({ step, findType }) {
  return (
    <li className="flex items-start gap-1 rounded-2xl bg-soft py-2 pr-1 pl-3">
      <div className="min-w-0 flex-1">
        <p className="break-words">{step.name}</p>
        <input
          className="w-full rounded bg-transparent text-sm text-muted"
          placeholder="Product or note"
          aria-label={`Note for ${step.name}`}
          maxLength={100}
          value={step.note}
          onChange={(e) => update((d) => void (findType(d).steps.find((s) => s.id === step.id).note = e.target.value))}
        />
      </div>
      <ToBuy on={step.toBuy} name={step.name} onChange={() => update((d) => void (findType(d).steps.find((s) => s.id === step.id).toBuy = !step.toBuy))} />
      <DeleteButton small label={step.name} onClick={() => removeItem('Step deleted', (d) => findType(d).steps, step.id)} />
    </li>
  )
}

const ToBuy = ({ on, name, onChange }) => (
  <button className="chip min-h-8 px-2.5 text-sm" aria-pressed={on} aria-label={`${name}: to buy`} onClick={onChange}>
    To buy
  </button>
)

function Products() {
  const { products, types } = useData((d) => d.care)
  const find = (d, id) => d.care.products.find((p) => p.id === id)
  const stepsToBuy = [...new Set(types.flatMap((type) => type.steps.filter((s) => s.toBuy).map((s) => s.name)))]
  const shopping = [...products.filter((p) => p.toBuy).map((p) => p.name), ...stepsToBuy]

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
      <Card title="My products" aside={`${products.length}`}>
        {products.length === 0 && <Empty>List what you own, so you know when it runs out.</Empty>}
        <ul className="grid gap-2">
          {products.map((product) => (
            <li key={product.id} className="flex items-center gap-2 rounded-2xl bg-soft py-2 pr-1 pl-4">
              <div className="min-w-0 flex-1">
                <p className="break-words">{product.name}</p>
                <input className="w-full rounded bg-transparent text-sm text-muted" placeholder="When or how to use it" aria-label={`Note for ${product.name}`} maxLength={100} value={product.note} onChange={(e) => update((d) => void (find(d, product.id).note = e.target.value))} />
              </div>
              <ToBuy on={product.toBuy} name={product.name} onChange={() => update((d) => void (find(d, product.id).toBuy = !product.toBuy))} />
              <DeleteButton small label={product.name} onClick={() => removeItem('Product deleted', (d) => d.care.products, product.id)} />
            </li>
          ))}
        </ul>
        <QuickAdd placeholder="New product" onAdd={(name) => update((d) => void d.care.products.push({ id: newId(), name, note: '', toBuy: false }))} />
      </Card>
      <Card title="To buy">
        {shopping.length === 0 ? (
          <Empty>Nothing to buy.</Empty>
        ) : (
          <>
            <ul className="grid list-disc gap-1 pl-5">
              {shopping.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
            <button
              className="btn btn-soft mt-4"
              onClick={() =>
                updateWithUndo('Added to your grocery list', (d) => {
                  if (!d.groceries.lists.length) d.groceries.lists.push({ id: newId(), name: 'Groceries', items: [] })
                  const { items } = d.groceries.lists[0]
                  for (const name of shopping) if (!items.some((i) => i.name === name)) items.push({ id: newId(), name, qty: '', done: false })
                })
              }
            >
              Add to grocery list
            </button>
          </>
        )}
      </Card>
    </div>
  )
}
