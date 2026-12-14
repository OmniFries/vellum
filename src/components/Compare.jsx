import { useEffect, useMemo, useState } from 'react'
import { diffDocs, mergeRows } from '../lib/diff.js'
import { Icon } from './Icons.jsx'

function Words({ parts, kind }) {
  if (!parts) return null
  return parts.map((p, i) =>
    p.hit ? (
      <mark key={i} className={kind}>
        {p.t}
      </mark>
    ) : (
      <span key={i}>{p.t}</span>
    ),
  )
}

function Block({ block, parts, kind, dim }) {
  if (!block) return <div className="cmp-empty">{dim}</div>
  if (block.type === 'horizontalRule') return <hr className="cmp-hr" />
  const inner = parts ? <Words parts={parts} kind={kind} /> : block.text || ' '
  if (block.type === 'heading') {
    const Tag = `h${Math.min(3, block.level || 2)}`
    return <Tag className="cmp-h">{inner}</Tag>
  }
  if (block.type === 'blockquote') return <blockquote className="cmp-q">{inner}</blockquote>
  if (block.type === 'bulletList' || block.type === 'orderedList') return <p className="cmp-list">{inner}</p>
  if (block.type === 'codeBlock') return <pre className="cmp-code">{inner}</pre>
  return <p>{inner}</p>
}

const LABEL = { changed: 'Changed paragraph', added: 'Only in the draft', removed: 'Only in Main' }

export default function Compare({ main, drafts, draftId, onDraft, onClose, onMerge }) {
  const draft = drafts.find((d) => d.id === draftId) || drafts[0]
  const rows = useMemo(() => diffDocs(main.json, draft.json), [main.json, draft.json])
  const [picks, setPicks] = useState({})
  useEffect(() => setPicks({}), [draft.id])
  const changes = rows.filter((r) => r.kind !== 'same')
  const pick = (i, v) => setPicks((p) => ({ ...p, [i]: v }))
  const setAll = (v) => setPicks(Object.fromEntries(rows.map((r, i) => [i, v])))

  return (
    <section className="compare" aria-label="Compare Main with a draft">
      <header className="cmp-head">
        <div className="cmp-title">
          <button className="text-btn" onClick={onClose}>
            <Icon name="chevL" size={14} />
            Back to writing
          </button>
          <h2>
            Main against
            <select className="select cmp-select" value={draft.id} onChange={(e) => onDraft(e.target.value)} aria-label="Draft to compare">
              {drafts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </h2>
        </div>
        <div className="cmp-actions">
          <span className="cmp-count">{changes.length === 0 ? 'No differences' : `${changes.length} difference${changes.length > 1 ? 's' : ''}`}</span>
          {changes.length > 0 && (
            <>
              <button className="text-btn ghost-border" onClick={() => setAll('main')}>
                Keep all of Main
              </button>
              <button className="text-btn ghost-border" onClick={() => setAll('draft')}>
                Take all of the draft
              </button>
            </>
          )}
          <button className="text-btn solid" onClick={() => onMerge(draft, mergeRows(rows, picks))} disabled={changes.length === 0}>
            <Icon name="merge" size={14} />
            Merge into Main
          </button>
        </div>
      </header>

      <div className="cmp-scroll">
        <div className="cmp-cols" aria-hidden="true">
          <span>Main</span>
          <span>{draft.name}</span>
        </div>
        <div className="cmp-grid">
          {rows.map((r, i) => {
            const chosen = picks[i] || 'draft'
            return (
              <div key={i} className={`cmp-row ${r.kind}`}>
                {r.kind !== 'same' && (
                  <div className="cmp-flag">
                    <span>{LABEL[r.kind]}</span>
                    <div className="seg" role="group" aria-label={`${LABEL[r.kind]}: which version goes into Main`}>
                      <button aria-pressed={chosen === 'main'} onClick={() => pick(i, 'main')}>
                        Keep Main
                      </button>
                      <button aria-pressed={chosen === 'draft'} onClick={() => pick(i, 'draft')}>
                        Take draft
                      </button>
                    </div>
                  </div>
                )}
                <div className={`cmp-cell left${r.kind === 'changed' || r.kind === 'removed' ? ' hit' : ''}${r.kind !== 'same' && chosen === 'main' ? ' chosen' : ''}`}>
                  <Block block={r.main} parts={r.words?.left} kind="del" dim="Nothing here in Main" />
                </div>
                <div className={`cmp-cell right${r.kind === 'changed' || r.kind === 'added' ? ' hit' : ''}${r.kind !== 'same' && chosen === 'draft' ? ' chosen' : ''}`}>
                  <Block block={r.draft} parts={r.words?.right} kind="ins" dim="Nothing here in the draft" />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
