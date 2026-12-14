// Block-level diff between two ProseMirror JSON docs, with word-level marks inside changed blocks.

export function nodeText(node) {
  if (!node) return ''
  if (node.type === 'text') return node.text || ''
  if (node.type === 'hardBreak') return '\n'
  const kids = (node.content || []).map(nodeText)
  if (node.type === 'bulletList' || node.type === 'orderedList') return kids.join('\n')
  if (node.type === 'listItem') return kids.join(' ')
  return kids.join('')
}

export function toBlocks(json) {
  return (json?.content || []).map((n) => ({
    key: `${n.type}${n.attrs?.level || ''}:${nodeText(n)}`,
    type: n.type,
    level: n.attrs?.level,
    text: nodeText(n),
    node: n,
  }))
}

function lcs(a, b, eq) {
  const n = a.length
  const m = b.length
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = eq(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const pairs = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (eq(a[i], b[j])) {
      pairs.push([i, j])
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }
  return pairs
}

export function wordDiff(a, b) {
  const ta = a.split(/(\s+)/).filter(Boolean)
  const tb = b.split(/(\s+)/).filter(Boolean)
  if (ta.length * tb.length > 4_000_000) {
    return { left: [{ t: a, hit: true }], right: [{ t: b, hit: true }] }
  }
  const pairs = lcs(ta, tb, (x, y) => x === y)
  const left = []
  const right = []
  let i = 0
  let j = 0
  const push = (arr, t, hit) => {
    const last = arr[arr.length - 1]
    if (last && last.hit === hit) last.t += t
    else arr.push({ t, hit })
  }
  for (const [pi, pj] of pairs) {
    while (i < pi) push(left, ta[i++], true)
    while (j < pj) push(right, tb[j++], true)
    push(left, ta[i++], false)
    push(right, tb[j++], false)
  }
  while (i < ta.length) push(left, ta[i++], true)
  while (j < tb.length) push(right, tb[j++], true)
  return { left, right }
}

// rows: { kind: 'same' | 'changed' | 'added' | 'removed', main?: block, draft?: block, words? }
export function diffDocs(mainJson, draftJson) {
  const A = toBlocks(mainJson)
  const B = toBlocks(draftJson)
  const anchors = lcs(A, B, (x, y) => x.key === y.key)
  const rows = []
  let i = 0
  let j = 0
  const flush = (iEnd, jEnd) => {
    const removed = A.slice(i, iEnd)
    const added = B.slice(j, jEnd)
    const pairN = Math.min(removed.length, added.length)
    for (let k = 0; k < pairN; k++) {
      rows.push({ kind: 'changed', main: removed[k], draft: added[k], words: wordDiff(removed[k].text, added[k].text) })
    }
    for (let k = pairN; k < removed.length; k++) rows.push({ kind: 'removed', main: removed[k] })
    for (let k = pairN; k < added.length; k++) rows.push({ kind: 'added', draft: added[k] })
  }
  for (const [ai, bj] of anchors) {
    flush(ai, bj)
    rows.push({ kind: 'same', main: A[ai], draft: B[bj] })
    i = ai + 1
    j = bj + 1
  }
  flush(A.length, B.length)
  return rows
}

// picks[idx] === 'draft' | 'main'; default draft.
export function mergeRows(rows, picks) {
  const content = []
  rows.forEach((r, idx) => {
    const pick = picks[idx] || 'draft'
    if (r.kind === 'same') content.push(r.main.node)
    else if (r.kind === 'changed') content.push(pick === 'draft' ? r.draft.node : r.main.node)
    else if (r.kind === 'added') {
      if (pick === 'draft') content.push(r.draft.node)
    } else if (r.kind === 'removed') {
      if (pick === 'main') content.push(r.main.node)
    }
  })
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}
