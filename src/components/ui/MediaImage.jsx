import { useMedia } from '../../hooks/useMedia.js'

export default function MediaImage({ id, alt = '', className = '', fallback = null, ...rest }) {
  const url = useMedia(id)
  if (!url) return fallback
  return <img src={url} alt={alt} className={className} {...rest} />
}
