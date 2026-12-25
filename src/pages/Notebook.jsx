import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import {
  Bold,
  Eraser,
  Heading1,
  Heading2,
  Highlighter,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  ListTodo,
  Mic,
  Minus,
  Paperclip,
  Pencil,
  Plus,
  Redo2,
  Square,
  Strikethrough,
  Type,
  Underline,
  Undo2,
} from 'lucide-react'
import { removeItem, showToast, update, useData } from '../lib/store'
import { newId } from '../lib/defaults'
import { same } from '../lib/merge'
import { extensions, readAsDataUrl, shrinkImage } from '../lib/editor'
import { useT } from '../lib/i18n'
import { DeleteButton, Empty, PageHead } from '../components/ui'
import { Drawing } from '../components/Drawing'

const MODES = [
  { id: 'type', label: 'Type', icon: Type },
  { id: 'pencil', label: 'Pencil', icon: Pencil },
  { id: 'marker', label: 'Marker', icon: Highlighter },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
]
const COLORS = ['ink', '#d8573a', '#2f86c9', '#3f9a4b', '#a05ad0', '#d99a1e']
const HIGHLIGHTS = ['#ffe58a', '#ffc2cf', '#c4edb8', '#bfe0ff']
const MAX_FILE_MB = 3

export default function Notebook() {
  const t = useT()
  const pages = useData((d) => d.notebook.pages)
  const [pickedId, setPickedId] = useState(null)
  const page = pages.find((p) => p.id === pickedId) ?? pages[0]

  function addPage() {
    const id = newId()
    update((d) => void d.notebook.pages.unshift({ id, title: '', content: null, strokes: [], updatedAt: Date.now() }))
    setPickedId(id)
  }

  return (
    <>
      <PageHead title={t('Notebook')}>
        <button className="btn btn-main" onClick={addPage}>
          <Plus size={17} /> New page
        </button>
      </PageHead>
      {page ? (
        <div className="grid items-start gap-4 lg:grid-cols-[14rem_1fr]">
          <nav className="card flex gap-1 overflow-x-auto p-2 lg:grid" aria-label="Notebook pages">
            {pages.map((p) => (
              <button
                key={p.id}
                aria-current={p.id === page.id}
                className={`max-w-44 flex-none rounded-2xl px-4 py-2 text-left transition-colors lg:max-w-none ${p.id === page.id ? 'bg-pill text-pill-ink' : 'hover:bg-soft'}`}
                onClick={() => setPickedId(p.id)}
              >
                <span className="block truncate">{p.title || 'No title'}</span>
              </button>
            ))}
          </nav>
          <NotePage key={page.id} page={page} />
        </div>
      ) : (
        <div className="card">
          <Empty
            action={
              <button className="btn btn-soft" onClick={addPage}>
                Make the first page
              </button>
            }
          >
            Type, draw, add photos or record a voice note.
          </Empty>
        </div>
      )}
    </>
  )
}

function NotePage({ page }) {
  const look = useData((d) => d.profile.mode + d.profile.mood)
  const [mode, setMode] = useState('type')
  const [color, setColor] = useState('ink')
  const [undone, setUndone] = useState([]) // strokes taken back, ready for redo

  const change = (recipe) =>
    update((d) => {
      const target = d.notebook.pages.find((p) => p.id === page.id)
      if (!target) return
      recipe(target)
      target.updatedAt = Date.now()
    })

  const typedHere = useRef(new WeakSet())
  const editor = useEditor({
    extensions,
    content: page.content,
    editorProps: { attributes: { class: 'note', 'aria-label': 'Note text' } },
    onUpdate: ({ editor: e }) => {
      const content = e.getJSON()
      typedHere.current.add(content)
      change((p) => void (p.content = content))
    },
  })

  // Show text written on another device. Text typed here is in the editor already.
  useEffect(() => {
    const { content } = page
    if (!editor || !content || typedHere.current.has(content) || same(editor.getJSON(), content)) return
    editor.commands.setContent(content, { emitUpdate: false })
  }, [editor, page])

  const setStrokes = (strokes) => change((p) => void (p.strokes = strokes))

  function undoStroke() {
    if (!page.strokes.length) return
    setUndone([...undone, page.strokes.at(-1)])
    setStrokes(page.strokes.slice(0, -1))
  }
  function redoStroke() {
    if (!undone.length) return
    setStrokes([...page.strokes, undone.at(-1)])
    setUndone(undone.slice(0, -1))
  }

  if (!editor) return null
  return (
    <section className="card min-w-0 p-3 sm:p-5">
      <div className="flex items-center gap-2 px-1">
        <input className="title t-lg min-w-0 flex-1 rounded-md bg-transparent py-1" placeholder="Page title" aria-label="Page title" maxLength={80} value={page.title} onChange={(e) => change((p) => void (p.title = e.target.value))} />
        <DeleteButton label="this page" onClick={() => removeItem('Page deleted', (d) => d.notebook.pages, page.id)} />
      </div>
      {/* Stays on screen while a long note scrolls */}
      <div className="sticky top-2 z-20 my-3 flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-panel p-1.5">
        {MODES.map((m) => (
          <button key={m.id} className={`flex min-h-9 items-center gap-1.5 rounded-xl px-3 transition-colors ${mode === m.id ? 'bg-pill text-pill-ink' : 'hover:bg-soft'}`} aria-pressed={mode === m.id} aria-label={m.label} onClick={() => setMode(m.id)}>
            <m.icon size={16} /> <span className="hidden sm:inline">{m.label}</span>
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-line" />
        {mode === 'type' ? (
          <TextTools editor={editor} />
        ) : (
          <>
            {mode !== 'eraser' && COLORS.map((c) => <Swatch key={c} color={c} on={color === c} label={`Draw in ${c}`} onClick={() => setColor(c)} />)}
            <Tool icon={Undo2} label="Undo drawing" disabled={!page.strokes.length} onClick={undoStroke} />
            <Tool icon={Redo2} label="Redo drawing" disabled={!undone.length} onClick={redoStroke} />
          </>
        )}
      </div>
      <div className="paper-lines relative px-2 sm:px-6">
        <EditorContent editor={editor} />
        <Drawing
          strokes={page.strokes}
          mode={mode}
          color={color}
          themeKey={look}
          onChange={(strokes) => {
            setUndone([])
            setStrokes(strokes)
          }}
        />
      </div>
    </section>
  )
}

const Tool = ({ icon: Icon, label, on, ...rest }) => (
  <button type="button" className="icon-btn rounded-xl" title={label} aria-label={label} aria-pressed={on} {...rest}>
    <Icon size={17} />
  </button>
)

const Swatch = ({ color, on, label, onClick }) => (
  <button type="button" className={`grid size-8 place-items-center rounded-full border-2 ${on ? 'border-ink' : 'border-transparent'}`} aria-label={label} aria-pressed={on} onClick={onClick}>
    <span className="size-5 rounded-full border border-line" style={{ background: color === 'ink' ? 'var(--ink)' : color }} />
  </button>
)

function TextTools({ editor }) {
  const [open, setOpen] = useState(null) // 'color' | 'highlight'
  const is = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h1: e.isActive('heading', { level: 1 }),
      h2: e.isActive('heading', { level: 2 }),
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      tasks: e.isActive('taskList'),
      highlight: e.isActive('highlight'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  })
  const run = (recipe) => () => recipe(editor.chain().focus()).run()

  // Goes after whatever is selected, so it never replaces it, and leaves a line to type on.
  const insertBlock = (type, attrs) => {
    if (editor.isDestroyed) return
    editor.chain().focus().insertContentAt(editor.state.selection.to, [{ type, attrs }, { type: 'paragraph' }]).run()
  }

  async function addImage(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    try {
      insertBlock('image', { src: await shrinkImage(file), alt: file.name })
    } catch {
      showToast('That picture could not be opened.')
    }
  }

  async function addFile(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    if (file.size > MAX_FILE_MB * 1024 * 1024) return showToast(`Files can be up to ${MAX_FILE_MB} MB.`)
    insertBlock('attachment', { src: await readAsDataUrl(file), name: file.name })
  }

  return (
    <>
      <Tool icon={Heading1} label="Big heading" on={is.h1} onClick={run((c) => c.toggleHeading({ level: 1 }))} />
      <Tool icon={Heading2} label="Small heading" on={is.h2} onClick={run((c) => c.toggleHeading({ level: 2 }))} />
      <Tool icon={Bold} label="Bold" on={is.bold} onClick={run((c) => c.toggleBold())} />
      <Tool icon={Italic} label="Italic" on={is.italic} onClick={run((c) => c.toggleItalic())} />
      <Tool icon={Underline} label="Underline" on={is.underline} onClick={run((c) => c.toggleUnderline())} />
      <Tool icon={Strikethrough} label="Strike through" on={is.strike} onClick={run((c) => c.toggleStrike())} />
      <Tool icon={List} label="Bullet list" on={is.bullet} onClick={run((c) => c.toggleBulletList())} />
      <Tool icon={ListOrdered} label="Numbered list" on={is.ordered} onClick={run((c) => c.toggleOrderedList())} />
      <Tool icon={ListTodo} label="Checklist" on={is.tasks} onClick={run((c) => c.toggleTaskList())} />
      <Tool icon={Minus} label="Divider" onClick={run((c) => c.setHorizontalRule())} />
      <button type="button" className="icon-btn rounded-xl" aria-label="Text colour" title="Text colour" aria-expanded={open === 'color'} onClick={() => setOpen(open === 'color' ? null : 'color')}>
        <span className="size-4 rounded-full bg-[conic-gradient(#d8573a,#d99a1e,#3f9a4b,#2f86c9,#a05ad0,#d8573a)]" />
      </button>
      <Tool icon={Highlighter} label="Highlight" on={is.highlight} aria-expanded={open === 'highlight'} onClick={() => setOpen(open === 'highlight' ? null : 'highlight')} />
      <label className="icon-btn rounded-xl focus-within:outline-2 focus-within:outline-accent" title="Add a picture">
        <ImagePlus size={17} />
        <input type="file" accept="image/*" className="sr-only" aria-label="Add a picture" onChange={addImage} />
      </label>
      <label className="icon-btn rounded-xl focus-within:outline-2 focus-within:outline-accent" title="Attach a file">
        <Paperclip size={17} />
        <input type="file" className="sr-only" aria-label="Attach a file" onChange={addFile} />
      </label>
      <VoiceButton onDone={(src) => insertBlock('voice', { src })} />
      <Tool icon={Undo2} label="Undo" disabled={!is.canUndo} onClick={run((c) => c.undo())} />
      <Tool icon={Redo2} label="Redo" disabled={!is.canRedo} onClick={run((c) => c.redo())} />
      {open === 'color' && (
        <span className="flex basis-full flex-wrap gap-1 border-t border-line pt-1.5">
          {COLORS.map((c) => (
            <Swatch
              key={c}
              color={c}
              label={c === 'ink' ? 'Normal text colour' : `Text colour ${c}`}
              onClick={() => {
                run((chain) => (c === 'ink' ? chain.unsetColor() : chain.setColor(c)))()
                setOpen(null)
              }}
            />
          ))}
        </span>
      )}
      {open === 'highlight' && (
        <span className="flex basis-full flex-wrap items-center gap-1 border-t border-line pt-1.5">
          {HIGHLIGHTS.map((c) => (
            <Swatch
              key={c}
              color={c}
              label={`Highlight ${c}`}
              onClick={() => {
                run((chain) => chain.setHighlight({ color: c }))()
                setOpen(null)
              }}
            />
          ))}
          <button
            type="button"
            className="chip min-h-8 text-sm"
            onClick={() => {
              run((chain) => chain.unsetHighlight())()
              setOpen(null)
            }}
          >
            No highlight
          </button>
        </span>
      )}
    </>
  )
}

function VoiceButton({ onDone }) {
  const recorder = useRef(null)
  const [recording, setRecording] = useState(false)

  const stop = () => recorder.current?.state === 'recording' && recorder.current.stop()
  useEffect(() => stop, []) // leaving the page stops the microphone

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const pieces = []
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 })
      recorder.current = r
      r.ondataavailable = (event) => pieces.push(event.data)
      r.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        setRecording(false)
        onDone(await readAsDataUrl(new Blob(pieces, { type: r.mimeType })))
      }
      r.start()
      setRecording(true)
    } catch {
      showToast('The microphone is not available. Check the browser permission.')
    }
  }

  return recording ? (
    <button type="button" className="btn btn-main min-h-9 px-3" onClick={stop}>
      <Square size={13} fill="currentColor" /> Stop
    </button>
  ) : (
    <Tool icon={Mic} label="Record a voice note" onClick={start} />
  )
}
