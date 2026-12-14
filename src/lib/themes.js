// Theme roles: desk, paper, ink, accent, grain (0..1). Everything else derives in CSS.
export const BUILT_IN_THEMES = [
  { id: 'warm-paper', name: 'Warm Paper', desk: '#C4B79B', paper: '#F1E8D3', ink: '#2A251F', accent: '#7B2634', grain: 0.22 },
  { id: 'leather-parchment', name: 'Leather & Parchment', desk: '#4A2C1A', paper: '#E5D1A4', ink: '#2B1D10', accent: '#7A3B12', grain: 0.34 },
  { id: 'midnight-ink', name: 'Midnight Ink', desk: '#0E1522', paper: '#182030', ink: '#D8DDE6', accent: '#86B3E6', grain: 0.16 },
  { id: 'botanical-study', name: 'Botanical Study', desk: '#34483B', paper: '#E1E7D0', ink: '#1E2A22', accent: '#7A4E00', grain: 0.26 },
]

export function hexToRgb(hex) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

export const isDark = (hex) => luminance(hex) < 0.18

export function applyTheme(theme) {
  const root = document.documentElement
  root.style.setProperty('--desk', theme.desk)
  root.style.setProperty('--paper', theme.paper)
  root.style.setProperty('--ink', theme.ink)
  root.style.setProperty('--accent', theme.accent)
  root.style.setProperty('--grain', String(theme.grain))
  const deskDark = isDark(theme.desk)
  // Chrome on the desk reads in the paper tone or the ink tone, whichever contrasts more.
  const onDesk = contrast(theme.desk, theme.ink) >= contrast(theme.desk, theme.paper) ? theme.ink : theme.paper
  root.style.setProperty('--on-desk', onDesk)
  root.dataset.desk = deskDark ? 'dark' : 'light'
  root.dataset.paper = isDark(theme.paper) ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme.desk)
}

export function findTheme(prefs) {
  const all = [...BUILT_IN_THEMES, ...(prefs.customThemes || [])]
  return all.find((t) => t.id === prefs.themeId) || BUILT_IN_THEMES[0]
}
