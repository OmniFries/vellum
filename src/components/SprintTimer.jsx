import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons.jsx'

function Cup({ level, running }) {
  // level: 1 = full, 0 = empty. Body interior runs y 8..19.
  const top = 8.4 + (1 - level) * 10.6
  return (
    <svg className={`cup${running ? ' running' : ''}`} width="36" height="31" viewBox="0 0 30 26" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <defs>
        <clipPath id="cup-body">
          <path d="M5.5 8.2h14.5v6A5 5 0 0 1 15 19.2h-4.5a5 5 0 0 1-5-5z" />
        </clipPath>
      </defs>
      <rect x="4" y={top} width="18" height="14" fill="currentColor" stroke="none" opacity="0.8" clipPath="url(#cup-body)" style={{ transition: 'y 1s linear' }} />
      <path d="M5.5 8.2h14.5v6A5 5 0 0 1 15 19.2h-4.5a5 5 0 0 1-5-5z" />
      <path d="M20 10.2h1.4a2.6 2.6 0 0 1 0 5.2H19.4" />
      <path d="M3 22.4h20" />
      <path className="steam s1" d="M9.5 5.4c-1.2-1.1 1.2-2.2 0-3.4" />
      <path className="steam s2" d="M14.5 5.4c-1.2-1.1 1.2-2.2 0-3.4" />
    </svg>
  )
}

const mmss = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

export default function SprintTimer({ cfg, onCfg, words }) {
  const [phase, setPhase] = useState('idle') // idle | work | rest
  const [running, setRunning] = useState(false)
  const [remaining, setRemaining] = useState(cfg.work * 60000)
  const [note, setNote] = useState('')
  const [open, setOpen] = useState(false)
  const endAt = useRef(0)
  const startWords = useRef(0)
  const wordsRef = useRef(words)
  wordsRef.current = words
  const written = Math.max(0, words - startWords.current)

  const total = (phase === 'rest' ? cfg.rest : cfg.work) * 60000

  useEffect(() => {
    if (phase === 'idle') setRemaining(cfg.work * 60000)
  }, [cfg.work, phase])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const left = endAt.current - Date.now()
      if (left > 0) return setRemaining(left)
      clearInterval(id)
      if (phase === 'work') {
        const w = Math.max(0, wordsRef.current - startWords.current)
        const hit = cfg.goalWords > 0 ? (w >= cfg.goalWords ? ' Goal reached.' : ` ${cfg.goalWords - w} short of ${cfg.goalWords}.`) : ''
        setNote(`Sprint finished with ${w} words.${hit} Rest for ${cfg.rest} min.`)
        setPhase('rest')
        endAt.current = Date.now() + cfg.rest * 60000
        setRemaining(cfg.rest * 60000)
      } else {
        setNote('Rest is over.')
        setPhase('idle')
        setRunning(false)
        setRemaining(cfg.work * 60000)
      }
    }, 250)
    return () => clearInterval(id)
  }, [running, phase, cfg.work, cfg.rest, cfg.goalWords])

  const start = () => {
    setNote('')
    if (phase === 'idle') {
      setPhase('work')
      startWords.current = wordsRef.current
      endAt.current = Date.now() + cfg.work * 60000
      setRemaining(cfg.work * 60000)
    } else {
      endAt.current = Date.now() + remaining
    }
    setRunning(true)
  }
  const pause = () => {
    setRunning(false)
    setRemaining(Math.max(0, endAt.current - Date.now()))
  }
  const reset = () => {
    setRunning(false)
    setPhase('idle')
    setNote('')
    setRemaining(cfg.work * 60000)
  }

  const level = phase === 'idle' ? 1 : phase === 'work' ? remaining / total : 1 - remaining / total
  const label = phase === 'rest' ? 'Rest' : phase === 'work' ? 'Sprint' : 'Sprint'

  return (
    <div className="sprint" role="group" aria-label="Sprint timer">
      <Cup level={Math.min(1, Math.max(0, level))} running={running && phase === 'work'} />
      <div className="sprint-read" aria-live="off">
        <span className="sprint-time" title={`${label} time left`}>
          {mmss(remaining)}
        </span>
        {phase === 'work' && (
          <span className="sprint-words hide-sm">
            {cfg.goalWords > 0 ? `${written} of ${cfg.goalWords}` : `+${written}`}
          </span>
        )}
        {phase === 'rest' && <span className="sprint-words hide-sm">rest</span>}
      </div>
      {running ? (
        <button className="icon-btn" onClick={pause} aria-label="Pause sprint" title="Pause">
          <Icon name="pause" />
        </button>
      ) : (
        <button className="icon-btn" onClick={start} aria-label={phase === 'idle' ? 'Start sprint' : 'Resume sprint'} title={phase === 'idle' ? 'Start sprint' : 'Resume'}>
          <Icon name="play" />
        </button>
      )}
      <button className="icon-btn hide-sm" onClick={reset} aria-label="Reset sprint" title="Reset" disabled={phase === 'idle' && !note}>
        <Icon name="reset" />
      </button>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="Sprint settings" aria-expanded={open} title="Sprint settings">
        <Icon name="gear" />
      </button>
      <div className="sprint-live" role="status">
        {note}
      </div>
      {open && (
        <div className="sprint-pop" role="dialog" aria-label="Sprint settings">
          <div className="field">
            <label htmlFor="sp-work">Writing time (minutes)</label>
            <input id="sp-work" className="input" type="number" min="1" max="180" value={cfg.work} onChange={(e) => onCfg({ ...cfg, work: Math.max(1, Math.min(180, +e.target.value || 1)) })} />
          </div>
          <div className="field">
            <label htmlFor="sp-rest">Rest (minutes)</label>
            <input id="sp-rest" className="input" type="number" min="1" max="60" value={cfg.rest} onChange={(e) => onCfg({ ...cfg, rest: Math.max(1, Math.min(60, +e.target.value || 1)) })} />
          </div>
          <div className="field">
            <label htmlFor="sp-goal">Word goal (0 for none)</label>
            <input id="sp-goal" className="input" type="number" min="0" max="20000" step="50" value={cfg.goalWords} onChange={(e) => onCfg({ ...cfg, goalWords: Math.max(0, +e.target.value || 0) })} />
          </div>
          <p className="caption" style={{ margin: 0 }}>Words count from the moment you press play.</p>
        </div>
      )}
    </div>
  )
}
