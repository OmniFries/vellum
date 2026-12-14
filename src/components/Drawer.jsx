import { useMemo, useState } from 'react'
import { Icon } from './Icons.jsx'
import ThemeStudio from './ThemeStudio.jsx'
import { metrics, formatDuration, formatReading, clock } from '../lib/text.js'

function Rhythm({ text }) {
  const m = useMemo(() => metrics(text), [text])
  const bars = m.sentenceLengths.slice(-90)
  const peak = Math.max(1, ...bars)
  return (
    <div>
      <h3>Rhythm</h3>
      <p className="note">Plain counts from your own prose. Nothing leaves this device.</p>
      <dl className="stat-list">
        <dt>Words</dt>
        <dd>{m.words.toLocaleString()}</dd>
        <dt>Reading time</dt>
        <dd>{formatReading(m.readingMinutes)}</dd>
        <dt>Unique vocabulary</dt>
        <dd>{m.words ? `${m.uniquePct.toFixed(0)}%` : 'none yet'}</dd>
        <dt>Average sentence</dt>
        <dd>{m.sentences ? `${m.avgSentence.toFixed(1)} words` : 'none yet'}</dd>
        <dt>Longest sentence</dt>
        <dd>{m.sentences ? `${m.longestSentence} words` : 'none yet'}</dd>
        <dt>Sentences</dt>
        <dd>{m.sentences}</dd>
        <dt>Paragraphs</dt>
        <dd>{m.paragraphs}</dd>
        <dt>Characters</dt>
        <dd>{m.characters.toLocaleString()}</dd>
      </dl>
      {bars.length > 1 && (
        <>
          <div className="rhythm" role="img" aria-label={`Sentence lengths for the last ${bars.length} sentences, from ${Math.min(...bars)} to ${peak} words`}>
            {bars.map((n, i) => (
              <span key={i} style={{ height: `${Math.max(6, (n / peak) * 100)}%` }} />
            ))}
          </div>
          <p className="caption">Each bar is a sentence, taller for longer. Short and long in turns reads as pace.</p>
        </>
      )}
    </div>
  )
}

function Journey({ doc, branchName, words, onToggle, onSnapshot, onRestore, onDeleteSnapshot }) {
  const [name, setName] = useState('')
  const j = doc.journey
  const sessions = [...j.sessions].reverse()
  const written = j.sessions.reduce((n, s) => n + Math.max(0, s.wordsEnd - s.wordsStart), 0)
  return (
    <div>
      <h3>Provenance</h3>
      <p className="note">A private log of how this piece was written: time at the page, sessions and revisions. No content is read or sent anywhere.</p>
      <div className="toggle-row">
        <span id="trk">Track my writing journey</span>
        <button className="switch" role="switch" aria-checked={j.enabled} aria-labelledby="trk" onClick={() => onToggle(!j.enabled)} />
      </div>

      {j.enabled && (
        <>
          <dl className="stat-list" style={{ marginTop: 'var(--s-4)' }}>
            <dt>Active writing time</dt>
            <dd>{formatDuration(j.activeMs)}</dd>
            <dt>Sessions</dt>
            <dd>{j.sessions.length}</dd>
            <dt>Revisions</dt>
            <dd>{j.revisions}</dd>
            <dt>Words added in sessions</dt>
            <dd>{written.toLocaleString()}</dd>
          </dl>
          {sessions.length > 0 && (
            <>
              <h3 style={{ fontSize: 20 }}>Session history</h3>
              <ul className="list-plain">
                {sessions.slice(0, 12).map((s) => (
                  <li key={s.id}>
                    <div className="grow">
                      <div className="title">{clock(s.start)}</div>
                      <div className="meta">
                        {formatDuration(s.activeMs)} writing, {s.wordsEnd - s.wordsStart >= 0 ? '+' : ''}
                        {s.wordsEnd - s.wordsStart} words
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      <h3 style={{ marginTop: 'var(--s-5)' }}>Snapshots</h3>
      <p className="note">Name a moment, and come back to it whenever you like. Restoring keeps a copy of where you were.</p>
      <form
        className="field"
        onSubmit={(e) => {
          e.preventDefault()
          onSnapshot(name.trim() || `Snapshot at ${clock(Date.now())}`)
          setName('')
        }}
      >
        <label htmlFor="snap">Name for “{branchName}” as it stands</label>
        <div className="btn-row" style={{ flexWrap: 'nowrap' }}>
          <input id="snap" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="First full pass" />
          <button className="btn primary" type="submit">
            <Icon name="snapshot" size={14} />
            Save
          </button>
        </div>
      </form>
      {doc.snapshots.length === 0 ? (
        <p className="empty">No snapshots yet.</p>
      ) : (
        <ul className="list-plain">
          {[...doc.snapshots].reverse().map((s) => (
            <li key={s.id}>
              <div className="grow">
                <div className="title">{s.name}</div>
                <div className="meta">
                  {s.branchName}, {s.words} words, {clock(s.ts)}
                </div>
              </div>
              <button className="btn" onClick={() => onRestore(s.id)} aria-label={`Restore ${s.name}`}>
                <Icon name="restore" size={14} />
                Restore
              </button>
              <button className="icon-btn" onClick={() => onDeleteSnapshot(s.id)} aria-label={`Delete ${s.name}`}>
                <Icon name="trash" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ExportPane({ branchName, onMarkdown, onHtml }) {
  return (
    <div>
      <h3>Export</h3>
      <p className="note">Takes “{branchName}” as it stands now, with margin notes turned into numbered footnotes.</p>
      <div className="btn-row">
        <button className="btn primary" onClick={onMarkdown}>
          <Icon name="download" size={14} />
          Markdown (.md)
        </button>
        <button className="btn" onClick={onHtml}>
          <Icon name="download" size={14} />
          Clean HTML (.html)
        </button>
      </div>
      <p className="caption" style={{ marginTop: 'var(--s-4)' }}>
        The HTML file carries its own small stylesheet and no scripts, so it opens anywhere.
      </p>
    </div>
  )
}

const TABS = [
  ['rhythm', 'Rhythm'],
  ['journey', 'Journey'],
  ['export', 'Export'],
  ['themes', 'Themes'],
]

export default function Drawer({ tab, onTab, onClose, text, doc, branch, words, journeyActions, exportActions, themeProps }) {
  return (
    <aside className="drawer" aria-label="Studio drawer">
      <div className="drawer-inner">
        <div className="drawer-head">
          <div className="tabs" role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" className="tab" aria-selected={tab === id} onClick={() => onTab(id)}>
                {label}
              </button>
            ))}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close drawer">
            <Icon name="close" />
          </button>
        </div>
        <div className="drawer-body" role="tabpanel">
          {tab === 'rhythm' && <Rhythm text={text} />}
          {tab === 'journey' && <Journey doc={doc} branchName={branch.name} words={words} {...journeyActions} />}
          {tab === 'export' && <ExportPane branchName={branch.name} {...exportActions} />}
          {tab === 'themes' && <ThemeStudio {...themeProps} />}
        </div>
      </div>
    </aside>
  )
}
