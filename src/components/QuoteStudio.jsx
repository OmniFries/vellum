import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { BUILT_IN_THEMES, isDark } from '../lib/themes.js'
import { grainTile } from '../lib/grain.js'
import { download, slug } from '../lib/export.js'
import { Icon } from './Icons.jsx'

export const RATIOS = {
  '1:1': [1080, 1080],
  '4:5': [1080, 1350],
  '9:16': [1080, 1920],
  '16:9': [1600, 900],
}
const FONTS = [
  { name: 'Instrument Serif', css: "'Instrument Serif', serif", weight: 400 },
  { name: 'Newsreader', css: "'Newsreader', serif", weight: 400 },
  { name: 'Lora', css: "'Lora', serif", weight: 400 },
  { name: 'Plus Jakarta Sans', css: "'Plus Jakarta Sans', sans-serif", weight: 500 },
]

function autoSize(text, w, h) {
  const n = Math.max(24, text.length)
  const fs = Math.sqrt((0.34 * w * h) / (n * 0.62))
  return Math.max(30, Math.min(150, fs)) * (Math.min(w, h) / 1080 > 0.8 ? 1 : 0.9)
}

export default function QuoteStudio({ text: initial, prefs, onPrefs, defaultAuthor, onClose }) {
  const [text, setText] = useState(initial)
  const q = prefs
  const set = (k, v) => onPrefs({ ...q, [k]: v })
  const [w, h] = RATIOS[q.ratio]
  const font = FONTS.find((f) => f.name === q.font) || FONTS[0]
  const dark = isDark(q.paper)
  const fs = autoSize(text, w, h) * q.scale
  const pane = useRef(null)
  const cardRef = useRef(null)
  const [k, setK] = useState(0.4)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useLayoutEffect(() => {
    const el = pane.current
    const fit = () => {
      const r = el.getBoundingClientRect()
      setK(Math.max(0.1, Math.min((r.width - 8) / w, (r.height - 8) / h)))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [w, h])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const exportPng = async () => {
    setBusy(true)
    setErr('')
    try {
      await document.fonts.ready
      const url = await toPng(cardRef.current, { pixelRatio: 1, cacheBust: true, width: w, height: h })
      const blob = await (await fetch(url)).blob()
      download(`${slug(q.author || defaultAuthor || 'quote')}-quote-card.png`, 'image/png', blob)
    } catch (e) {
      console.error(e)
      setErr('The image could not be made. Try a shorter quote or another typeface.')
    } finally {
      setBusy(false)
    }
  }

  const byline = q.author || ''
  const align = q.align
  const pad = Math.round(Math.min(w, h) * 0.09)

  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal quote-modal" role="dialog" aria-modal="true" aria-label="Quote card studio">
        <div className="qs-preview" ref={pane}>
          <div style={{ width: w * k, height: h * k, flex: 'none' }}>
            <div style={{ width: w, height: h, transform: `scale(${k})`, transformOrigin: 'top left' }}>
              <div
                ref={cardRef}
                className="qcard"
                style={{ width: w, height: h, background: q.paper, color: q.ink, padding: pad, textAlign: align, alignItems: align === 'center' ? 'center' : 'flex-start' }}
              >
                {q.grain && <div className="qgrain" style={{ backgroundImage: grainTile(dark) }} />}
                {q.frame && <div className="qframe" style={{ inset: pad * 0.42, borderColor: q.ink }} />}
                <div className="qbody" style={{ alignItems: align === 'center' ? 'center' : 'flex-start' }}>
                  <div className="qmark" style={{ fontFamily: "'Instrument Serif', serif", fontSize: fs * 2.1, height: fs * 1.1, color: q.ink }} aria-hidden="true">
                    &ldquo;
                  </div>
                  <p
                    style={{
                      fontFamily: font.css,
                      fontWeight: font.weight,
                      fontStyle: q.italic ? 'italic' : 'normal',
                      fontSize: fs,
                      lineHeight: 1.22,
                      letterSpacing: font.name === 'Plus Jakarta Sans' ? '-0.02em' : '-0.005em',
                      textWrap: 'balance',
                    }}
                  >
                    {text}
                  </p>
                  {(byline || q.role) && (
                    <div className="qby" style={{ marginTop: fs * 0.9, fontSize: Math.max(22, fs * 0.36) }}>
                      <span className="qrule" style={{ background: q.ink, margin: align === 'center' ? '0 auto 0.8em' : '0 0 0.8em' }} />
                      {byline && <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 600 }}>{byline}</div>}
                      {q.role && <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 400, opacity: 0.72, marginTop: '0.2em' }}>{q.role}</div>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="qs-controls">
          <div className="qs-head">
            <h3>Quote card</h3>
            <button className="icon-btn" onClick={onClose} aria-label="Close quote card studio">
              <Icon name="close" />
            </button>
          </div>

          <div className="field">
            <label htmlFor="q-text">Quote</label>
            <input id="q-text" className="input" value={text} onChange={(e) => setText(e.target.value.replace(/\s+/g, ' '))} />
          </div>
          <div className="field">
            <label htmlFor="q-author">Author or character</label>
            <input id="q-author" className="input" value={q.author} placeholder={defaultAuthor || 'Who is speaking'} onChange={(e) => set('author', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="q-role">Line under the name</label>
            <input id="q-role" className="input" value={q.role} placeholder="Chapter, book or scene" onChange={(e) => set('role', e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="q-font">Typeface</label>
            <div className="btn-row" style={{ flexWrap: 'nowrap' }}>
              <select id="q-font" className="select" value={q.font} onChange={(e) => set('font', e.target.value)}>
                {FONTS.map((f) => (
                  <option key={f.name}>{f.name}</option>
                ))}
              </select>
              <button className="btn" aria-pressed={q.italic} onClick={() => set('italic', !q.italic)} style={q.italic ? { background: 'var(--paper-sunk)', fontStyle: 'italic' } : { fontStyle: 'italic' }}>
                Italic
              </button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="q-size">Size: {Math.round(q.scale * 100)}%</label>
            <input id="q-size" type="range" min="0.6" max="1.5" step="0.05" value={q.scale} onChange={(e) => set('scale', +e.target.value)} />
          </div>

          <div className="field">
            <span className="label">Shape</span>
            <div className="seg-paper" role="group" aria-label="Aspect ratio">
              {Object.keys(RATIOS).map((r) => (
                <button key={r} aria-pressed={q.ratio === r} onClick={() => set('ratio', r)}>
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="label">Alignment</span>
            <div className="seg-paper" role="group" aria-label="Alignment">
              {['left', 'center'].map((a) => (
                <button key={a} aria-pressed={q.align === a} onClick={() => set('align', a)}>
                  {a === 'left' ? 'Left' : 'Centred'}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="label">Paper</span>
            <div className="paper-row">
              {BUILT_IN_THEMES.map((t) => (
                <button
                  key={t.id}
                  className="paper-chip"
                  style={{ background: t.paper, color: t.ink }}
                  aria-pressed={q.paper === t.paper}
                  aria-label={`${t.name} paper`}
                  title={t.name}
                  onClick={() => onPrefs({ ...q, paper: t.paper, ink: t.ink })}
                >
                  <i style={{ background: t.ink }} />
                </button>
              ))}
            </div>
            <div className="color-grid" style={{ marginBottom: 0 }}>
              <label className="color-field">
                <input type="color" value={q.paper} onChange={(e) => set('paper', e.target.value)} aria-label="Paper colour" />
                <span>Paper</span>
              </label>
              <label className="color-field">
                <input type="color" value={q.ink} onChange={(e) => set('ink', e.target.value)} aria-label="Ink colour" />
                <span>Ink</span>
              </label>
            </div>
          </div>
          <div className="toggle-row">
            <span id="q-gr">Paper grain</span>
            <button className="switch" role="switch" aria-checked={q.grain} aria-labelledby="q-gr" onClick={() => set('grain', !q.grain)} />
          </div>
          <div className="toggle-row">
            <span id="q-fr">Hairline frame</span>
            <button className="switch" role="switch" aria-checked={q.frame} aria-labelledby="q-fr" onClick={() => set('frame', !q.frame)} />
          </div>

          <div className="btn-row" style={{ marginTop: 'var(--s-5)' }}>
            <button className="btn primary" onClick={exportPng} disabled={busy || !text.trim()}>
              <Icon name="download" size={14} />
              {busy ? 'Making the image' : `Download PNG, ${w} by ${h}`}
            </button>
          </div>
          {err && (
            <p className="contrast warn" role="alert" style={{ marginTop: 'var(--s-3)' }}>
              {err}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
