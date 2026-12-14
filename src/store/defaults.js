import { uid } from '../utils/randomPicker.js'
import { DEFAULT_CATEGORIES } from '../utils/participants.js'
import { THEME_PRESETS } from '../theme/themes.js'

export const SCHEMA_VERSION = 1

export const DEFAULT_SETTINGS = {
  ui: { mode: 'dark', sidebarCollapsed: false },
  raffle: {
    mode: 'drum',
    winnersPerDraw: 1,
    duration: 6,
    countdown: 3,
    announceStyle: 'spotlight',
    preventDuplicateWinners: true,
    excludePreviousEventWinners: false,
    autoDraw: false,
    autoDelay: 6,
    categories: [],
    prizeOverrideId: null,
    numberRange: { useParticipants: true, min: 1, max: 100 },
    showWelcome: true,
  },
  effects: { decorations: true, confetti: true, fireworks: true, snow: true, balloons: true, particles: true, spotlight: true },
  sounds: { muted: false, volume: 0.7, drum: true, tick: true, countdown: true, winner: true, applause: true, fireworks: true, music: false, custom: {} },
  admin: { pinHash: null, protectParticipantDelete: true, protectEventDelete: true, protectReset: true, lockDuringDraw: true },
  storageNoticeDismissed: false,
}

export function emptyState() {
  return {
    version: SCHEMA_VERSION,
    events: [],
    activeEventId: null,
    participants: [],
    prizes: [],
    winners: [],
    history: [],
    customThemes: [],
    categories: [...DEFAULT_CATEGORIES],
    settings: structuredClone(DEFAULT_SETTINGS),
  }
}

export function newEvent(overrides = {}) {
  const theme = THEME_PRESETS.find((t) => t.id === (overrides.themeId || 'gold')) || THEME_PRESETS[0]
  const now = new Date().toISOString()
  return {
    id: uid('ev_'),
    name: 'Untitled Event',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    time: '18:00',
    location: '',
    logoId: null,
    backgroundId: null,
    themeId: theme.id,
    colors: { ...theme.colors },
    decorations: [...theme.decorations],
    welcomeMessage: 'Welcome! Get your tickets ready — the draw is about to begin.',
    archived: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

/** Deep-merge saved data over defaults so new settings keys appear after upgrades. */
export function hydrate(saved) {
  const base = emptyState()
  if (!saved || typeof saved !== 'object') return base
  const settings = { ...base.settings }
  for (const key of Object.keys(base.settings)) {
    const v = saved.settings?.[key]
    settings[key] = v && typeof v === 'object' && !Array.isArray(v) ? { ...base.settings[key], ...v } : (v ?? base.settings[key])
  }
  settings.raffle.numberRange = { ...base.settings.raffle.numberRange, ...(saved.settings?.raffle?.numberRange || {}) }
  settings.sounds.custom = { ...(saved.settings?.sounds?.custom || {}) }
  return {
    ...base,
    ...saved,
    events: Array.isArray(saved.events) ? saved.events : [],
    participants: Array.isArray(saved.participants) ? saved.participants : [],
    prizes: Array.isArray(saved.prizes) ? saved.prizes : [],
    winners: Array.isArray(saved.winners) ? saved.winners : [],
    history: Array.isArray(saved.history) ? saved.history : [],
    customThemes: Array.isArray(saved.customThemes) ? saved.customThemes : [],
    categories: Array.isArray(saved.categories) && saved.categories.length ? saved.categories : base.categories,
    settings,
    version: SCHEMA_VERSION,
  }
}

/** Minimal structural check for imported backups. */
export function isValidBackup(data) {
  const s = data?.state ?? data
  return !!s && typeof s === 'object' && Array.isArray(s.events) && Array.isArray(s.participants)
}

const DEMO_NAMES = [
  'Andrea Santos', 'Benjamin Cruz', 'Camille Reyes', 'Daniel Lim', 'Elena Garcia', 'Francis Tan', 'Gabriela Torres',
  'Hannah Mendoza', 'Isaac Navarro', 'Julia Ramos', 'Kevin Bautista', 'Lara Villanueva', 'Marco Aquino', 'Nina Castillo',
  'Oscar Dela Cruz', 'Patricia Flores', 'Quentin Rivera', 'Rosa Gonzales', 'Samuel Ortiz', 'Tessa Morales', 'Ulysses Perez',
  'Vanessa Diaz', 'William Chua', 'Ximena Lopez', 'Yusuf Rahman', 'Zara Fernandez', 'Adrian Sy', 'Bianca Ong',
]
const DEMO_DEPTS = ['Finance', 'Engineering', 'Marketing', 'Operations', 'HR', 'Sales']

export function demoData() {
  const ev = newEvent({
    name: 'Year-End Company Party',
    description: 'Celebrating a fantastic year together. Good luck to everyone!',
    location: 'Grand Ballroom',
    date: `${new Date().getFullYear()}-12-20`,
    themeId: 'christmas',
    colors: { ...THEME_PRESETS.find((t) => t.id === 'christmas').colors },
    decorations: [...THEME_PRESETS.find((t) => t.id === 'christmas').decorations],
    welcomeMessage: 'Merry Christmas & thank you for an amazing year! The raffle is about to begin.',
  })
  const now = new Date().toISOString()
  const participants = DEMO_NAMES.map((name, i) => {
    const [first, ...rest] = name.split(' ')
    return {
      id: uid('p_'),
      eventId: ev.id,
      firstName: first,
      lastName: rest.join(' '),
      ticket: String(i + 1).padStart(4, '0'),
      category: i % 9 === 0 ? 'VIP' : i % 5 === 0 ? 'Guests' : 'Employees',
      department: DEMO_DEPTS[i % DEMO_DEPTS.length],
      photoId: null,
      createdAt: now,
    }
  })
  const prizes = [
    { tier: 'Consolation Prize', name: 'Gift Certificate', quantity: 3 },
    { tier: 'Third Prize', name: 'Grocery Package', quantity: 2 },
    { tier: 'Second Prize', name: 'Electric Fan', quantity: 1 },
    { tier: 'Grand Prize', name: 'Smart TV', quantity: 1 },
  ].map((p, i) => ({ id: uid('pr_'), eventId: ev.id, description: '', imageId: null, sequence: i, createdAt: now, ...p }))
  return { event: ev, participants, prizes }
}
