import { useState } from 'react'
import { newId } from '../lib/defaults'
import { todayKey } from '../lib/dates'
import { update } from '../lib/store'
import { DeleteButton, QuickAdd, Tick } from './ui'

/**
 * A checklist used by goals and projects.
 * `getSteps` finds the right list inside the data, so this can change it.
 */
export function Steps({ steps, getSteps, withWhen }) {
  const [when, setWhen] = useState('')
  const change = (id, recipe) => update((data) => recipe(getSteps(data).find((s) => s.id === id)))

  return (
    <>
      <ul className="grid">
        {steps.map((step) => (
          <li key={step.id} className="flex items-center gap-2">
            <Tick
              checked={step.done}
              label={step.text}
              onChange={() =>
                change(step.id, (s) => {
                  s.done = !s.done
                  s.doneAt = s.done ? todayKey() : undefined
                })
              }
            >
              <span className="break-words">{step.text}</span>
            </Tick>
            {step.when && <span className="text-sm text-muted">{step.when}</span>}
            <DeleteButton
              small
              label={step.text}
              onClick={() =>
                update((data) => {
                  const list = getSteps(data)
                  list.splice(list.findIndex((s) => s.id === step.id), 1)
                })
              }
            />
          </li>
        ))}
      </ul>
      <QuickAdd
        placeholder="Next step"
        onAdd={(text) => {
          update((data) => void getSteps(data).push({ id: newId(), text, when, done: false }))
          setWhen('')
        }}
      >
        {withWhen && <input className="field w-28" placeholder="When" aria-label="When (Jan, Weekly, Daily)" list="when-ideas" maxLength={14} value={when} onChange={(e) => setWhen(e.target.value)} />}
      </QuickAdd>
      {withWhen && (
        <datalist id="when-ideas">
          {['Daily', 'Weekly', 'Monthly', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((w) => (
            <option key={w} value={w} />
          ))}
        </datalist>
      )}
    </>
  )
}
