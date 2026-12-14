import { useEffect, useRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Typography from '@tiptap/extension-typography'
import { MarginNote, ActiveBlock, cleanPastedHTML } from '../lib/extensions.js'
import Bubble from './Bubble.jsx'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Editor({ docId, branchId, content, typewriter, deskRef, onCommit, onChangeText, onActivity, onQuote, onReady }) {
  const timer = useRef(null)
  const pending = useRef(false)
  const latest = useRef({ onCommit, onChangeText, onActivity, typewriter })
  latest.current = { onCommit, onChangeText, onActivity, typewriter }
  const raf = useRef(0)
  const target = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true } }),
      Typography,
      Placeholder.configure({ placeholder: 'Begin where you are.' }),
      MarginNote,
      ActiveBlock,
    ],
    content,
    autofocus: 'end',
    editorProps: {
      attributes: { class: 'prose', 'aria-label': 'Manuscript', spellcheck: 'true' },
      transformPastedHTML: cleanPastedHTML,
    },
    onUpdate: ({ editor: ed, transaction }) => {
      pending.current = true
      latest.current.onChangeText(ed.getText({ blockSeparator: '\n' }))
      if (transaction.docChanged) latest.current.onActivity?.(docId)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        pending.current = false
        latest.current.onCommit(docId, branchId, ed.getJSON())
      }, 650)
      if (transaction.docChanged) centerCaret(ed)
    },
    onSelectionUpdate: ({ editor: ed }) => centerCaret(ed),
    onCreate: ({ editor: ed }) => {
      latest.current.onChangeText(ed.getText({ blockSeparator: '\n' }))
    },
  })

  // Typewriter scroll: keep the caret line at the vertical centre of the desk.
  function centerCaret(ed) {
    const desk = deskRef.current
    if (!latest.current.typewriter || !desk || !ed.isFocused) return
    const { from } = ed.state.selection
    let c
    try {
      c = ed.view.coordsAtPos(from)
    } catch {
      return
    }
    const box = desk.getBoundingClientRect()
    const mid = (c.top + c.bottom) / 2
    target.current = desk.scrollTop + (mid - (box.top + box.height / 2))
    if (reduceMotion()) {
      desk.scrollTop = target.current
      return
    }
    if (raf.current) return
    const step = () => {
      const d = target.current - desk.scrollTop
      if (Math.abs(d) < 0.6) {
        desk.scrollTop = target.current
        raf.current = 0
        return
      }
      desk.scrollTop += d * 0.16
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }

  useEffect(() => {
    if (editor) onReady?.(editor)
    return () => onReady?.(null)
  }, [editor])

  useEffect(() => {
    if (editor && typewriter) centerCaret(editor)
  }, [typewriter, editor])

  // Flush any pending edit when the branch changes or the page closes.
  useEffect(() => {
    if (!editor) return
    const flush = () => {
      if (pending.current) {
        pending.current = false
        clearTimeout(timer.current)
        latest.current.onCommit(docId, branchId, editor.getJSON())
      }
    }
    const onHide = () => document.visibilityState === 'hidden' && flush()
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onHide)
      flush()
      cancelAnimationFrame(raf.current)
      raf.current = 0
    }
  }, [editor, docId, branchId])

  return (
    <>
      <EditorContent editor={editor} />
      {editor && <Bubble editor={editor} onQuote={onQuote} />}
    </>
  )
}
