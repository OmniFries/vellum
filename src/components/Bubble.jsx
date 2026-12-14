import { useEffect, useRef, useState } from 'react'
import { useEditorState } from '@tiptap/react'
import { Icon } from './Icons.jsx'

export default function Bubble({ editor, onQuote }) {
  const ref = useRef(null)
  const inputRef = useRef(null)
  const [pos, setPos] = useState(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [note, setNote] = useState('')
  const [hasFocus, setHasFocus] = useState(false)

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      empty: e.state.selection.empty,
      from: e.state.selection.from,
      to: e.state.selection.to,
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      heading: e.isActive('heading'),
      quote: e.isActive('blockquote'),
      noted: e.isActive('marginNote'),
      focused: e.isFocused,
    }),
  })

  const visible = !s.empty && (s.focused || hasFocus || noteOpen)

  useEffect(() => {
    if (!visible) return
    const place = () => {
      const { from, to } = editor.state.selection
      const a = editor.view.coordsAtPos(from)
      const b = editor.view.coordsAtPos(to)
      const width = ref.current?.offsetWidth || 320
      const mid = (Math.min(a.left, b.left) + Math.max(a.right, b.right)) / 2
      const left = Math.min(Math.max(mid - width / 2, 8), window.innerWidth - width - 8)
      const above = Math.min(a.top, b.top) - 46
      setPos({ left, top: above < 8 ? Math.max(a.bottom, b.bottom) + 10 : above })
    }
    place()
    const desk = document.querySelector('.desk')
    desk?.addEventListener('scroll', place, { passive: true })
    window.addEventListener('resize', place)
    return () => {
      desk?.removeEventListener('scroll', place)
      window.removeEventListener('resize', place)
    }
  }, [visible, s.from, s.to, noteOpen, editor])

  useEffect(() => {
    if (s.empty) setNoteOpen(false)
  }, [s.empty])

  if (!visible) return null

  const keep = (e) => e.preventDefault() // keep editor selection while clicking buttons
  const run = (fn) => () => fn(editor.chain().focus())

  const openNote = () => {
    const attrs = editor.getAttributes('marginNote')
    setNote(attrs.note || '')
    setNoteOpen(true)
    setTimeout(() => inputRef.current?.focus(), 0)
  }
  const applyNote = () => {
    const v = note.trim()
    if (v) editor.chain().focus().setMarginNote(v).run()
    else editor.chain().focus().unsetMarginNote().run()
    setNoteOpen(false)
  }
  const sceneBreak = () => {
    const { to } = editor.state.selection
    editor
      .chain()
      .focus()
      .setTextSelection(to)
      .insertContent([{ type: 'horizontalRule' }])
      .run()
  }
  const quoteCard = () => {
    const { from, to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, ' ').trim()
    if (text) onQuote(text)
  }

  const Btn = ({ icon, label, on, pressed }) => (
    <button
      className="bub-btn"
      onMouseDown={keep}
      onClick={on}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
    >
      <Icon name={icon} size={15} />
    </button>
  )

  return (
    <div
      ref={ref}
      className="bubble"
      role="toolbar"
      aria-label="Format selection"
      style={{ left: pos?.left ?? -999, top: pos?.top ?? -999 }}
      onFocus={() => setHasFocus(true)}
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget)) setHasFocus(false)
      }}
    >
      {noteOpen ? (
        <form
          className="bub-note"
          onSubmit={(e) => {
            e.preventDefault()
            applyNote()
          }}
        >
          <input
            ref={inputRef}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Write a note in the margin"
            aria-label="Margin note"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                setNoteOpen(false)
                editor.commands.focus()
              }
            }}
          />
          <button type="submit" className="bub-text">
            {note.trim() ? 'Pin note' : s.noted ? 'Remove' : 'Pin note'}
          </button>
        </form>
      ) : (
        <>
          <Btn icon="bold" label="Bold  Ctrl+B" pressed={s.bold} on={run((c) => c.toggleBold().run())} />
          <Btn icon="italic" label="Italic  Ctrl+I" pressed={s.italic} on={run((c) => c.toggleItalic().run())} />
          <Btn icon="heading" label="Heading" pressed={s.heading} on={run((c) => c.toggleHeading({ level: 2 }).run())} />
          <Btn icon="quote" label="Blockquote" pressed={s.quote} on={run((c) => c.toggleBlockquote().run())} />
          <Btn icon="scene" label="Scene break after this" on={sceneBreak} />
          <Btn icon="note" label="Margin note" pressed={s.noted} on={openNote} />
          <span className="bub-sep" aria-hidden="true" />
          <button className="bub-text" onMouseDown={keep} onClick={quoteCard}>
            <Icon name="card" size={15} />
            Create quote card
          </button>
        </>
      )}
    </div>
  )
}
