import { Link } from 'react-router-dom'
import { Info, ShieldCheck, HardDrive, Dices, Keyboard, Rocket } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import Logo from '../components/Logo.jsx'

const SHORTCUTS = [
  ['Space / Enter', 'Start drawing (Raffle page & presentation) · continue after a reveal'],
  ['F', 'Toggle full screen (presentation)'],
  ['M', 'Mute / unmute (presentation)'],
  ['W', 'Show the welcome screen (presentation)'],
  ['Esc', 'Leave full screen · close dialogs'],
  ['Q', 'Exit presentation mode'],
]

export default function About() {
  return (
    <div className="space-y-6">
      <PageHeader title="About" subtitle="Raffle Roulette — Spin • Draw • Win" icon={Info} />
      <section className="rr-card rr-card-gold p-8 flex flex-col sm:flex-row gap-8 items-center">
        <Logo size={96} />
        <p className="text-muted max-w-2xl">
          A universal raffle platform for Christmas parties, New Year celebrations, birthdays, weddings, company and school events, reunions and anything else you celebrate. It runs entirely in your browser — no database, no server, no account.
        </p>
      </section>
      <div className="grid md:grid-cols-2 gap-6">
        <section className="rr-card p-6">
          <h2 className="font-display font-semibold flex items-center gap-2 mb-3">
            <Dices size={18} className="text-primary" /> Fair random selection
          </h2>
          <p className="text-sm text-muted">
            Winners are chosen with the browser’s <b>Web Crypto API</b> (<code>crypto.getRandomValues</code>) using unbiased rejection sampling. The winner is decided <b>before</b> any animation starts; the drum, wheel, slots and boxes only visualise that result and never decide it.
          </p>
        </section>
        <section className="rr-card p-6">
          <h2 className="font-display font-semibold flex items-center gap-2 mb-3">
            <HardDrive size={18} className="text-primary" /> Your data stays local
          </h2>
          <p className="text-sm text-muted">
            Events, participants, prizes, winners and settings are saved in LocalStorage; images and custom sounds in IndexedDB. Your raffle data is never uploaded; if you accept, the site only counts anonymous page visits (Vercel Web Analytics, no cookies). Data is specific to this browser and device and can be lost if browser storage is cleared — export backups from Settings.
          </p>
        </section>
        <section className="rr-card p-6">
          <h2 className="font-display font-semibold flex items-center gap-2 mb-3">
            <ShieldCheck size={18} className="text-primary" /> About the admin PIN
          </h2>
          <p className="text-sm text-muted">The optional PIN prevents accidental deletions on a shared screen. It is stored as a hash in this browser and is not server-side authentication.</p>
        </section>
        <section className="rr-card p-6">
          <h2 className="font-display font-semibold flex items-center gap-2 mb-3">
            <Rocket size={18} className="text-primary" /> Roadmap
          </h2>
          <p className="text-sm text-muted">QR codes are generated offline today. A hosted public registration link, multi-device sync and remote control would need a backend and are future features.</p>
        </section>
      </div>
      <section className="rr-card p-6">
        <h2 className="font-display font-semibold flex items-center gap-2 mb-3">
          <Keyboard size={18} className="text-primary" /> Keyboard shortcuts
        </h2>
        <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
          {SHORTCUTS.map(([k, v]) => (
            <div key={k} className="flex gap-3">
              <dt>
                <kbd className="rr-chip font-mono">{k}</kbd>
              </dt>
              <dd className="text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="text-center text-xs text-muted">
        Version 1.0.0 · Built with React, Vite, Tailwind CSS, Framer Motion and Three.js ·{' '}
        <Link to="/privacy" className="underline hover:text-fg">
          Privacy Policy
        </Link>{' '}
        ·{' '}
        <Link to="/terms" className="underline hover:text-fg">
          Terms of Use
        </Link>
      </p>
    </div>
  )
}
