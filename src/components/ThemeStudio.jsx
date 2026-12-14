import { useEffect, useRef, useState } from 'react'
import { BUILT_IN_THEMES, contrast } from '../lib/themes.js'
import { uid } from '../lib/ids.js'
import { Icon } from './Icons.jsx'

function Swatch({ t }) {
  return (
    <span className="swatch" aria-hidden="true">
      <span className="desk-s" style={{ background: t.desk }} />
      <span className="paper-s" style={{ background: t.paper }}>
        <i style={{ background: t.ink }} />
        <i style={{ background: t.accent, marginTop: 3, width: 10 }} />
      </span>
    </span>
  )
}

export default function ThemeStudio({ prefs, current, onSelect, onSaveCustom, onDeleteCustom, onPreview }) {
  const [draft, setDraft] = useState({ ...current })
  const [name, setName] = useState(current.id.startsWith('custom-') ? current.name : '')
  const [editingId, setEditingId] = useState(current.id.startsWith('custom-') ? current.id : null)
  const touched = useRef(false)
  const previewRef = useRef(onPreview)
  previewRef.current = onPreview

  useEffect(() => () => previewRef.current(null), [])

  const set = (k, v) => {
    touched.current = true
    const next = { ...draft, [k]: v }
    setDraft(next)
    onPreview(next)
  }
  const load = (t) => {
    touched.current = false
    setDraft({ ...t })
    setName(t.id.startsWith('custom-') ? t.name : '')
    setEditingId(t.id.startsWith('custom-') ? t.id : null)
    onPreview(null)
    onSelect(t.id)
  }

  const inkRatio = contrast(draft.ink, draft.paper)
  const accentRatio = contrast(draft.accent, draft.paper)
  const weak = inkRatio < 4.5 || accentRatio < 3

  const save = (asNew) => {
    const id = !asNew && editingId ? editingId : `custom-${uid()}`
    const theme = { id, name: name.trim() || 'My theme', desk: draft.desk, paper: draft.paper, ink: draft.ink, accent: draft.accent, grain: draft.grain }
    onSaveCustom(theme)
    setEditingId(id)
    touched.current = false
  }

  const Row = ({ t, custom }) => (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      <button className="theme-opt" aria-pressed={current.id === t.id && !touched.current} onClick={() => load(t)}>
        <Swatch t={t} />
        <span className="nm">{t.name}</span>
      </button>
      {custom && (
        <button className="icon-btn" aria-label={`Delete ${t.name}`} onClick={() => onDeleteCustom(t.id)}>
          <Icon name="trash" size={14} />
        </button>
      )}
    </div>
  )

  return (
    <div>
      <h3>Workspace themes</h3>
      <p className="note">A theme sets the desk, the paper and the ink for the whole workspace.</p>
      <div className="theme-grid">
        {BUILT_IN_THEMES.map((t) => (
          <Row key={t.id} t={t} />
        ))}
        {prefs.customThemes.map((t) => (
          <Row key={t.id} t={t} custom />
        ))}
      </div>

      <h3>Theme studio</h3>
      <p className="note">Mix your own. Changes show live; save to keep them.</p>
      <div className="color-grid">
        {[
          ['desk', 'Desk'],
          ['paper', 'Paper'],
          ['ink', 'Ink'],
          ['accent', 'Accent'],
        ].map(([k, label]) => (
          <label key={k} className="color-field">
            <input type="color" value={draft[k]} onChange={(e) => set(k, e.target.value)} aria-label={`${label} colour`} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <div className="field">
        <label htmlFor="grain">Paper grain: {Math.round(draft.grain * 100)}%</label>
        <input id="grain" type="range" min="0" max="1" step="0.05" value={draft.grain} onChange={(e) => set('grain', +e.target.value)} />
      </div>
      <p className={`contrast${weak ? ' warn' : ''}`}>
        Ink on paper {inkRatio.toFixed(1)}:1, accent on paper {accentRatio.toFixed(1)}:1.
        {weak ? ' Hard to read; raise the contrast.' : ''}
      </p>
      <div className="field">
        <label htmlFor="theme-name">Name</label>
        <input id="theme-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name this theme" />
      </div>
      <div className="btn-row">
        <button className="btn primary" onClick={() => save(!editingId)}>
          {editingId ? 'Save changes' : 'Save theme'}
        </button>
        {editingId && (
          <button className="btn" onClick={() => save(true)}>
            Save as new
          </button>
        )}
      </div>
    </div>
  )
}
