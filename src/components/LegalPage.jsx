import { Link } from 'react-router-dom'
import { Printer } from 'lucide-react'
import PageHeader from './ui/PageHeader.jsx'
import { LEGAL } from '../config/legal.js'
import { formatDate } from '../utils/format.js'

/** Shared layout for the Terms of Use and Privacy Policy pages. */
export default function LegalPage({ title, icon, intro, sections, other }) {
  const contact = LEGAL.contact
  const contactHref = !contact ? null : /^https?:\/\//i.test(contact) ? contact : /^[^\s@]+@[^\s@]+$/.test(contact) ? `mailto:${contact}` : null
  return (
    <div className="max-w-3xl">
      <PageHeader title={title} subtitle={`Last updated ${formatDate(LEGAL.lastUpdated)}`} icon={icon} />
      <article className="rr-card p-5 sm:p-8 space-y-7">
        <p className="text-sm sm:text-base leading-relaxed">{intro}</p>
        <nav aria-label="Contents" className="rounded-2xl bg-surface-2 p-4 no-print">
          <div className="text-[11px] uppercase tracking-widest text-muted mb-2">Contents</div>
          <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm list-decimal list-inside">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' }) }} className="text-muted hover:text-fg underline-offset-2 hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-24 space-y-2.5">
            <h2 className="font-display text-lg font-semibold">
              {i + 1}. {s.title}
            </h2>
            {s.body.map((b, j) =>
              Array.isArray(b) ? (
                <ul key={j} className="space-y-1.5">
                  {b.map((li, k) => (
                    <li key={k} className="flex gap-2.5 text-sm leading-relaxed text-fg/90">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
                      <span>{li}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p key={j} className="text-sm leading-relaxed text-fg/90">
                  {b}
                </p>
              ),
            )}
          </section>
        ))}
        <section id="contact" className="scroll-mt-24 space-y-2 border-t border-line pt-6">
          <h2 className="font-display text-lg font-semibold">Contact</h2>
          <p className="text-sm text-fg/90">
            {contact ? (
              <>
                Questions about this page: {contactHref ? <a href={contactHref} className="text-primary underline" rel="noopener noreferrer">{contact}</a> : contact}
                {LEGAL.operator ? ` (${LEGAL.operator})` : ''}.
              </>
            ) : (
              'Questions about this page can be sent to the operator of this website.'
            )}
          </p>
        </section>
        <div className="flex flex-wrap gap-2 pt-2 no-print">
          <Link to={other.to} className="rr-btn rr-btn-sm">
            {other.label}
          </Link>
          <button className="rr-btn rr-btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> Print
          </button>
        </div>
      </article>
    </div>
  )
}
