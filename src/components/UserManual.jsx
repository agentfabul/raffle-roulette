import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Rocket,
  ShieldCheck,
  CalendarDays,
  Users,
  Gift,
  Disc3,
  Shapes,
  PartyPopper,
  MonitorPlay,
  Trophy,
  History,
  Shuffle,
  Settings as SettingsIcon,
  DatabaseBackup,
  Smartphone,
  Scale,
  LifeBuoy,
  Search,
  ChevronDown,
  ArrowRight,
  Printer,
  ChevronsDownUp,
  ChevronsUpDown,
  Lightbulb,
  BookOpen,
  X,
} from 'lucide-react'

/*
 * The manual is plain data so it can be searched. Block types:
 *   { p }            paragraph
 *   { steps: [] }    numbered steps
 *   { list: [] }     bullet list
 *   { keys: [[k, what]] } keyboard shortcuts
 *   { tip }          highlighted tip
 */
export const MANUAL = [
  {
    id: 'quick-start',
    title: 'Quick start: your first raffle in 5 steps',
    icon: Rocket,
    to: '/events',
    goLabel: 'Open My Events',
    blocks: [
      { p: 'A demo event ("Year-End Company Party") is loaded on your first visit so you can try everything right away. To run your own raffle:' },
      {
        steps: [
          'Create an event: My Events → Create Event. Give it a name, date and theme, then save. It becomes the active event (shown in the top bar).',
          'Add participants: Participants → Add for one person, or Bulk add / Import to paste a list or upload a CSV/Excel file. Ticket numbers are generated automatically if you leave them out.',
          'Add prizes: Prize Management → Add Prize. Set a quantity for each. Prizes are drawn top to bottom, so put the grand prize last.',
          'Choose how to draw: Raffle Machine → pick a drawing mode (3D drum, wheel, slots, boxes, number or elimination) and how many winners per draw.',
          'Press Start Drawing (or Space). For an audience, click Present in the top bar for full-screen presentation mode.',
        ],
      },
      { tip: 'Before the event, export a backup from Settings → Preferences → Backup & restore. Your data lives only in this browser.' },
    ],
  },
  {
    id: 'data',
    title: 'Where your data is kept (privacy)',
    icon: ShieldCheck,
    to: '/privacy',
    goLabel: 'Read the Privacy Policy',
    blocks: [
      { p: 'Raffle Roulette has no server, no accounts and no sign-up. Everything you enter is saved only in the browser on this device.' },
      {
        list: [
          'Events, participants, prizes, winners and settings are saved in the browser’s local storage. Photos, logos and custom sounds are saved in the browser’s IndexedDB.',
          'Your raffle data is never uploaded or shared. Other people who open the same website see only their own data, never yours.',
          'Only if you choose “Accept statistics” on the privacy banner, the website counts anonymous visits with Vercel Web Analytics: which pages are opened, the country, and the type of device and browser. It uses no cookies and never receives names, participants, prizes or anything you type. Change your choice in Settings → Privacy & cookies.',
          'The full Privacy Policy and Terms of Use are linked at the bottom of the menu and on the About page.',
          'Data does not sync between devices or browsers. To move it, export a backup and restore it on the other device.',
          'Clearing your browser data (history, cookies and site data) deletes everything. So can private/incognito windows when they close.',
          'Anyone using the same browser profile on this device can open the app and see the data.',
        ],
      },
      { tip: 'Export a backup before every important event, and after big changes.' },
    ],
  },
  {
    id: 'events',
    title: 'Events and themes',
    icon: CalendarDays,
    to: '/events',
    goLabel: 'Open My Events',
    blocks: [
      { p: 'An event holds its own participants, prizes, winners and look. Switch the active event at any time with the selector in the top bar.' },
      {
        list: [
          'Create Event: name, description, date and start time (used for the welcome-screen countdown), location and welcome message.',
          'Logo and background: upload images (up to 8 MB; they are compressed and kept on this device).',
          'Theme: choose a preset (Golden Gala, Christmas, New Year, Birthday, Wedding, Corporate, School) or Custom. Adjust the four colours and decorations (snow, lights, balloons, fireworks and more). The whole app previews the theme while you edit.',
          'Save preset: keep your colours and decorations as a reusable custom theme for future events.',
          'Card buttons: Edit, Preview (the audience welcome screen), Duplicate (copies prizes, optionally participants, and images), QR code, Archive and Delete.',
          'Archived events move to the Archived tab and can be restored at any time.',
        ],
      },
    ],
  },
  {
    id: 'participants',
    title: 'Adding and managing participants',
    icon: Users,
    to: '/participants',
    goLabel: 'Open Participants',
    blocks: [
      { p: 'Participants belong to the active event. Each person needs a ticket number; leave it blank and the next free number is assigned (0001, 0002, …).' },
      {
        list: [
          'Add: one person with first/last name, ticket, category (e.g. VIP, Employees, Guests), department and an optional photo.',
          'Bulk add / Import has three tabs. Paste from Excel: copy rows (with or without a header row) straight from a spreadsheet. Multiple names: one name per line. CSV / Excel file: upload a .csv or .xlsx file up to 5 MB.',
          'Recognised column headers include First Name, Last Name, Name / Full Name, Ticket / Ticket No., Category / Group, and Department / Team. Without headers, columns are guessed.',
          'The import preview flags duplicate tickets and names before you add anything, with an option to skip duplicates.',
          'Search by name, ticket or department; filter by category; sort; and select several people to delete at once.',
          'If duplicate ticket numbers exist, a banner offers “Reassign duplicate tickets” to fix them in one click.',
          'Export the list as CSV or JSON. Deleted participants are removed from the raffle pool immediately.',
        ],
      },
      { tip: 'On a phone, participants appear as cards: tap a card to select it, and use the pencil or bin buttons to edit or delete.' },
    ],
  },
  {
    id: 'prizes',
    title: 'Prizes and drawing order',
    icon: Gift,
    to: '/prizes',
    goLabel: 'Open Prize Management',
    blocks: [
      { p: 'Prizes are drawn in the order of the Drawing sequence list, top to bottom. When a prize’s quantity runs out, the next prize is drawn automatically.' },
      {
        list: [
          'Add Prize: name, tier (e.g. Grand Prize), quantity, description and an optional image.',
          'Use the up/down arrows to reorder. “Drawing next” marks the prize the next draw will award.',
          'Assign to winner: give a prize to a past winner by hand.',
          'Mark each awarded prize as claimed or unclaimed when winners collect them.',
          'To award a specific prize out of order, choose it under Current prize in the Raffle Machine.',
        ],
      },
      { tip: 'A common order is consolation prizes first and the grand prize last, to keep the audience until the end.' },
    ],
  },
  {
    id: 'drawing',
    title: 'Running a draw (Raffle Machine)',
    icon: Disc3,
    to: '/raffle',
    goLabel: 'Open Raffle Machine',
    blocks: [
      { p: 'The Raffle Control Center shows the stage on one side and the draw settings on the other.' },
      {
        steps: [
          'Check the “Now drawing” prize and the Eligible count.',
          'Pick a drawing mode and the number of winners per draw.',
          'Press Start Drawing, or press Space or Enter. A countdown plays, then the animation, then the winner announcement.',
          'Press Enter (or Continue) to close the announcement. Repeat until all prizes are awarded.',
        ],
      },
      {
        list: [
          'Current prize: Automatic follows the drawing sequence; or pick a specific prize.',
          'Draw from participants’ tickets: switch this off to draw a pure number from a range (FROM / TO), useful for paper tickets.',
          'Automatic drawing starts the next draw by itself after each reveal, after a short delay you can cancel.',
          'Prevent duplicate winners stops someone who has already won in this event from winning again. Exclude winners of other events matches people by full name.',
          'Draw from categories limits a draw to, for example, VIP only.',
          'Drawing duration and Countdown before draw control the timing.',
          'Reset event drawing clears this event’s winners and history so you can start over (asks for confirmation).',
        ],
      },
    ],
  },
  {
    id: 'modes',
    title: 'The six drawing modes',
    icon: Shapes,
    to: '/raffle',
    goLabel: 'Choose a mode',
    blocks: [
      {
        list: [
          'Classic 3D Drum: a gold drum tumbles the tickets and dispenses the winning ticket.',
          'Lucky Wheel: a spinning wheel of names that stops on the winner (shows up to 32 names; larger pools are sampled, always including the winner).',
          'Slot Machine: three reels (ticket, first name, last name) stop one after another.',
          'Mystery Box: boxes shuffle and one opens to reveal the winner.',
          'Random Number: digits roll and lock in one by one, from tickets or from a number range.',
          'Last Person Standing: names are eliminated until one remains.',
        ],
      },
      { p: 'Every mode uses the same fair selection; the mode only changes the show.' },
    ],
  },
  {
    id: 'announce',
    title: 'Winner announcement styles',
    icon: PartyPopper,
    to: '/raffle',
    goLabel: 'Open Raffle Machine',
    blocks: [
      {
        list: [
          'Golden spotlight (instant): the winner appears straight away with confetti and fireworks.',
          'Mystery winner reveal: a suspense countdown before the name is shown.',
          'Lucky ticket first, then name: the ticket number is revealed first, then the name.',
        ],
      },
      { p: 'The announcement shows the winner’s photo (if added), ticket and prize. “Winner absent — redraw” draws a replacement immediately for the same prize.' },
      { p: 'Turn confetti, fireworks, spotlight and other effects on or off in Settings → Visual effects, and sounds in Settings → Sound effects.' },
    ],
  },
  {
    id: 'present',
    title: 'Presentation mode and keyboard shortcuts',
    icon: MonitorPlay,
    to: '/present',
    goLabel: 'Open presentation mode',
    blocks: [
      { p: 'Click Present in the top bar to open a full-screen stage for a projector or TV. It starts with the welcome screen (event name, welcome message and a countdown to the start time) if that option is on.' },
      {
        keys: [
          ['Space / Enter', 'Leave the welcome screen, or start a draw'],
          ['Enter', 'Continue after a winner is announced'],
          ['F', 'Toggle full screen'],
          ['M', 'Mute or unmute sounds'],
          ['W', 'Show or hide the welcome screen'],
          ['Q', 'Quit presentation mode'],
        ],
      },
      { tip: 'Use two screens: keep the admin pages on your laptop and drag a presentation window onto the projector. Open tabs stay in sync.' },
    ],
  },
  {
    id: 'winners',
    title: 'Winners list',
    icon: Trophy,
    to: '/winners',
    goLabel: 'Open Winners',
    blocks: [
      {
        list: [
          'See winners for the active event or all events; filter by claimed or unclaimed and search by name or ticket.',
          'Mark a prize as claimed when the winner collects it.',
          'Redraw replaces a winner (for example, if they are not present) with a new random winner for the same prize.',
          'Export to CSV (opens in Excel) or Print a winners report.',
        ],
      },
    ],
  },
  {
    id: 'history',
    title: 'Raffle history and reports',
    icon: History,
    to: '/history',
    goLabel: 'Open Raffle History',
    blocks: [
      { p: 'Every draw is recorded with its number, date and time, event, mode, prize and winner, including redraws.' },
      { list: ['Filter by event, mode or status, and search.', 'Export as CSV or JSON, or print a report.', 'Select records to delete them.'] },
    ],
  },
  {
    id: 'extras',
    title: 'Team picker, QR code and welcome screen',
    icon: Shuffle,
    to: '/participants',
    goLabel: 'Open Participants',
    blocks: [
      {
        list: [
          'Team Picker (Participants page): split participants into random, evenly sized teams. Press Shuffle again until you are happy, then Export CSV or Print the teams.',
          'QR code (event card): makes a QR code from the event details or from any link you type, and downloads it as a PNG image. It works offline.',
          'A public self-registration link is a planned future feature; there is no online sign-up form today.',
          'Preview (event card) shows the audience welcome screen for that event.',
        ],
      },
    ],
  },
  {
    id: 'settings',
    title: 'Settings: appearance, sounds, effects and admin PIN',
    icon: SettingsIcon,
    to: '/settings?tab=preferences',
    goLabel: 'Open Preferences',
    blocks: [
      {
        list: [
          'Appearance: dark or light mode (also the sun/moon button in the top bar). Colours follow the active event’s theme.',
          'Raffle defaults: the same draw options as the Raffle Machine.',
          'Visual effects: turn decorations, confetti, fireworks, snow, balloons, particles and spotlight on or off.',
          'Sound effects: volume, mute, background music, and each sound on or off. Test any sound, or upload your own MP3/WAV/OGG (up to 3 MB) to replace it.',
          'Privacy & cookies: switch anonymous usage statistics on or off, and open the Privacy Policy and Terms of Use.',
          'Admin controls: set a 4–12 digit PIN to protect deleting participants or events, resetting data and redrawing winners. After entering the PIN, protected actions stay unlocked for 5 minutes or until you press Lock. After 5 wrong PINs, PIN entry is blocked for 60 seconds. Separately, “Lock participant editing during a drawing” prevents edits while a draw runs.',
        ],
      },
      { tip: 'The admin PIN is a convenience lock against accidental changes on this device. It is not secure authentication.' },
    ],
  },
  {
    id: 'backup',
    title: 'Backup, restore and reset',
    icon: DatabaseBackup,
    to: '/settings?tab=preferences#backup',
    goLabel: 'Open Backup & restore',
    blocks: [
      {
        steps: [
          'Export full backup (JSON): downloads one .json file with all events, participants, prizes, winners, settings, and images and sounds.',
          'Keep the file somewhere safe (email it to yourself, or save it to a USB drive or cloud folder of your choice).',
          'Restore from backup: on any device, choose the file. It replaces all current data in that browser after you confirm.',
        ],
      },
      { list: ['Add demo event: loads the sample event again.', 'Delete all data: erases everything in this browser. You must type RESET to confirm, and it cannot be undone.'] },
    ],
  },
  {
    id: 'mobile',
    title: 'Using it on a phone or tablet',
    icon: Smartphone,
    to: '/',
    goLabel: 'Open Dashboard',
    blocks: [
      {
        list: [
          'The bottom bar has Home, Events, People and More. The gold button in the middle opens the Raffle Machine and spins while a draw runs.',
          'More opens the full menu. Swipe it to the left (or tap outside) to close it.',
          'Forms open from the bottom of the screen. Drag the handle at the top down to close one.',
          'On the Raffle Machine, a floating Start Drawing button appears when you scroll down to the settings.',
          'Data on your phone is separate from data on your computer. Use backup and restore to move it.',
        ],
      },
      { tip: 'On a phone you can add the site to your home screen (browser menu → Add to Home Screen) to open it like an app.' },
    ],
  },
  {
    id: 'fairness',
    title: 'How winners are chosen (fairness)',
    icon: Scale,
    to: null,
    blocks: [
      { p: 'Winners are picked with the browser’s Web Crypto API (crypto.getRandomValues), a cryptographically secure random source, using unbiased sampling.' },
      {
        list: [
          'The winner is decided before the animation starts. The wheel, drum or reels are then animated to land on that already-chosen winner; where the animation stops never decides the result.',
          'Only eligible participants are in the pool: deleted people, previous winners (if Prevent duplicate winners is on) and excluded categories are left out.',
          'Every draw is written to Raffle History, so results can be reviewed afterwards.',
        ],
      },
    ],
  },
  {
    id: 'faq',
    title: 'Troubleshooting and FAQ',
    icon: LifeBuoy,
    to: null,
    blocks: [
      {
        list: [
          'Start Drawing is disabled: all prizes are awarded or no eligible participants are left. Add prizes or participants, turn off Prevent duplicate winners, or use Reset event drawing.',
          'My data disappeared: it was probably cleared with the browser’s data, or you are in a different browser, device or private window. Restore your latest backup.',
          'No sound: check the speaker button in the top bar, the volume in Settings → Sound effects, and your device volume. Browsers only play sound after you have clicked or tapped the page once.',
          'Import put names in the wrong columns: add a header row (First Name, Last Name, Ticket, Category, Department) and import again.',
          'A page looks outdated after an update: refresh the page (Ctrl+Shift+R on a computer).',
          'Storage is full: remove large photos or custom sounds, or export a backup and delete old events.',
        ],
      },
    ],
  },
]

/** All searchable text of one section, lower-cased. */
function sectionText(sec) {
  const parts = [sec.title]
  for (const b of sec.blocks) {
    if (b.p) parts.push(b.p)
    if (b.tip) parts.push(b.tip)
    if (b.steps) parts.push(...b.steps)
    if (b.list) parts.push(...b.list)
    if (b.keys) b.keys.forEach(([k, d]) => parts.push(k, d))
  }
  return parts.join(' ').toLowerCase()
}

/** Case-insensitive match at the start of a word ("pin" finds "PIN", not "spinning"). */
function wordRegex(q) {
  const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(/^\w/.test(q) ? `\\b${esc}` : esc, 'i')
}

function Highlight({ text, q }) {
  if (!q) return text
  const match = wordRegex(q).exec(text)
  if (!match) return text
  const i = match.index
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-primary/30 text-fg rounded px-0.5">{text.slice(i, i + q.length)}</mark>
      <Highlight text={text.slice(i + q.length)} q={q} />
    </>
  )
}

function Blocks({ blocks, q }) {
  return blocks.map((b, i) => {
    if (b.p) return <p key={i} className="text-sm leading-relaxed text-fg/90"><Highlight text={b.p} q={q} /></p>
    if (b.tip)
      return (
        <p key={i} className="flex gap-2.5 text-sm rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2.5">
          <Lightbulb size={16} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <span><Highlight text={b.tip} q={q} /></span>
        </p>
      )
    if (b.steps)
      return (
        <ol key={i} className="space-y-2.5">
          {b.steps.map((s, j) => (
            <li key={j} className="flex gap-3 text-sm leading-relaxed">
              <span className="grid place-items-center shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary text-on-primary text-xs font-bold">{j + 1}</span>
              <span className="pt-0.5"><Highlight text={s} q={q} /></span>
            </li>
          ))}
        </ol>
      )
    if (b.list)
      return (
        <ul key={i} className="space-y-2">
          {b.list.map((s, j) => (
            <li key={j} className="flex gap-2.5 text-sm leading-relaxed">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
              <span><Highlight text={s} q={q} /></span>
            </li>
          ))}
        </ul>
      )
    if (b.keys)
      return (
        <dl key={i} className="grid sm:grid-cols-2 gap-2">
          {b.keys.map(([k, d]) => (
            <div key={k} className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              <dt><kbd className="font-mono text-xs rounded-md border border-line bg-bg px-2 py-1 whitespace-nowrap">{k}</kbd></dt>
              <dd className="text-fg/90"><Highlight text={d} q={q} /></dd>
            </div>
          ))}
        </dl>
      )
    return null
  })
}

/** Searchable, printable user manual shown in Settings → User Manual. */
export default function UserManual() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(() => new Set(['quick-start']))
  const q = query.trim().toLowerCase()

  const texts = useMemo(() => Object.fromEntries(MANUAL.map((s) => [s.id, sectionText(s)])), [])
  const visible = q ? MANUAL.filter((s) => wordRegex(q).test(texts[s.id])) : MANUAL
  const allOpen = visible.every((s) => open.has(s.id))

  function toggle(id) {
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function jumpTo(id) {
    setOpen((prev) => new Set(prev).add(id))
    setTimeout(() => document.getElementById(`manual-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  /** Expand every topic, then print just the manual (see body.rr-print-manual in index.css). */
  function printManual() {
    setQuery('')
    setOpen(new Set(MANUAL.map((s) => s.id)))
    const done = () => {
      document.body.classList.remove('rr-print-manual')
      window.removeEventListener('afterprint', done)
    }
    window.addEventListener('afterprint', done)
    setTimeout(() => {
      document.body.classList.add('rr-print-manual')
      window.print()
    }, 350)
  }

  function go(to) {
    const [path, hash] = to.split('#')
    navigate(path, hash ? { state: { section: hash } } : undefined)
  }

  return (
    <div className="space-y-5" id="user-manual">
      <div className="rr-card rr-card-gold p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold theme-text flex items-center gap-2.5">
              <BookOpen size={22} className="text-primary shrink-0" /> User Manual
            </h2>
            <p className="text-sm text-muted mt-1">How to set up and run a raffle, step by step. Search, or open any topic below.</p>
          </div>
          <div className="flex gap-2 no-print">
            <button className="rr-btn rr-btn-sm" onClick={() => setOpen(allOpen ? new Set() : new Set(visible.map((s) => s.id)))}>
              {allOpen ? <ChevronsDownUp size={15} /> : <ChevronsUpDown size={15} />} {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
            <button className="rr-btn rr-btn-sm" onClick={printManual}>
              <Printer size={15} /> Print
            </button>
          </div>
        </div>

        <div className="relative mt-4 no-print">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            className="rr-input !pl-10 !pr-10"
            placeholder="Search the manual, e.g. import, PIN, backup, shortcuts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search the user manual"
          />
          {query && (
            <button className="absolute right-1.5 top-1/2 -translate-y-1/2 rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>
        <p className="text-xs text-muted mt-2 no-print" aria-live="polite">
          {q ? `${visible.length} topic${visible.length === 1 ? '' : 's'} match “${query.trim()}”` : `${MANUAL.length} topics`}
        </p>

        {!q && (
          <nav aria-label="Manual topics" className="mt-3 flex gap-2 overflow-x-auto rr-no-scrollbar -mx-1 px-1 pb-1 no-print">
            {MANUAL.map(({ id, title, icon: Icon }) => (
              <button key={id} onClick={() => jumpTo(id)} className="rr-chip whitespace-nowrap shrink-0 hover:!border-primary/50 hover:!text-fg transition min-h-9">
                <Icon size={13} /> {title.split(/[:(]/)[0].trim()}
              </button>
            ))}
          </nav>
        )}
      </div>

      {visible.length === 0 && (
        <div className="rr-card p-8 text-center">
          <p className="text-muted">No topics match “{query.trim()}”.</p>
          <button className="rr-btn rr-btn-sm mt-3" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      )}

      <div className="space-y-3">
        {visible.map((sec) => {
          const isOpen = q ? true : open.has(sec.id)
          const Icon = sec.icon
          return (
            <section key={sec.id} id={`manual-${sec.id}`} className="rr-card overflow-hidden scroll-mt-24 break-inside-avoid">
              <h3>
                <button
                  className="w-full flex items-center gap-3 px-4 sm:px-5 py-4 text-left hover:bg-surface-2/60 transition min-h-14"
                  aria-expanded={isOpen}
                  aria-controls={`manual-body-${sec.id}`}
                  onClick={() => toggle(sec.id)}
                  disabled={!!q}
                >
                  <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary/15 text-primary shrink-0">
                    <Icon size={18} />
                  </span>
                  <span className="font-semibold flex-1 min-w-0">
                    <Highlight text={sec.title} q={q} />
                  </span>
                  {!q && <ChevronDown size={18} className={`text-muted shrink-0 transition-transform no-print ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />}
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="body"
                    id={`manual-body-${sec.id}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 sm:px-5 pb-5 pt-1 space-y-3.5 sm:pl-[4.25rem]">
                      <Blocks blocks={sec.blocks} q={q} />
                      {sec.to && (
                        <button className="rr-btn rr-btn-sm rr-btn-primary no-print" onClick={() => go(sec.to)}>
                          {sec.goLabel} <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )
        })}
      </div>

    </div>
  )
}
