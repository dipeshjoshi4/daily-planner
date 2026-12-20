import { useState } from 'react'
import { motion } from 'motion/react'
import { CodeXml, ExternalLink, Pencil, Plus } from 'lucide-react'
import { removeItem, update, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { percent } from '../lib/stats'
import { PROJECT_STAGES } from '../lib/constants'
import { useT } from '../lib/i18n'
import { webLink } from '../lib/webLink'
import { Bar, FormActions, Modal, PageHead } from '../components/ui'
import { Steps } from '../components/Steps'

export default function Projects() {
  const t = useT()
  const projects = useData((d) => d.projects)
  const [form, setForm] = useState(null)
  const shipped = projects.filter((p) => p.stage === 'Shipped').length

  return (
    <>
      <PageHead title={t('Projects')} sub={projects.length ? `${shipped} shipped, ${projects.length - shipped} to go.` : 'From idea to shipped.'}>
        <button className="btn btn-main" onClick={() => setForm({})}>
          <Plus size={17} /> New project
        </button>
      </PageHead>
      <div className="grid items-start gap-5 md:grid-cols-3 md:gap-4">
        {PROJECT_STAGES.map((stage) => {
          const list = projects.filter((p) => p.stage === stage)
          return (
            <section key={stage} className="grid min-w-0 gap-3">
              <h2 className="title t-md flex items-baseline gap-2 px-2">
                {stage} <span className="num text-base text-muted">{list.length}</span>
              </h2>
              {list.length === 0 && <p className="rounded-3xl border border-dashed border-line px-4 py-6 text-center text-muted">{{ Idea: 'What would you like to exist?', Building: 'Pick one idea and start.', Shipped: 'Your first one goes here.' }[stage]}</p>}
              {list.map((project) => (
                <ProjectCard key={project.id} project={project} onEdit={() => setForm({ project })} />
              ))}
            </section>
          )
        })}
      </div>
      {form && <ProjectForm project={form.project} onClose={() => setForm(null)} />}
    </>
  )
}

function ProjectCard({ project, onEdit }) {
  const done = project.steps.filter((s) => s.done).length
  const live = webLink(project.live)
  const repo = webLink(project.repo)
  const find = (d) => d.projects.find((p) => p.id === project.id)
  return (
    <motion.article layoutId={`project-${project.id}`} className="card" transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
      <div className="flex items-start gap-2">
        <h3 className="title t-md min-w-0 flex-1 break-words">{project.name}</h3>
        <button className="icon-btn -mt-1" aria-label={`Edit ${project.name}`} onClick={onEdit}>
          <Pencil size={15} />
        </button>
      </div>
      {project.note && <p className="mt-1 break-words text-muted">{project.note}</p>}
      {(live || repo) && (
        <p className="mt-2 flex gap-4 text-sm">
          {live && (
            <a className="inline-flex min-h-8 items-center gap-1.5 underline underline-offset-4" href={live} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Live
            </a>
          )}
          {repo && (
            <a className="inline-flex min-h-8 items-center gap-1.5 underline underline-offset-4" href={repo} target="_blank" rel="noreferrer">
              <CodeXml size={14} /> Code
            </a>
          )}
        </p>
      )}
      {project.steps.length > 0 && (
        <div className="my-3">
          <Bar percent={percent(done, project.steps.length)} height={6} label={`${project.name} steps`} />
        </div>
      )}
      <Steps steps={project.steps} getSteps={(d) => find(d).steps} />
      <div className="mt-4 flex gap-1" role="group" aria-label="Stage">
        {PROJECT_STAGES.map((stage) => (
          <button key={stage} className="chip min-h-8 px-3 text-sm" aria-pressed={project.stage === stage} onClick={() => update((d) => void (find(d).stage = stage))}>
            {stage}
          </button>
        ))}
      </div>
    </motion.article>
  )
}

function ProjectForm({ project, onClose }) {
  function save(event) {
    event.preventDefault()
    const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value.trim()]))
    if (!values.name) return
    update((d) => {
      const old = project && d.projects.find((p) => p.id === project.id)
      if (old) Object.assign(old, values)
      else d.projects.push({ id: newId(), stage: 'Idea', steps: [], ...values })
    })
    onClose()
  }
  return (
    <Modal title={project ? 'Edit project' : 'New project'} onClose={onClose}>
      <form className="grid gap-3" onSubmit={save}>
        <label className="label">
          Name
          <input className="field" name="name" defaultValue={project?.name} required maxLength={60} autoFocus />
        </label>
        <label className="label">
          What is it?
          <textarea className="field" name="note" rows="2" defaultValue={project?.note} maxLength={300} />
        </label>
        <label className="label">
          Live link
          <input className="field" name="live" inputMode="url" placeholder="https://" defaultValue={project?.live} maxLength={300} />
        </label>
        <label className="label">
          Code link
          <input className="field" name="repo" inputMode="url" placeholder="https://github.com/…" defaultValue={project?.repo} maxLength={300} />
        </label>
        <FormActions
          onCancel={onClose}
          onDelete={
            project &&
            (() => {
              onClose()
              removeItem('Project deleted', (d) => d.projects, project.id)
            })
          }
        />
      </form>
    </Modal>
  )
}
