import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor from './components/Editor.jsx'
import Rail from './components/Rail.jsx'
import Drawer from './components/Drawer.jsx'
import Compare from './components/Compare.jsx'
import QuoteStudio from './components/QuoteStudio.jsx'
import SprintTimer from './components/SprintTimer.jsx'
import { Icon } from './components/Icons.jsx'
import { loadState, saveState, newDoc } from './lib/storage.js'
import { applyTheme, findTheme } from './lib/themes.js'
import { countWords } from './lib/text.js'
import { toMarkdown, toCleanHtml, download, slug } from './lib/export.js'
import { uid } from './lib/ids.js'

const IDLE_GAP = 30_000 // longest pause that still counts as writing time
const SESSION_GAP = 5 * 60_000 // a longer pause starts a new session

const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export default function App() {
  const [data, setData] = useState(() => {
    const s = loadState()
    if (window.innerWidth < 860) s.prefs.railCollapsed = true
    return s
  })
  const [rev, setRev] = useState(0) // bump to remount the editor after a restore or merge
  const [text, setText] = useState('')
  const [focus, setFocus] = useState(false)
  const [drawer, setDrawer] = useState(null) // null | 'rhythm' | 'journey' | 'export' | 'themes'
  const [compareId, setCompareId] = useState(null)
  const [quote, setQuote] = useState(null)
  const [saveState_, setSaveState] = useState('saved')
  const [previewTheme, setPreviewTheme] = useState(null)

  const deskRef = useRef(null)
  const editorRef = useRef(null)
  const titleRef = useRef(null)
  const wordsRef = useRef(0)
  const journeyRef = useRef({}) // docId -> live journey being written to
  const lastTouch = useRef({})
  const textTimer = useRef(0)
  const dataRef = useRef(data)
  dataRef.current = data

  const prefs = data.prefs
  const doc = data.docs.find((d) => d.id === data.activeDocId) || data.docs[0]
  const branch = doc.branches.find((b) => b.id === doc.activeBranch) || doc.branches[0]

  const theme = previewTheme || findTheme(prefs)
  useEffect(() => applyTheme(theme), [theme])

  // Persist on every committed change.
  useEffect(() => {
    const ok = saveState(data)
    setSaveState(ok ? 'saved' : 'failed')
  }, [data])

  const patchPrefs = useCallback((patch) => setData((d) => ({ ...d, prefs: { ...d.prefs, ...patch } })), [])
  const patchDoc = useCallback(
    (docId, fn) => setData((d) => ({ ...d, docs: d.docs.map((x) => (x.id === docId ? fn(x) : x)) })),
    [],
  )

  /* ——— Editor commit, with provenance ——— */
  const commit = useCallback(
    (docId, branchId, json) => {
      const cur = dataRef.current.docs.find((d) => d.id === docId)
      const br = cur?.branches.find((b) => b.id === branchId)
      if (!br || sameJson(br.json, json)) return
      const jr = journeyRef.current[docId]
      if (jr && cur.journey.enabled) jr.revisions += 1
      const journey = jr && cur.journey.enabled ? { ...jr, sessions: jr.sessions.map((s) => ({ ...s })) } : null
      const now = Date.now()
      patchDoc(docId, (d) => ({
        ...d,
        updatedAt: now,
        journey: journey || d.journey,
        branches: d.branches.map((b) => (b.id === branchId ? { ...b, json, updatedAt: now } : b)),
      }))
    },
    [patchDoc],
  )

  const commitNow = useCallback(() => {
    const ed = editorRef.current
    if (ed && !ed.isDestroyed) commit(doc.id, branch.id, ed.getJSON())
  }, [commit, doc.id, branch.id])

  const handleActivity = useCallback((docId) => {
    const cur = dataRef.current.docs.find((d) => d.id === docId)
    if (!cur?.journey.enabled) return
    const now = Date.now()
    const jr = (journeyRef.current[docId] ||= structuredClone(cur.journey))
    const prev = lastTouch.current[docId] || 0
    const gap = now - prev
    let s = jr.sessions[jr.sessions.length - 1]
    if (!s || gap > SESSION_GAP) {
      s = { id: uid(), start: now, activeMs: 0, wordsStart: wordsRef.current, wordsEnd: wordsRef.current }
      jr.sessions.push(s)
    } else if (gap <= IDLE_GAP) {
      s.activeMs += gap
      jr.activeMs += gap
    }
    s.wordsEnd = wordsRef.current
    lastTouch.current[docId] = now
  }, [])

  const handleText = useCallback((t) => {
    wordsRef.current = countWords(t)
    setSaveState('saving')
    clearTimeout(textTimer.current)
    textTimer.current = setTimeout(() => setText(t), 220)
  }, [])

  /* ——— Documents and branches ——— */
  const [words, setWords] = useState(0)
  useEffect(() => {
    setWords(countWords(text))
  }, [text])

  const selectDoc = (id) => {
    if (id === doc.id) return
    commitNow()
    setCompareId(null)
    setData((d) => ({ ...d, activeDocId: id }))
  }
  const addDoc = () => {
    commitNow()
    const nd = newDoc('Untitled')
    setCompareId(null)
    setData((d) => ({ ...d, docs: [nd, ...d.docs], activeDocId: nd.id }))
    setTimeout(() => titleRef.current?.focus(), 60)
  }
  const deleteDoc = (id) =>
    setData((d) => {
      const docs = d.docs.filter((x) => x.id !== id)
      return { ...d, docs, activeDocId: d.activeDocId === id ? docs[0].id : d.activeDocId }
    })
  const renameDoc = (id, title) => patchDoc(id, (x) => ({ ...x, title }))

  const selectBranch = (id) => {
    if (id === branch.id) return
    commitNow()
    patchDoc(doc.id, (d) => ({ ...d, activeBranch: id }))
  }
  const newDraft = (name) => {
    const ed = editorRef.current
    const json = ed && !ed.isDestroyed ? ed.getJSON() : branch.json
    const now = Date.now()
    const id = uid()
    patchDoc(doc.id, (d) => ({
      ...d,
      activeBranch: id,
      branches: [...d.branches.map((b) => (b.id === branch.id ? { ...b, json } : b)), { id, name, json, createdAt: now, updatedAt: now, basedOn: branch.id }],
    }))
  }
  const renameBranch = (id, name) => patchDoc(doc.id, (d) => ({ ...d, branches: d.branches.map((b) => (b.id === id ? { ...b, name } : b)) }))
  const deleteBranch = (id) =>
    patchDoc(doc.id, (d) => ({
      ...d,
      activeBranch: d.activeBranch === id ? 'main' : d.activeBranch,
      branches: d.branches.filter((b) => b.id !== id),
    }))

  /* ——— Compare and merge ——— */
  const openCompare = (draftId) => {
    commitNow()
    setDrawer(null)
    setFocus(false)
    setCompareId(draftId)
  }
  const merge = (draft, mergedJson) => {
    const main = doc.branches.find((b) => b.id === 'main')
    const now = Date.now()
    patchDoc(doc.id, (d) => ({
      ...d,
      updatedAt: now,
      activeBranch: 'main',
      snapshots: [...d.snapshots, { id: uid(), name: `Main before merging “${draft.name}”`, ts: now, branchId: 'main', branchName: 'Main', json: main.json, words: countWords(JSON.stringify(main.json).replace(/"text":"/g, ' ')) }],
      branches: d.branches.map((b) => (b.id === 'main' ? { ...b, json: mergedJson, updatedAt: now } : b)),
    }))
    setCompareId(null)
    setRev((r) => r + 1)
  }

  /* ——— Provenance ——— */
  const toggleJourney = (on) => {
    if (on) journeyRef.current[doc.id] = { ...structuredClone(doc.journey), enabled: true }
    else delete journeyRef.current[doc.id]
    patchDoc(doc.id, (d) => ({ ...d, journey: { ...d.journey, enabled: on } }))
  }
  const snapshot = (name) => {
    const ed = editorRef.current
    const json = ed && !ed.isDestroyed ? ed.getJSON() : branch.json
    patchDoc(doc.id, (d) => ({
      ...d,
      snapshots: [...d.snapshots, { id: uid(), name, ts: Date.now(), branchId: branch.id, branchName: branch.name, json, words: wordsRef.current }],
    }))
  }
  const restore = (id) => {
    const snap = doc.snapshots.find((s) => s.id === id)
    if (!snap) return
    const ed = editorRef.current
    const live = ed && !ed.isDestroyed ? ed.getJSON() : branch.json
    const target = doc.branches.some((b) => b.id === snap.branchId) ? snap.branchId : branch.id
    const targetName = doc.branches.find((b) => b.id === target)?.name || branch.name
    const now = Date.now()
    patchDoc(doc.id, (d) => ({
      ...d,
      activeBranch: target,
      updatedAt: now,
      snapshots: [...d.snapshots, { id: uid(), name: `Before restoring “${snap.name}”`, ts: now, branchId: branch.id, branchName: branch.name, json: live, words: wordsRef.current }],
      branches: d.branches.map((b) => (b.id === target ? { ...b, json: snap.json, updatedAt: now } : b)),
    }))
    void targetName
    setRev((r) => r + 1)
  }
  const deleteSnapshot = (id) => patchDoc(doc.id, (d) => ({ ...d, snapshots: d.snapshots.filter((s) => s.id !== id) }))

  /* ——— Export ——— */
  const exportMd = () => {
    const ed = editorRef.current
    if (!ed) return
    download(`${slug(doc.title)}.md`, 'text/markdown;charset=utf-8', toMarkdown(doc.title || 'Untitled', ed.getJSON()))
  }
  const exportHtml = () => {
    const ed = editorRef.current
    if (!ed) return
    download(`${slug(doc.title)}.html`, 'text/html;charset=utf-8', toCleanHtml(doc.title || 'Untitled', ed.getHTML()))
  }

  /* ——— Themes ——— */
  const saveCustom = (t) =>
    setData((d) => {
      const list = d.prefs.customThemes.some((x) => x.id === t.id) ? d.prefs.customThemes.map((x) => (x.id === t.id ? t : x)) : [...d.prefs.customThemes, t]
      return { ...d, prefs: { ...d.prefs, customThemes: list, themeId: t.id } }
    })
  const deleteCustom = (id) =>
    setData((d) => ({
      ...d,
      prefs: { ...d.prefs, customThemes: d.prefs.customThemes.filter((x) => x.id !== id), themeId: d.prefs.themeId === id ? 'warm-paper' : d.prefs.themeId },
    }))

  /* ——— Keys ——— */
  useEffect(() => {
    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setFocus((f) => !f)
      } else if (mod && e.key === '\\') {
        e.preventDefault()
        patchPrefs({ railCollapsed: !dataRef.current.prefs.railCollapsed })
      } else if (e.key === 'Escape' && focus && !quote) {
        setFocus(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focus, quote, patchPrefs])

  const toggleDrawer = (id) => setDrawer((cur) => (cur === id ? null : id))
  const drafts = doc.branches.filter((b) => b.id !== 'main')
  const comparing = compareId && drafts.length > 0
  const mainBranch = doc.branches.find((b) => b.id === 'main')

  const cls = [
    'app',
    prefs.railCollapsed ? 'rail-collapsed' : '',
    drawer && !comparing ? 'drawer-open' : '',
    focus ? 'is-focus' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const saveLabel = saveState_ === 'saving' ? 'Saving' : saveState_ === 'failed' ? 'Not saved: storage is full' : 'Saved'

  return (
    <div className={cls}>
      <Rail
        collapsed={prefs.railCollapsed}
        onToggle={() => patchPrefs({ railCollapsed: !prefs.railCollapsed })}
        docs={data.docs}
        activeDocId={doc.id}
        onSelectDoc={selectDoc}
        onNewDoc={addDoc}
        onRenameDoc={renameDoc}
        onDeleteDoc={deleteDoc}
        doc={doc}
        onSelectBranch={(id) => {
          setCompareId(null)
          selectBranch(id)
        }}
        onNewDraft={(n) => {
          setCompareId(null)
          newDraft(n)
        }}
        onRenameBranch={renameBranch}
        onDeleteBranch={(id) => {
          if (compareId === id) setCompareId(null)
          deleteBranch(id)
        }}
        onCompare={openCompare}
      />

      {comparing ? (
        <Compare main={mainBranch} drafts={drafts} draftId={compareId} onDraft={setCompareId} onClose={() => setCompareId(null)} onMerge={merge} />
      ) : (
        <main className={`desk${prefs.typewriter ? ' is-typewriter' : ''}`} ref={deskRef}>
          <article className="sheet">
            <input
              ref={titleRef}
              className="sheet-title"
              value={doc.title}
              placeholder="Untitled"
              aria-label="Title"
              onChange={(e) => renameDoc(doc.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  editorRef.current?.commands.focus('start')
                }
              }}
            />
            <div className="sheet-sub">
              <span>
                {branch.id === 'main' ? <strong>Main</strong> : <>Draft <strong>{branch.name}</strong></>}
              </span>
              {branch.id !== 'main' && (
                <button className="btn quiet" style={{ height: 24, padding: 0 }} onClick={() => openCompare(branch.id)}>
                  Compare with Main
                </button>
              )}
            </div>
            <Editor
              key={`${doc.id}:${branch.id}:${rev}`}
              docId={doc.id}
              branchId={branch.id}
              content={branch.json}
              typewriter={prefs.typewriter}
              deskRef={deskRef}
              onCommit={commit}
              onChangeText={handleText}
              onActivity={handleActivity}
              onQuote={(t) => setQuote(t)}
              onReady={(ed) => (editorRef.current = ed)}
            />
          </article>
        </main>
      )}

      <footer className="bar">
        <div className="bar-group left">
          <span className={`save-state ${saveState_}`} role="status">
            <i aria-hidden="true" />
            <span className="hide-sm">{saveLabel}</span>
          </span>
          {!comparing && <span className="count hide-sm">{words.toLocaleString()} {words === 1 ? 'word' : 'words'}</span>}
          {!comparing && branch.id !== 'main' && <span className="branch-tag hide-sm">on draft “{branch.name}”</span>}
        </div>

        <div className="bar-timer">
          <SprintTimer cfg={prefs.sprint} onCfg={(sprint) => patchPrefs({ sprint })} words={words} />
          <button className="leave-focus text-btn ghost-border" onClick={() => setFocus(false)} tabIndex={focus ? 0 : -1} title="Leave focus  Esc">
            Leave focus
          </button>
        </div>

        <div className="bar-group right">
          {!comparing && (
            <>
              <button className="text-btn" aria-pressed={prefs.typewriter} onClick={() => patchPrefs({ typewriter: !prefs.typewriter })} title="Keep the line you are writing at the centre">
                <Icon name="typewriter" />
                <span className="lbl hide-sm">Typewriter</span>
              </button>
              <button className="text-btn" aria-pressed={focus} onClick={() => setFocus((f) => !f)} title="Focus mode  Ctrl+Shift+F">
                <Icon name="focus" />
                <span className="lbl hide-sm">Focus</span>
              </button>
              <span className="bar-sep" aria-hidden="true" />
            </>
          )}
          {drafts.length > 0 && (
            <button className="icon-btn" onClick={() => openCompare(comparing ? compareId : branch.id !== 'main' ? branch.id : drafts[0].id)} aria-label="Compare a draft with Main" aria-pressed={!!comparing} title="Compare drafts">
              <Icon name="compare" />
            </button>
          )}
          {[
            ['rhythm', 'rhythm', 'Rhythm and insights'],
            ['journey', 'journey', 'Provenance and snapshots'],
            ['export', 'download', 'Export'],
            ['themes', 'palette', 'Themes'],
          ].map(([id, icon, label]) => (
            <button key={id} className="icon-btn hide-sm" aria-expanded={drawer === id} onClick={() => (comparing ? (setCompareId(null), setDrawer(id)) : toggleDrawer(id))} aria-label={label} title={label}>
              <Icon name={icon} />
            </button>
          ))}
          <button className="icon-btn only-sm" aria-expanded={!!drawer} onClick={() => (comparing ? (setCompareId(null), setDrawer('rhythm')) : toggleDrawer('rhythm'))} aria-label="Open studio drawer" title="Rhythm, journey, export and themes">
            <Icon name="rhythm" />
          </button>
        </div>
      </footer>

      {drawer && !comparing && (
        <Drawer
          tab={drawer}
          onTab={setDrawer}
          onClose={() => setDrawer(null)}
          text={text}
          doc={doc}
          branch={branch}
          words={words}
          journeyActions={{ onToggle: toggleJourney, onSnapshot: snapshot, onRestore: restore, onDeleteSnapshot: deleteSnapshot }}
          exportActions={{ onMarkdown: exportMd, onHtml: exportHtml }}
          themeProps={{
            prefs,
            current: findTheme(prefs),
            onSelect: (id) => patchPrefs({ themeId: id }),
            onSaveCustom: saveCustom,
            onDeleteCustom: deleteCustom,
            onPreview: setPreviewTheme,
          }}
        />
      )}

      {quote && (
        <QuoteStudio
          text={quote}
          prefs={prefs.quote}
          onPrefs={(q) => patchPrefs({ quote: q })}
          defaultAuthor={doc.title === 'Untitled' ? '' : ''}
          onClose={() => setQuote(null)}
        />
      )}
    </div>
  )
}
