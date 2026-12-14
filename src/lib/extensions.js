import { Mark, Extension, mergeAttributes } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export const MarginNote = Mark.create({
  name: 'marginNote',
  inclusive: false,
  addAttributes() {
    return {
      note: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-note') || '',
        renderHTML: (attrs) => ({ 'data-note': attrs.note }),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span.margin-note' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ class: 'margin-note' }, HTMLAttributes), 0]
  },
  addCommands() {
    return {
      setMarginNote:
        (note) =>
        ({ commands }) =>
          commands.setMark(this.name, { note }),
      unsetMarginNote:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name, { extendEmptyMarkRange: true }),
    }
  },
})

// Marks the top-level block holding the caret, so Focus mode can dim the rest.
export const ActiveBlock = Extension.create({
  name: 'activeBlock',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('activeBlock'),
        props: {
          decorations(state) {
            const { $from } = state.selection
            if ($from.depth < 1) return null
            const start = $from.before(1)
            const node = state.doc.nodeAt(start)
            if (!node) return null
            return DecorationSet.create(state.doc, [Decoration.node(start, start + node.nodeSize, { class: 'is-active-block' })])
          },
        },
      }),
    ]
  },
})

// Strip inline styling and wrapper cruft from pasted HTML so only structure survives.
export function cleanPastedHTML(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('meta, style, script, link, title, o\\:p').forEach((n) => n.remove())
  doc.querySelectorAll('b[id^="docs-internal-guid"]').forEach((n) => n.replaceWith(...n.childNodes))
  // children first, so a rewritten parent copies already-cleaned markup
  ;[...doc.querySelectorAll('*')].reverse().forEach((el) => {
    const style = el.getAttribute('style') || ''
    const bold = /font-weight:\s*(bold|[6-9]00)/i.test(style)
    const italic = /font-style:\s*italic/i.test(style)
    ;['style', 'class', 'id', 'dir', 'role', 'aria-level'].forEach((a) => el.removeAttribute(a))
    if (el.tagName === 'SPAN' && (bold || italic)) {
      let inner = el.innerHTML
      if (bold) inner = `<strong>${inner}</strong>`
      if (italic) inner = `<em>${inner}</em>`
      el.outerHTML = inner
    }
  })
  return doc.body.innerHTML
}
