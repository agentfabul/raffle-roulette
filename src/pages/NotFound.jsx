import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import EmptyState from '../components/ui/EmptyState.jsx'

export default function NotFound() {
  return (
    <div className="rr-card">
      <EmptyState icon={Compass} title="Page not found" text="That page doesn’t exist." action={<Link to="/" className="rr-btn rr-btn-primary">Back to dashboard</Link>} />
    </div>
  )
}
