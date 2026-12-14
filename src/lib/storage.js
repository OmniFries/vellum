import { uid } from './ids.js'

const KEY = 'vellum:v1'

const para = (text, marks) => ({
  type: 'paragraph',
  content: [{ type: 'text', text, ...(marks ? { marks } : {}) }],
})

function welcomeDoc() {
  const now = Date.now()
  return {
    id: uid(),
    title: 'A first page',
    createdAt: now,
    updatedAt: now,
    activeBranch: 'main',
    branches: [
      {
        id: 'main',
        name: 'Main',
        createdAt: now,
        updatedAt: now,
        json: {
          type: 'doc',
          content: [
            para('Vellum keeps one manuscript and as many drafts as you care to branch from it. Whatever you write here is saved on this device and nowhere else.'),
            para('Select a sentence to bold it, set it as a heading, turn it into a margin note, or lift it onto a quote card. Type a hash and a space at the start of a line for a heading, a greater-than sign for a quotation, three hyphens for a scene break.'),
            { type: 'horizontalRule' },
            para('Try a draft: branch from Main in the index on the left, rewrite freely, then compare the two side by side and merge the paragraphs you want to keep.'),
          ],
        },
      },
    ],
    snapshots: [],
    journey: { enabled: false, activeMs: 0, revisions: 0, sessions: [] },
  }
}

export function newDoc(title = 'Untitled') {
  const now = Date.now()
  return {
    id: uid(),
    title,
    createdAt: now,
    updatedAt: now,
    activeBranch: 'main',
    branches: [{ id: 'main', name: 'Main', createdAt: now, updatedAt: now, json: { type: 'doc', content: [{ type: 'paragraph' }] } }],
    snapshots: [],
    journey: { enabled: false, activeMs: 0, revisions: 0, sessions: [] },
  }
}

export const DEFAULT_PREFS = {
  themeId: 'warm-paper',
  customThemes: [],
  typewriter: false,
  railCollapsed: false,
  sprint: { work: 25, rest: 5, goalWords: 0 },
  quote: { font: 'Instrument Serif', ratio: '1:1', paper: '#F1E8D3', ink: '#2A251F', align: 'left', scale: 1, italic: false, author: '', role: '', grain: true, frame: true },
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      if (s && Array.isArray(s.docs) && s.docs.length) {
        return { ...s, prefs: { ...DEFAULT_PREFS, ...s.prefs, sprint: { ...DEFAULT_PREFS.sprint, ...s.prefs?.sprint }, quote: { ...DEFAULT_PREFS.quote, ...s.prefs?.quote } } }
      }
    }
  } catch (e) {
    console.warn('Vellum could not read saved state', e)
  }
  const doc = welcomeDoc()
  return { version: 1, activeDocId: doc.id, docs: [doc], prefs: DEFAULT_PREFS }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch (e) {
    console.warn('Vellum could not save', e)
    return false
  }
}
