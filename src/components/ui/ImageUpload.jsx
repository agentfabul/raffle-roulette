import { useRef, useState } from 'react'
import { ImagePlus, RefreshCw, Trash2, Loader2 } from 'lucide-react'
import { useMedia } from '../../hooks/useMedia.js'
import { compressImage, validateFile } from '../../utils/image.js'
import { putMedia, deleteMedia } from '../../utils/storage.js'
import { uid } from '../../utils/randomPicker.js'
import { toastError } from '../../utils/notify.js'

/**
 * Local image upload with preview / replace / delete.
 * The image is validated, compressed and stored in IndexedDB; only its id is kept in state.
 * Inside cancellable forms pass autoDelete={false} and let useMediaSession clean up.
 */
export default function ImageUpload({ value, onChange, label = 'Image', maxSize = 1024, aspect = 'aspect-video', round = false, hint, autoDelete = true }) {
  const inputRef = useRef(null)
  const url = useMedia(value)
  const [busy, setBusy] = useState(false)

  async function handle(file) {
    const err = validateFile(file, 'image')
    if (err) return toastError(err)
    setBusy(true)
    try {
      const data = await compressImage(file, { maxSize })
      const id = uid('m_')
      await putMedia(id, data)
      if (value && autoDelete) deleteMedia(value).catch(() => {})
      onChange(id)
    } catch (e) {
      toastError(e.message || 'Could not process image')
    } finally {
      setBusy(false)
    }
  }

  function remove() {
    if (value && autoDelete) deleteMedia(value).catch(() => {})
    onChange(null)
  }

  return (
    <div>
      {label && <span className="rr-label">{label}</span>}
      <div
        className={`relative ${round ? 'w-28 h-28 rounded-full' : `${aspect} w-full rounded-2xl`} overflow-hidden border border-dashed border-line bg-surface grid place-items-center group`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const f = e.dataTransfer.files?.[0]
          if (f) handle(f)
        }}
      >
        {busy ? (
          <Loader2 className="animate-spin text-primary" />
        ) : url ? (
          <img src={url} alt={`${label} preview`} className="w-full h-full object-cover" />
        ) : (
          <button type="button" onClick={() => inputRef.current?.click()} className="flex flex-col items-center gap-1 text-muted text-xs p-3 w-full h-full justify-center hover:text-fg">
            <ImagePlus size={22} />
            <span>Click or drop image</span>
          </button>
        )}
        {url && !busy && (
          <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition flex items-center justify-center gap-2">
            <button type="button" className="rr-btn rr-btn-sm" onClick={() => inputRef.current?.click()} aria-label={`Replace ${label}`}>
              <RefreshCw size={14} /> Replace
            </button>
            <button type="button" className="rr-btn rr-btn-sm rr-btn-danger" onClick={remove} aria-label={`Delete ${label}`}>
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
      <p className="text-[11px] text-muted mt-1">{hint || 'PNG, JPG, WebP, GIF or SVG · max 8 MB · compressed and stored locally'}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) handle(f)
        }}
      />
    </div>
  )
}
