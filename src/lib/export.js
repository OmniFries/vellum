import { nodeText } from './diff.js'

function inline(node, notes) {
  if (node.type === 'hardBreak') return '  \n'
  if (node.type !== 'text') return (node.content || []).map((c) => inline(c, notes)).join('')
  let t = node.text
  const marks = node.marks || []
  const has = (n) => marks.find((m) => m.type === n)
  if (has('code')) t = '`' + t + '`'
  if (has('bold')) t = `**${t}**`
  if (has('italic')) t = `*${t}*`
  if (has('strike')) t = `~~${t}~~`
  const link = has('link')
  if (link) t = `[${t}](${link.attrs.href})`
  const note = has('marginNote')
  if (note) {
    notes.push(note.attrs.note)
    t = `${t}[^${notes.length}]`
  }
  return t
}

function block(node, notes, depth = 0) {
  switch (node.type) {
    case 'paragraph':
      return (node.content || []).map((c) => inline(c, notes)).join('')
    case 'heading':
      return '#'.repeat(node.attrs.level) + ' ' + (node.content || []).map((c) => inline(c, notes)).join('')
    case 'blockquote':
      return (node.content || [])
        .map((c) => block(c, notes, depth))
        .join('\n\n')
        .split('\n')
        .map((l) => (l ? `> ${l}` : '>'))
        .join('\n')
    case 'horizontalRule':
      return '---'
    case 'codeBlock':
      return '```\n' + nodeText(node) + '\n```'
    case 'bulletList':
    case 'orderedList':
      return (node.content || [])
        .map((li, i) => {
          const bullet = node.type === 'bulletList' ? '-' : `${i + 1}.`
          const pad = ' '.repeat(depth * 2)
          const inner = (li.content || []).map((c) => block(c, notes, depth + 1)).join('\n')
          return `${pad}${bullet} ${inner}`
        })
        .join('\n')
    case 'listItem':
      return (node.content || []).map((c) => block(c, notes, depth)).join('\n')
    default:
      return nodeText(node)
  }
}

export function toMarkdown(title, json) {
  const notes = []
  const body = (json.content || []).map((n) => block(n, notes)).join('\n\n')
  const footnotes = notes.map((n, i) => `[^${i + 1}]: ${n}`).join('\n')
  return `# ${title}\n\n${body}${footnotes ? `\n\n${footnotes}` : ''}\n`
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

export function toCleanHtml(title, editorHtml) {
  const doc = new DOMParser().parseFromString(`<body>${editorHtml}</body>`, 'text/html')
  const notes = []
  doc.querySelectorAll('span.margin-note').forEach((el) => {
    const n = el.getAttribute('data-note') || ''
    notes.push(n)
    const i = notes.length
    const sup = doc.createElement('sup')
    sup.innerHTML = `<a id="ref${i}" href="#note${i}">${i}</a>`
    el.replaceWith(...el.childNodes, sup)
  })
  doc.querySelectorAll('[class],[style]').forEach((el) => {
    el.removeAttribute('class')
    el.removeAttribute('style')
  })
  doc.querySelectorAll('hr').forEach((hr) => hr.setAttribute('class', 'break'))
  const footer = notes.length
    ? `<ol class="notes">${notes.map((n, i) => `<li id="note${i + 1}">${esc(n)} <a href="#ref${i + 1}">back</a></li>`).join('')}</ol>`
    : ''
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  body { margin: 0; padding: 4rem 1.25rem; background: #efe8d6; color: #2a251f; }
  main { max-width: 65ch; margin: 0 auto; font: 18px/1.65 Georgia, "Times New Roman", serif; }
  h1, h2, h3 { font-family: Georgia, serif; font-weight: 400; line-height: 1.2; }
  h1.title { font-size: 2.4rem; margin: 0 0 2rem; }
  blockquote { margin: 1.5rem 0; padding: 0 0 0 1.5rem; font-style: italic; }
  hr.break { border: 0; text-align: center; margin: 2.2rem 0; }
  hr.break::after { content: "\\2766"; color: #7b2634; }
  .notes { font-size: .85rem; margin-top: 3rem; padding-top: 1rem; border-top: 1px solid #c9bea6; }
  a { color: #7b2634; }
</style>
</head>
<body>
<main>
<h1 class="title">${esc(title)}</h1>
${doc.body.innerHTML}
${footer}
</main>
</body>
</html>
`
}

export function download(filename, mime, content) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const slug = (s) => (s || 'untitled').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled'
