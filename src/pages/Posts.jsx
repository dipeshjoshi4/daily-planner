import { useState } from 'react'
import { Copy, Send } from 'lucide-react'
import { removeItem, showToast, update, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { useToday } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { lastDays, shortDate } from '../lib/dates'
import { percent, postLength, postStreak } from '../lib/stats'
import { POST_LIMIT } from '../lib/constants'
import { Card, CountUp, DeleteButton, Empty, PageHead, Ring } from '../components/ui'

export default function Posts() {
  const t = useT()
  const { today } = useToday()
  const data = useData((d) => d)
  const drafts = data.posts.filter((p) => p.status === 'draft')
  const posted = data.posts.filter((p) => p.status === 'posted').sort((a, b) => b.postedAt.localeCompare(a.postedAt))
  const days = lastDays(today, 14)

  return (
    <>
      <PageHead title={t('X Posts')} sub="Write drafts here, post them yourself on X." />
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="grid min-w-0 gap-4">
          <Writer />
          <Card title="Drafts" aside={`${drafts.length}`}>
            {drafts.length === 0 && <Empty>No drafts. Write the first one above.</Empty>}
            <div className="grid gap-3">
              {drafts.map((post) => (
                <Draft key={post.id} post={post} today={today} />
              ))}
            </div>
          </Card>
        </div>
        <div className="grid min-w-0 gap-4">
          <Card title="Posting streak">
            <p className="flex items-baseline gap-2">
              <span className="title text-5xl">
                <CountUp value={postStreak(data, today)} />
              </span>
              <span className="text-muted">days in a row</span>
            </p>
            <div className="mt-4 grid grid-cols-14 gap-1">
              {days.map((key) => {
                const count = posted.filter((p) => p.postedAt === key).length
                return <i key={key} className={`aspect-square rounded-[28%] ${count ? 'bg-pill' : 'bg-line'}`} title={`${shortDate(key)}: ${count} posted`} role="img" aria-label={`${shortDate(key)}: ${count} posted`} />
              })}
            </div>
          </Card>
          <Card title="Posted" aside={`${posted.length}`}>
            {posted.length === 0 && <Empty>Nothing posted yet.</Empty>}
            <ul className="grid gap-3">
              {posted.slice(0, 20).map((post) => (
                <li key={post.id} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words whitespace-pre-wrap">{post.text}</p>
                    <p className="text-sm text-muted">{shortDate(post.postedAt)}</p>
                  </div>
                  <DeleteButton small label="this post" onClick={() => removeItem('Post deleted', (d) => d.posts, post.id)} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}

function Counter({ text }) {
  const length = postLength(text)
  const left = POST_LIMIT - length
  return (
    <span className={`num flex items-center gap-2 text-sm ${left < 0 ? 'font-semibold text-danger' : 'text-muted'}`}>
      <Ring percent={percent(length, POST_LIMIT)} size={26} stroke={3} color={left < 0 ? 'var(--danger)' : 'var(--accent)'} />
      {left < 0 ? `${-left} too many` : `${length} / ${POST_LIMIT}`}
    </span>
  )
}

function Writer() {
  const [text, setText] = useState('')
  return (
    <Card title="New draft">
      <textarea className="field min-h-32 text-lg" placeholder="What did you learn today?" aria-label="New draft" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-3 flex items-center justify-between">
        <Counter text={text} />
        <button
          className="btn btn-main"
          disabled={!text.trim()}
          onClick={() => {
            update((d) => void d.posts.unshift({ id: newId(), text: text.trim(), status: 'draft' }))
            setText('')
          }}
        >
          Save draft
        </button>
      </div>
    </Card>
  )
}

function Draft({ post, today }) {
  const edit = (recipe) => update((d) => recipe(d.posts.find((p) => p.id === post.id)))
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(post.text)
      showToast('Copied')
    } catch {
      showToast('Could not copy. Select the text and copy it by hand.')
    }
  }
  return (
    <div className="rounded-2xl bg-soft p-3">
      <textarea className="min-h-20 w-full resize-y rounded-md bg-transparent p-1" aria-label="Draft" value={post.text} onChange={(e) => edit((p) => void (p.text = e.target.value))} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Counter text={post.text} />
        <span className="ml-auto flex flex-wrap gap-1">
          <button className="icon-btn" aria-label="Copy draft" title="Copy" onClick={copy}>
            <Copy size={16} />
          </button>
          <a className="icon-btn" aria-label="Open in X" title="Open in X" href={`https://x.com/intent/post?text=${encodeURIComponent(post.text)}`} target="_blank" rel="noreferrer">
            <Send size={16} />
          </a>
          <DeleteButton small label="this draft" onClick={() => removeItem('Draft deleted', (d) => d.posts, post.id)} />
          <button className="btn btn-main min-h-9" onClick={() => edit((p) => Object.assign(p, { status: 'posted', postedAt: today }))}>
            I posted it
          </button>
        </span>
      </div>
    </div>
  )
}
