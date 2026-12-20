import { useState } from 'react'
import { motion } from 'motion/react'
import { ExternalLink, Pencil, Plus } from 'lucide-react'
import { removeItem, update, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { shortDate, weekStart } from '../lib/dates'
import { JOB_STAGES } from '../lib/constants'
import { webLink } from '../lib/webLink'
import { Card, CountUp, FormActions, Modal, PageHead } from '../components/ui'

export default function Jobs() {
  const t = useT()
  const { today } = useToday()
  const jobs = useData((d) => d.jobs)
  const [form, setForm] = useState(null)

  const sent = jobs.filter((j) => j.stage !== 'Saved')
  const numbers = [
    { label: 'Sent in total', value: sent.length },
    { label: 'Sent this week', value: sent.filter((j) => j.date >= weekStart(today)).length },
    { label: 'In interviews', value: jobs.filter((j) => j.stage === 'Interview').length },
    { label: 'Offers', value: jobs.filter((j) => j.stage === 'Offer').length },
  ]

  return (
    <>
      <PageHead title={t('Jobs')} sub="Every application in one place.">
        <button className="btn btn-main" onClick={() => setForm({})}>
          <Plus size={17} /> New application
        </button>
      </PageHead>
      <Card className="mb-5">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {numbers.map((n) => (
            <div key={n.label}>
              <dt className="text-sm text-muted">{n.label}</dt>
              <dd className="title text-4xl">
                <CountUp value={n.value} />
              </dd>
            </div>
          ))}
        </dl>
      </Card>
      <div className="grid items-start gap-5 md:grid-cols-3 xl:grid-cols-5 xl:gap-3">
        {JOB_STAGES.map((stage) => {
          const list = jobs.filter((j) => j.stage === stage).sort((a, b) => b.date.localeCompare(a.date))
          return (
            <section key={stage} className="grid min-w-0 gap-2.5">
              <h2 className="title t-md flex items-baseline gap-2 px-2">
                {stage} <span className="num text-base text-muted">{list.length}</span>
              </h2>
              {list.length === 0 && <p className="rounded-3xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">None yet</p>}
              {list.map((job) => (
                <JobCard key={job.id} job={job} onEdit={() => setForm({ job })} />
              ))}
            </section>
          )
        })}
      </div>
      {form && <JobForm job={form.job} today={today} onClose={() => setForm(null)} />}
    </>
  )
}

function JobCard({ job, onEdit }) {
  const link = webLink(job.link)
  return (
    <motion.article layoutId={`job-${job.id}`} className="card p-4" transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold break-words">{job.company}</h3>
          <p className="break-words text-muted">{job.role}</p>
        </div>
        <button className="icon-btn -mt-1 -mr-1" aria-label={`Edit ${job.company}`} onClick={onEdit}>
          <Pencil size={15} />
        </button>
      </div>
      {job.note && <p className="mt-1.5 text-sm break-words">{job.note}</p>}
      <p className="num mt-1.5 flex items-center gap-3 text-sm text-muted">
        {shortDate(job.date)}
        {link && (
          <a className="inline-flex items-center gap-1 underline underline-offset-4" href={link} target="_blank" rel="noreferrer">
            <ExternalLink size={13} /> Post
          </a>
        )}
      </p>
      <select className="field mt-3 min-h-9 py-1" aria-label={`Stage for ${job.company}`} value={job.stage} onChange={(e) => update((d) => void (d.jobs.find((j) => j.id === job.id).stage = e.target.value))}>
        {JOB_STAGES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </motion.article>
  )
}

function JobForm({ job, today, onClose }) {
  function save(event) {
    event.preventDefault()
    const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value.trim()]))
    if (!values.company) return
    update((d) => {
      const old = job && d.jobs.find((j) => j.id === job.id)
      if (old) Object.assign(old, values)
      else d.jobs.push({ id: newId(), ...values })
    })
    onClose()
  }
  return (
    <Modal title={job ? 'Edit application' : 'New application'} onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
        <label className="label">
          Company
          <input className="field" name="company" defaultValue={job?.company} required maxLength={60} autoFocus />
        </label>
        <label className="label">
          Role
          <input className="field" name="role" defaultValue={job?.role} maxLength={60} />
        </label>
        <label className="label">
          Stage
          <select className="field" name="stage" defaultValue={job?.stage ?? 'Applied'}>
            {JOB_STAGES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="label">
          Date
          <input className="field" name="date" type="date" defaultValue={job?.date ?? today} required />
        </label>
        <label className="label sm:col-span-2">
          Link to the job post
          <input className="field" name="link" inputMode="url" placeholder="https://" defaultValue={job?.link} maxLength={500} />
        </label>
        <label className="label sm:col-span-2">
          Notes and next step
          <textarea className="field" name="note" rows="3" defaultValue={job?.note} maxLength={600} />
        </label>
        <div className="sm:col-span-2">
          <FormActions
            onCancel={onClose}
            onDelete={
              job &&
              (() => {
                onClose()
                removeItem('Application deleted', (d) => d.jobs, job.id)
              })
            }
          />
        </div>
      </form>
    </Modal>
  )
}
