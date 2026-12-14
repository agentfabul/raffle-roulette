import { useMedia } from '../../hooks/useMedia.js'
import { initials } from '../../utils/participants.js'

export default function Avatar({ person, photoId, size = 36, className = '' }) {
  const url = useMedia(photoId ?? person?.photoId)
  const style = { width: size, height: size, fontSize: size * 0.38 }
  if (url) return <img src={url} alt="" style={style} className={`rounded-full object-cover border border-line shrink-0 ${className}`} />
  return (
    <span
      style={style}
      aria-hidden="true"
      className={`grid place-items-center rounded-full font-bold shrink-0 bg-gradient-to-br from-primary/80 to-secondary/80 text-white ${className}`}
    >
      {initials(person) || '?'}
    </span>
  )
}
