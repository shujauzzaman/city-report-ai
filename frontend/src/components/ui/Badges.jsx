import { priorityMeta, statusMeta } from '../../lib/complaintMeta'

export function PriorityBadge({ priority, className = '' }) {
  const m = priorityMeta(priority)
  return <span className={`badge ${m.badge} ${className}`}>{m.label}</span>
}

export function StatusBadge({ status, className = '' }) {
  const m = statusMeta(status)
  return (
    <span className={`badge ${m.badge} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  )
}
