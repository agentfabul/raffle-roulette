/** Event theme presets. Selecting one updates colours, background, decorations and effects. */

export const DECORATIONS = [
  { id: 'snow', label: 'Falling snow' },
  { id: 'trees', label: 'Christmas trees' },
  { id: 'lights', label: 'String lights' },
  { id: 'fireworks', label: 'Fireworks' },
  { id: 'balloons', label: 'Floating balloons' },
  { id: 'confetti', label: 'Ambient confetti' },
  { id: 'petals', label: 'Flower petals' },
  { id: 'sparkles', label: 'Golden particles' },
  { id: 'geometric', label: 'Geometric lines' },
  { id: 'academic', label: 'Academic icons' },
  { id: 'stars', label: 'Twinkling stars' },
]

export const THEME_PRESETS = [
  {
    id: 'gold',
    name: 'Golden Gala',
    description: 'Signature black & gold casino look.',
    colors: { primary: '#d4a017', secondary: '#7c3aed', accent: '#f5d06f', background: '#0b0a12' },
    decorations: ['sparkles', 'stars'],
  },
  {
    id: 'christmas',
    name: 'Christmas Party',
    description: 'Red, green and gold with snow and trees.',
    colors: { primary: '#d4a017', secondary: '#c0262d', accent: '#1f8a4c', background: '#0c1a12' },
    decorations: ['snow', 'trees', 'lights', 'sparkles'],
  },
  {
    id: 'newyear',
    name: 'New Year',
    description: 'Black and gold with fireworks and a countdown.',
    colors: { primary: '#e6b422', secondary: '#9ca3af', accent: '#fff4c2', background: '#050507' },
    decorations: ['fireworks', 'stars', 'sparkles'],
    countdown: true,
  },
  {
    id: 'birthday',
    name: 'Birthday',
    description: 'Balloons, colourful confetti and fun.',
    colors: { primary: '#f472b6', secondary: '#38bdf8', accent: '#facc15', background: '#1a0f2e' },
    decorations: ['balloons', 'confetti'],
  },
  {
    id: 'wedding',
    name: 'Wedding',
    description: 'White and gold, elegant petals, minimal.',
    colors: { primary: '#c9a227', secondary: '#e8d9c4', accent: '#f7efe2', background: '#1c1813' },
    decorations: ['petals', 'sparkles'],
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'Professional blue and white.',
    colors: { primary: '#3b82f6', secondary: '#0ea5e9', accent: '#e0f2fe', background: '#0a1628' },
    decorations: ['geometric'],
  },
  {
    id: 'school',
    name: 'School Event',
    description: 'School colours with academic decorations.',
    colors: { primary: '#f59e0b', secondary: '#7f1d1d', accent: '#fde68a', background: '#1a0d0d' },
    decorations: ['academic', 'confetti'],
  },
  {
    id: 'custom',
    name: 'Custom Theme',
    description: 'Your own colours, background, decorations and logo.',
    colors: { primary: '#10b981', secondary: '#6366f1', accent: '#a7f3d0', background: '#0b1214' },
    decorations: ['sparkles'],
  },
]

export const DEFAULT_THEME_ID = 'gold'

export function getPreset(id, customThemes = []) {
  return THEME_PRESETS.find((t) => t.id === id) || customThemes.find((t) => t.id === id) || THEME_PRESETS[0]
}

/** Resolve the effective theme for an event (event-level overrides win). */
export function resolveTheme(event, customThemes = []) {
  const base = getPreset(event?.themeId || DEFAULT_THEME_ID, customThemes)
  return {
    ...base,
    colors: { ...base.colors, ...(event?.colors || {}) },
    decorations: event?.decorations ?? base.decorations,
    backgroundId: event?.backgroundId || base.backgroundId || null,
    countdown: base.countdown || false,
  }
}

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(v, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Relative luminance 0..1 — used to choose readable text on coloured buttons. */
export function luminance(hex) {
  try {
    const [r, g, b] = hexToRgb(hex).map((c) => {
      const s = c / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  } catch {
    return 0.5
  }
}

/** Write a theme to CSS custom properties on <html>. */
export function applyTheme(theme, mode = 'dark') {
  const root = document.documentElement
  const { primary, secondary, accent, background } = theme.colors
  root.style.setProperty('--rr-primary', primary)
  root.style.setProperty('--rr-secondary', secondary)
  root.style.setProperty('--rr-accent', accent)
  root.style.setProperty('--rr-bg-base', background)
  root.style.setProperty('--rr-on-primary', luminance(primary) > 0.45 ? '#16110a' : '#ffffff')
  root.dataset.mode = mode
  root.dataset.theme = theme.id
  root.style.colorScheme = mode
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', mode === 'dark' ? background : '#f7f4ee')
}
