// What the notebook editor (Tiptap) can do.

import { Node } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'

/** A voice note. The sound is stored inside the note as a data link. */
const VoiceNote = Node.create({
  name: 'voice',
  group: 'block',
  atom: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [{ tag: 'audio[data-voice]' }],
  renderHTML: ({ HTMLAttributes }) => ['audio', { ...HTMLAttributes, src: safeData(HTMLAttributes.src), 'data-voice': '', controls: 'true', class: 'my-2 w-full max-w-sm' }],
})

/** Any small file, shown as a link that downloads it. */
const Attachment = Node.create({
  name: 'attachment',
  group: 'block',
  atom: true,
  addAttributes: () => ({ src: { default: null }, name: { default: 'file' } }),
  parseHTML: () => [{ tag: 'a[data-attachment]' }],
  renderHTML: ({ HTMLAttributes: { src, name } }) => ['a', { href: safeData(src), download: name, 'data-attachment': '', class: 'my-1 inline-block rounded-xl bg-soft px-3 !no-underline' }, `📎 ${name}`],
})

/** Files in a note must be data stored in the note, never a script link. */
const safeData = (src) => (typeof src === 'string' && src.startsWith('data:') ? src : undefined)

export const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2] }, link: { openOnClick: false } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
  Image.configure({ allowBase64: true }),
  VoiceNote,
  Attachment,
]

export const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

/** Makes a photo smaller before saving, so the browser does not run out of space. */
export async function shrinkImage(file, maxSide = 1400) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/webp', 0.85)
}
