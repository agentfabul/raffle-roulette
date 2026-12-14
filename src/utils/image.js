/** Browser-side file validation and image compression. */

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
export const AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4']

export const LIMITS = {
  image: 8 * 1024 * 1024, // raw upload limit before compression
  audio: 3 * 1024 * 1024,
}

export function formatBytes(n) {
  if (!n && n !== 0) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export function validateFile(file, kind = 'image') {
  const types = kind === 'audio' ? AUDIO_TYPES : IMAGE_TYPES
  if (!file) return 'No file selected.'
  if (!types.includes(file.type)) {
    return kind === 'audio'
      ? 'Unsupported audio type. Use MP3, WAV, OGG, AAC or WebM.'
      : 'Unsupported image type. Use PNG, JPG, WebP, GIF or SVG.'
  }
  if (file.size > LIMITS[kind]) return `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(LIMITS[kind])}.`
  return null
}

export function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read image'))
    img.src = src
  })
}

/**
 * Downscale and re-encode an image so it fits comfortably in IndexedDB.
 * SVG and GIF are kept as-is (to keep vectors crisp / animations alive).
 */
export async function compressImage(file, { maxSize = 1024, quality = 0.85 } = {}) {
  const dataUrl = await readAsDataURL(file)
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return dataUrl
  const img = await loadImage(dataUrl)
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, w, h)
  const type = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
  const out = canvas.toDataURL(type, quality)
  // Keep the original if re-encoding somehow made it bigger.
  return out.length < dataUrl.length ? out : dataUrl
}
