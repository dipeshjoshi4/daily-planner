import { useState } from 'react'
import { removeItem, update } from '../lib/store'
import { newId } from '../lib/defaults'
import { REPEATS } from '../lib/constants'
import { AreaSelect, FormActions, Modal } from './ui'

/** Add or edit one thing in the calendar. Pass `event` to edit, or `date` to add. */
export function EventForm({ event, date, onClose }) {
  const [form, setForm] = useState(event ?? { title: '', date, time: '', area: 'Work', repeat: 'none' })
  const set = (key) => (e) => setForm({ ...form, [key]: e.target?.value ?? e })

  function save(e) {
    e.preventDefault()
    const values = { ...form, title: form.title.trim() }
    if (!values.title) return
    update((data) => {
      const old = event && data.events.find((item) => item.id === event.id)
      if (old) Object.assign(old, values)
      else data.events.push({ ...values, id: newId(), done: {} })
    })
    onClose()
  }

  return (
    <Modal title={event ? 'Edit plan' : 'Add to plan'} onClose={onClose}>
      <form className="grid gap-3" onSubmit={save}>
        <label className="label">
          What
          <input className="field" value={form.title} onChange={set('title')} required maxLength={120} autoFocus />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="label">
            Date
            <input className="field" type="date" value={form.date} onChange={set('date')} required />
          </label>
          <label className="label">
            Time (optional)
            <input className="field" type="time" value={form.time} onChange={set('time')} />
          </label>
          <label className="label">
            Area
            <AreaSelect value={form.area} onChange={set('area')} />
          </label>
          <label className="label">
            Repeat
            <select className="field" value={form.repeat} onChange={set('repeat')}>
              {REPEATS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <FormActions
          onCancel={onClose}
          onDelete={
            event &&
            (() => {
              onClose()
              removeItem(event.repeat === 'none' ? 'Plan deleted' : 'Plan and its repeats deleted', (d) => d.events, event.id)
            })
          }
        />
      </form>
    </Modal>
  )
}
