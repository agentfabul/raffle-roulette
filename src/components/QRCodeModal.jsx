import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download, Info } from 'lucide-react'
import Modal from './ui/Modal.jsx'
import { downloadDataURL, slugify } from '../utils/download.js'
import { formatDate } from '../utils/format.js'

/**
 * QR code generated entirely in the browser.
 * It encodes event information as text, or any link the organiser supplies.
 * A hosted public registration page is a future feature (no backend here).
 */
export default function QRCodeModal({ event, open, onClose }) {
  const [mode, setMode] = useState('info')
  const [link, setLink] = useState('')
  const [url, setUrl] = useState(null)

  const text =
    mode === 'link' && link.trim()
      ? link.trim()
      : event
        ? [`${event.name}`, event.description, `Date: ${formatDate(event.date, { dateStyle: 'full' })}${event.time ? ` ${event.time}` : ''}`, event.location && `Location: ${event.location}`, event.welcomeMessage]
            .filter(Boolean)
            .join('\n')
        : ''

  useEffect(() => {
    if (!open || !text) return
    let alive = true
    QRCode.toDataURL(text, { width: 512, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } })
      .then((d) => alive && setUrl(d))
      .catch(() => alive && setUrl(null))
    return () => {
      alive = false
    }
  }, [open, text])

  if (!event) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Event QR Code"
      size="sm"
      footer={
        <button className="rr-btn rr-btn-primary" disabled={!url} onClick={() => downloadDataURL(url, `${slugify(event.name)}-qr.png`)}>
          <Download size={16} /> Download PNG
        </button>
      }
    >
      <div className="flex gap-2 mb-4" role="tablist" aria-label="QR content">
        <button role="tab" aria-selected={mode === 'info'} className={`rr-btn rr-btn-sm ${mode === 'info' ? '!bg-primary/25 !border-primary/60' : ''}`} onClick={() => setMode('info')}>
          Event info
        </button>
        <button role="tab" aria-selected={mode === 'link'} className={`rr-btn rr-btn-sm ${mode === 'link' ? '!bg-primary/25 !border-primary/60' : ''}`} onClick={() => setMode('link')}>
          Custom link
        </button>
      </div>
      {mode === 'link' && (
        <input className="rr-input mb-4" placeholder="https://your-form-or-page.example" value={link} onChange={(e) => setLink(e.target.value)} aria-label="Link to encode" />
      )}
      <div className="grid place-items-center">
        {url ? <img src={url} alt={`QR code for ${event.name}`} className="w-64 h-64 rounded-2xl bg-white p-2" /> : <div className="w-64 h-64 rounded-2xl bg-surface-2" />}
      </div>
      <p className="text-xs text-muted mt-4 flex gap-2">
        <Info size={14} className="shrink-0 mt-0.5" />
        Generated in your browser. You can encode the event details or a link you host elsewhere (e.g. a sign-up form). A built-in public registration page is a planned future feature.
      </p>
    </Modal>
  )
}
