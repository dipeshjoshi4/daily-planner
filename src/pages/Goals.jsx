import { useState } from 'react'
import { motion } from 'motion/react'
import { Minus, Pencil, Plus } from 'lucide-react'
import { removeItem, update, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { goalPercent, percent } from '../lib/stats'
import { areaColor } from '../lib/constants'
import { useT } from '../lib/i18n'
import { AreaSelect, Bar, CountUp, Empty, FormActions, Modal, PageHead, Ring } from '../components/ui'
import { Steps } from '../components/Steps'

export default function Goals() {
  const t = useT()
  const goals = useData((d) => d.goals)
  const year = useData((d) => d.profile.year)
  const [form, setForm] = useState(null)
  const average = goals.length ? Math.round(goals.reduce((sum, g) => sum + goalPercent(g), 0) / goals.length) : 0

  return (
    <>
      <PageHead title={t('Goals')} sub={goals.length ? `${goals.length} for ${year}, ${average}% of the way.` : `What do you want from ${year}?`}>
        <button className="btn btn-main" onClick={() => setForm({})}>
          <Plus size={17} /> New goal
        </button>
      </PageHead>
      {goals.length === 0 && (
        <div className="card">
          <Empty>A goal needs three things: a name, a reason, and one next step.</Empty>
        </div>
      )}
      <div className="grid items-start gap-x-4 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
        {goals.map((goal, i) => (
          <GoalCard key={goal.id} goal={goal} delay={(i % 3) * 0.07} onEdit={() => setForm({ goal })} />
        ))}
      </div>
      {form && <GoalForm goal={form.goal} onClose={() => setForm(null)} />}
    </>
  )
}

function GoalCard({ goal, delay, onEdit }) {
  const done = goalPercent(goal)
  const { measure } = goal
  const findGoal = (d) => d.goals.find((g) => g.id === goal.id)
  const jump = measure ? Math.max(1, Math.round(measure.target / 100)) : 1
  const move = (amount) =>
    update((d) => {
      const m = findGoal(d).measure
      m.current = Math.max(0, m.current + amount)
    })

  return (
    <motion.article initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay }}>
      {/* The folder tab */}
      <div className="ml-5 flex w-fit items-center gap-2 rounded-t-2xl border border-b-0 border-line bg-card px-4 pt-1.5 pb-1 text-sm">
        <i className="size-2.5 rounded-full" style={{ background: areaColor(goal.area) }} />
        {goal.area}
      </div>
      <div className="card">
        <div className="flex items-start gap-4">
          <Ring percent={done} size={76} stroke={7} color={areaColor(goal.area)}>
            <CountUp value={done} format={(n) => `${Math.round(n)}%`} />
          </Ring>
          <div className="min-w-0 flex-1">
            <h2 className="title t-lg break-words">{goal.title}</h2>
            {goal.why && (
              <p className="mt-1.5 text-muted italic">
                <b className="font-semibold">Why:</b> {goal.why}
              </p>
            )}
          </div>
          <button className="icon-btn" aria-label={`Edit ${goal.title}`} onClick={onEdit}>
            <Pencil size={16} />
          </button>
        </div>
        <div className="mt-4">
          <Steps steps={goal.steps} getSteps={(d) => findGoal(d).steps} withWhen />
        </div>
        {measure && (
          <div className="mt-4 border-t border-line pt-3">
            <div className="mb-2 flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate text-muted">{measure.label}</span>
              <span className="num">
                {measure.current.toLocaleString('en-IN')} / {measure.target.toLocaleString('en-IN')}
              </span>
              <button className="icon-btn size-8" aria-label={`Less: ${measure.label}`} onClick={() => move(-jump)}>
                <Minus size={14} />
              </button>
              <button className="icon-btn size-8 bg-soft" aria-label={`More: ${measure.label}`} onClick={() => move(jump)}>
                <Plus size={14} />
              </button>
            </div>
            <Bar percent={percent(measure.current, measure.target)} height={6} label={measure.label} />
          </div>
        )}
      </div>
    </motion.article>
  )
}

function GoalForm({ goal, onClose }) {
  const [area, setArea] = useState(goal?.area ?? 'Work')

  function save(event) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    const title = form.title.trim()
    if (!title) return
    const target = Number(form.target)
    const values = {
      title,
      area,
      why: form.why.trim(),
      measure: target > 0 ? { label: form.label.trim() || 'Progress', current: Math.max(0, Number(form.current) || 0), target } : null,
    }
    update((d) => {
      const old = goal && d.goals.find((g) => g.id === goal.id)
      if (old) Object.assign(old, values)
      else d.goals.push({ id: newId(), steps: [], ...values })
    })
    onClose()
  }

  return (
    <Modal title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form className="grid gap-3" onSubmit={save}>
        <label className="label">
          Goal
          <input className="field" name="title" defaultValue={goal?.title} required maxLength={80} autoFocus />
        </label>
        <label className="label">
          Area
          <AreaSelect value={area} onChange={setArea} />
        </label>
        <label className="label">
          Why it matters
          <input className="field" name="why" defaultValue={goal?.why} maxLength={160} />
        </label>
        <fieldset>
          <legend className="mb-1 text-sm text-muted">Count something (optional)</legend>
          <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
            <input className="field" name="label" aria-label="What to count" placeholder="Books read" defaultValue={goal?.measure?.label} maxLength={40} />
            <input className="field" name="current" type="number" min="0" step="any" aria-label="Now" placeholder="Now" defaultValue={goal?.measure?.current} />
            <input className="field" name="target" type="number" min="0" step="any" aria-label="Target" placeholder="Target" defaultValue={goal?.measure?.target} />
          </div>
        </fieldset>
        <FormActions
          onCancel={onClose}
          onDelete={
            goal &&
            (() => {
              onClose()
              removeItem('Goal deleted', (d) => d.goals, goal.id)
            })
          }
        />
      </form>
    </Modal>
  )
}
