import { useState } from 'react'
import { Icon } from './Icons.jsx'
import { timeAgo } from '../lib/text.js'

function InlineName({ initial, onDone, onCancel, label }) {
  const [v, setV] = useState(initial)
  return (
    <input
      className="inline-input"
      autoFocus
      aria-label={label}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={() => onDone(v.trim())}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          e.preventDefault()
          onCancel()
        }
      }}
    />
  )
}

function Confirm({ what, onYes, onNo }) {
  return (
    <div className="confirm" role="alertdialog" aria-label={`Delete ${what}?`}>
      <span>Delete {what}?</span>
      <button className="text-btn solid" onClick={onYes} autoFocus>
        Delete
      </button>
      <button className="text-btn" onClick={onNo}>
        Keep
      </button>
    </div>
  )
}

export default function Rail({
  collapsed,
  onToggle,
  docs,
  activeDocId,
  onSelectDoc,
  onNewDoc,
  onRenameDoc,
  onDeleteDoc,
  doc,
  onSelectBranch,
  onNewDraft,
  onRenameBranch,
  onDeleteBranch,
  onCompare,
}) {
  const [editing, setEditing] = useState(null) // { kind, id }
  const [confirming, setConfirming] = useState(null)
  const [creating, setCreating] = useState(false)

  return (
    <nav className={`rail${collapsed ? ' collapsed' : ''}`} aria-label="Index">
      <div className="rail-head">
        <div className="wordmark">Vellum</div>
        <button
          className="icon-btn"
          onClick={onToggle}
          aria-label={collapsed ? 'Open the index' : 'Close the index'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Open index  Ctrl+\\' : 'Close index  Ctrl+\\'}
        >
          <Icon name={collapsed ? 'spine' : 'chevL'} />
        </button>
      </div>

      {!collapsed && (
        <div className="rail-body">
          <div className="group-title">
            <span>Documents</span>
            <button className="icon-btn" onClick={onNewDoc} aria-label="New document" title="New document">
              <Icon name="plus" />
            </button>
          </div>
          <ul className="index-list">
            {docs.map((d) => {
              const current = d.id === activeDocId
              return (
                <li key={d.id} className="index-item" aria-current={current}>
                  <span className="ribbon" aria-hidden="true" />
                  {confirming === `doc:${d.id}` ? (
                    <Confirm
                      what={`“${d.title || 'Untitled'}”`}
                      onYes={() => {
                        setConfirming(null)
                        onDeleteDoc(d.id)
                      }}
                      onNo={() => setConfirming(null)}
                    />
                  ) : editing?.kind === 'doc' && editing.id === d.id ? (
                    <InlineName
                      initial={d.title}
                      label="Document title"
                      onDone={(v) => {
                        setEditing(null)
                        if (v) onRenameDoc(d.id, v)
                      }}
                      onCancel={() => setEditing(null)}
                    />
                  ) : (
                    <>
                      <button className="main" onClick={() => onSelectDoc(d.id)} aria-current={current ? 'true' : undefined}>
                        <span className="name">{d.title || 'Untitled'}</span>
                        <span className="sub">
                          {d.branches.length > 1 ? `${d.branches.length - 1} draft${d.branches.length > 2 ? 's' : ''}, ` : ''}edited {timeAgo(d.updatedAt)}
                        </span>
                      </button>
                      <span className="row-actions">
                        <button className="icon-btn" aria-label={`Rename ${d.title}`} onClick={() => setEditing({ kind: 'doc', id: d.id })}>
                          <Icon name="pencil" size={14} />
                        </button>
                        {docs.length > 1 && (
                          <button className="icon-btn" aria-label={`Delete ${d.title}`} onClick={() => setConfirming(`doc:${d.id}`)}>
                            <Icon name="trash" size={14} />
                          </button>
                        )}
                      </span>
                    </>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="group-title">
            <span>Drafts of this document</span>
            <button className="icon-btn" onClick={() => setCreating(true)} aria-label="Branch a new draft" title="Branch a new draft">
              <Icon name="branch" />
            </button>
          </div>
          <ul className="index-list">
            {doc.branches.map((b) => {
              const current = b.id === doc.activeBranch
              const isMain = b.id === 'main'
              return (
                <li key={b.id} className="index-item" aria-current={current}>
                  <span className="ribbon" aria-hidden="true" />
                  {confirming === `br:${b.id}` ? (
                    <Confirm
                      what={`“${b.name}”`}
                      onYes={() => {
                        setConfirming(null)
                        onDeleteBranch(b.id)
                      }}
                      onNo={() => setConfirming(null)}
                    />
                  ) : editing?.kind === 'branch' && editing.id === b.id ? (
                    <InlineName
                      initial={b.name}
                      label="Draft name"
                      onDone={(v) => {
                        setEditing(null)
                        if (v) onRenameBranch(b.id, v)
                      }}
                      onCancel={() => setEditing(null)}
                    />
                  ) : (
                    <>
                      <button className="main" onClick={() => onSelectBranch(b.id)} aria-current={current ? 'true' : undefined}>
                        <span className="name">{b.name}</span>
                        <span className="sub">{isMain ? 'The manuscript' : `Branched ${timeAgo(b.createdAt)}`}</span>
                      </button>
                      {!isMain && (
                        <span className="row-actions">
                          <button className="icon-btn" aria-label={`Compare ${b.name} with Main`} title="Compare with Main" onClick={() => onCompare(b.id)}>
                            <Icon name="compare" size={14} />
                          </button>
                          <button className="icon-btn" aria-label={`Rename ${b.name}`} onClick={() => setEditing({ kind: 'branch', id: b.id })}>
                            <Icon name="pencil" size={14} />
                          </button>
                          <button className="icon-btn" aria-label={`Delete ${b.name}`} onClick={() => setConfirming(`br:${b.id}`)}>
                            <Icon name="trash" size={14} />
                          </button>
                        </span>
                      )}
                    </>
                  )}
                </li>
              )
            })}
            {creating && (
              <li className="index-item">
                <InlineName
                  initial={`Draft ${doc.branches.length}`}
                  label="Name the new draft"
                  onDone={(v) => {
                    setCreating(false)
                    if (v) onNewDraft(v)
                  }}
                  onCancel={() => setCreating(false)}
                />
              </li>
            )}
          </ul>
          {doc.branches.length === 1 && !creating && (
            <p className="sub" style={{ margin: '8px 12px', color: 'var(--on-desk-2)', fontSize: 12 }}>
              Branch a draft to try a rewrite without touching Main.
            </p>
          )}
        </div>
      )}
    </nav>
  )
}
