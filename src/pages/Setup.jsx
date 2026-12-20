import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Check } from 'lucide-react'
import { update, useData } from '../lib/store'
import { MOODS } from '../lib/constants'
import { GOAL_IDEAS, HABIT_IDEAS, newId, WORD_IDEAS } from '../lib/defaults'
import { todayKey } from '../lib/dates'
import { AreaSelect } from '../components/ui'

export default function Setup() {
  const navigate = useNavigate()
  const { mood, mode, year, setupDone } = useData((d) => d.profile)
  const [step, setStep] = useState(0)
  const [goals, setGoals] = useState([])
  const [habits, setHabits] = useState([])
  const [word, setWord] = useState('')
  const [leaving, setLeaving] = useState(false)

  if (setupDone && !leaving) return <Navigate to="/year" replace />

  const setProfile = (values) => update((d) => void Object.assign(d.profile, values))

  function finish() {
    setLeaving(true)
    // Let the card melt away first, then open the dashboard.
    setTimeout(() => {
      update((d) => {
        const createdAt = todayKey()
        d.goals.push(...goals.map((g) => ({ id: newId(), title: g.name, area: g.area, why: '', steps: [], measure: null })))
        d.habits.push(...habits.map((h) => ({ id: newId(), name: h.name, area: h.area, createdAt })))
        Object.assign(d.profile, { word: word.trim(), setupDone: true })
      })
      navigate('/year', { replace: true })
    }, 850)
  }

  const steps = [
    {
      title: 'Choose a mood',
      sub: 'You can change it any time.',
      body: (
        <>
          <div className="grid grid-cols-3 gap-3">
            {MOODS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={mood === option.id}
                className={`grid justify-items-center gap-2 rounded-2xl border p-3 transition-colors ${mood === option.id ? 'border-ink bg-soft' : 'border-line hover:bg-soft'}`}
                onClick={() => setProfile({ mood: option.id })}
              >
                <span className="grid size-14 place-items-center rounded-full shadow-inner" style={{ background: option.swatch }}>
                  {mood === option.id && <Check color="#fff" />}
                </span>
                {option.name}
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-center gap-2">
            {[
              ['night', 'Glowing night'],
              ['paper', 'Light paper'],
            ].map(([id, label]) => (
              <button key={id} type="button" className="chip" aria-pressed={mode === id} onClick={() => setProfile({ mode: id })}>
                {label}
              </button>
            ))}
          </div>
        </>
      ),
    },
    {
      title: `What do you want from ${year}?`,
      sub: 'Pick a few goals or add your own.',
      body: <ChipPicker ideas={GOAL_IDEAS.map((g) => ({ name: g.title, area: g.area }))} picked={goals} onChange={setGoals} placeholder="My own goal" />,
    },
    {
      title: 'Small things, every day',
      sub: 'Two or three habits are enough to start.',
      body: <ChipPicker ideas={HABIT_IDEAS} picked={habits} onChange={setHabits} placeholder="My own habit" />,
    },
    {
      title: `One word for ${year}`,
      sub: 'It will sit at the top of your dashboard.',
      body: (
        <>
          <input className="field title t-lg min-h-16 text-center" aria-label="Your word" placeholder="Steady" maxLength={16} value={word} onChange={(e) => setWord(e.target.value)} />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {WORD_IDEAS.map((idea) => (
              <button key={idea} type="button" className="chip" aria-pressed={word === idea} onClick={() => setWord(idea)}>
                {idea}
              </button>
            ))}
          </div>
        </>
      ),
    },
  ]
  const last = step === steps.length - 1

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8">
      <motion.form
        className="card w-full max-w-xl bg-panel p-6 sm:p-8"
        initial={{ opacity: 0, y: 24 }}
        animate={leaving ? { opacity: 0, scale: 1.25, filter: 'blur(28px)' } : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: leaving ? 0.85 : 0.5, ease: 'easeInOut' }}
        onSubmit={(event) => {
          event.preventDefault()
          if (last) finish()
          else setStep(step + 1)
        }}
      >
        <div className="mb-6 flex gap-1.5" role="img" aria-label={`Step ${step + 1} of ${steps.length}`}>
          {steps.map((s, i) => (
            <span key={s.title} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-pill' : 'bg-line'}`} />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.22 }}>
            <h1 className="title t-lg text-center">{steps[step].title}</h1>
            <p className="mt-1 mb-6 text-center text-muted">{steps[step].sub}</p>
            {steps[step].body}
          </motion.div>
        </AnimatePresence>
        <div className="mt-8 flex justify-between">
          <button type="button" className={`btn btn-soft ${step === 0 ? 'invisible' : ''}`} onClick={() => setStep(step - 1)}>
            Back
          </button>
          <button type="submit" className="btn btn-main px-7" disabled={leaving}>
            {last ? `Open my ${year}` : 'Next'}
          </button>
        </div>
      </motion.form>
    </main>
  )
}

function ChipPicker({ ideas, picked, onChange, placeholder }) {
  const [text, setText] = useState('')
  const [area, setArea] = useState('Work')
  const isPicked = (item) => picked.some((p) => p.name === item.name)
  const own = picked.filter((p) => !ideas.some((idea) => idea.name === p.name))
  const toggle = (item) => onChange(isPicked(item) ? picked.filter((p) => p.name !== item.name) : [...picked, item])
  const addOwn = () => {
    const name = text.trim()
    if (name && !isPicked({ name })) onChange([...picked, { name, area }])
    setText('')
  }

  return (
    <>
      <div className="flex flex-wrap justify-center gap-2">
        {[...ideas, ...own].map((item) => (
          <button key={item.name} type="button" className="chip" aria-pressed={isPicked(item)} onClick={() => toggle(item)}>
            {item.name}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          className="field min-w-40 flex-1"
          placeholder={placeholder}
          aria-label={placeholder}
          maxLength={80}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault() // Enter adds the chip instead of going to the next step
            addOwn()
          }}
        />
        <AreaSelect value={area} onChange={setArea} className="field w-32" />
        <button type="button" className="btn btn-soft" onClick={addOwn} disabled={!text.trim()}>
          Add
        </button>
      </div>
    </>
  )
}
