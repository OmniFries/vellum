const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu

export function words(text) {
  return text.match(WORD) || []
}

export function countWords(text) {
  return words(text).length
}

export function sentences(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])["”’)\]]*\s+/)
    .map((s) => s.trim())
    .filter((s) => countWords(s) > 0)
}

export function metrics(text) {
  const w = words(text)
  const total = w.length
  const unique = new Set(w.map((x) => x.toLowerCase())).size
  const sents = sentences(text)
  const lens = sents.map(countWords)
  const avg = lens.length ? total / lens.length : 0
  return {
    words: total,
    characters: text.replace(/\s/g, '').length,
    readingMinutes: total / 238,
    uniquePct: total ? (unique / total) * 100 : 0,
    uniqueWords: unique,
    sentences: sents.length,
    avgSentence: avg,
    longestSentence: lens.length ? Math.max(...lens) : 0,
    sentenceLengths: lens,
    paragraphs: text.split(/\n+/).filter((p) => p.trim()).length,
  }
}

export function formatDuration(ms) {
  const total = Math.round(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h) return `${h}h ${String(m).padStart(2, '0')}m`
  if (m) return `${m}m ${String(s).padStart(2, '0')}s`
  return `${s}s`
}

export function formatReading(min) {
  if (min < 1) return 'under a minute'
  return `${Math.round(min)} min`
}

export function timeAgo(ts) {
  const d = Date.now() - ts
  if (d < 60_000) return 'just now'
  if (d < 3_600_000) return `${Math.floor(d / 60_000)} min ago`
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)} h ago`
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function clock(ts) {
  return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}
