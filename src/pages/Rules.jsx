import { motion } from 'motion/react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { removeItem, update, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { useT } from '../lib/i18n'
import { DeleteButton, Empty, PageHead, QuickAdd } from '../components/ui'

export default function Rules() {
  const t = useT()
  const rules = useData((d) => d.rules)
  const move = (index, by) =>
    update((d) => {
      const [rule] = d.rules.splice(index, 1)
      d.rules.splice(index + by, 0, rule)
    })

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title={t('Rules')} sub="The few things you promised yourself." />
      {rules.length === 0 && (
        <div className="card">
          <Empty>Write a rule you want to live by. Short ones are easier to keep.</Empty>
        </div>
      )}
      <ol className="grid gap-3">
        {rules.map((rule, i) => (
          <motion.li key={rule.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="card flex items-center gap-3 py-3 sm:gap-5">
            <span className="title num t-lg w-8 flex-none text-center text-accent">{i + 1}</span>
            <textarea
              className="title t-md field-sizing-content min-w-0 flex-1 resize-none rounded-md bg-transparent py-1"
              aria-label={`Rule ${i + 1}`}
              rows="1"
              maxLength={200}
              value={rule.text}
              onChange={(e) => update((d) => void (d.rules.find((r) => r.id === rule.id).text = e.target.value))}
            />
            <span className="flex flex-none flex-col sm:flex-row">
              <button className="icon-btn" aria-label={`Move rule ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                <ChevronUp size={17} />
              </button>
              <button className="icon-btn" aria-label={`Move rule ${i + 1} down`} disabled={i === rules.length - 1} onClick={() => move(i, 1)}>
                <ChevronDown size={17} />
              </button>
            </span>
            <DeleteButton small label={`rule ${i + 1}`} onClick={() => removeItem('Rule deleted', (d) => d.rules, rule.id)} />
          </motion.li>
        ))}
      </ol>
      <QuickAdd placeholder="New rule" onAdd={(text) => update((d) => void d.rules.push({ id: newId(), text }))} />
    </div>
  )
}
