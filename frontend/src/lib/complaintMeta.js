// One place for how complaint fields are labelled and coloured, so every
// role's pages show the same badge for the same value.

export const PRIORITY = {
  critical: { label: 'Critical', badge: 'bg-red-100 text-red-700',         edge: 'bg-red-500' },
  high:     { label: 'High',     badge: 'bg-amber-100 text-amber-700',     edge: 'bg-amber-500' },
  medium:   { label: 'Medium',   badge: 'bg-blue-100 text-blue-700',       edge: 'bg-blue-500' },
  low:      { label: 'Low',      badge: 'bg-green-100 text-green-700',     edge: 'bg-green-500' },
}
export const PRIORITY_UNSET = { label: 'Under review', badge: 'bg-gray-100 text-gray-500', edge: 'bg-gray-300' }

export const STATUS = {
  pending:     { label: 'Pending',     badge: 'bg-gray-100 text-gray-600',       dot: 'bg-gray-400' },
  in_progress: { label: 'In Progress', badge: 'bg-amber-100 text-amber-700',     dot: 'bg-amber-500' },
  resolved:    { label: 'Resolved',    badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
}
export const STATUS_ORDER = ['pending', 'in_progress', 'resolved']

// The AI reports hazard levels capitalised
export const HAZARD = {
  Critical: 'bg-red-100 text-red-700',
  High:     'bg-amber-100 text-amber-700',
  Medium:   'bg-blue-100 text-blue-700',
  Low:      'bg-green-100 text-green-700',
}

export const ISSUE_TYPE_LABELS = {
  garbage_pile: 'Garbage Pile',
  cracked_road: 'Cracked Road',
  open_manhole: 'Open Manhole',
  pothole: 'Pothole',
  accident: 'Accident',
  unknown: 'Not Identified',
}

export const priorityMeta = (p) => PRIORITY[p] || PRIORITY_UNSET
export const statusMeta = (s) => STATUS[s] || {
  label: s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') : 'Pending',
  badge: STATUS.pending.badge,
  dot: STATUS.pending.dot,
}
// Types the AI adds later (e.g. road_damage) still read nicely: "Road Damage"
export const issueLabel = (t) =>
  ISSUE_TYPE_LABELS[t] || (t ? t.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : '')

// Supabase returns created_at without a zone; it is stored in UTC.
// Only add the Z when the value has no zone, so both forms parse correctly.
export const toDate = (value) => {
  if (!value) return null
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value)
  return new Date(hasZone ? value : value + 'Z')
}

export const formatDate = (value, opts = { year: 'numeric', month: 'short', day: 'numeric' }) =>
  toDate(value)?.toLocaleDateString('en-US', opts) ?? ''

export const formatTime = (value) =>
  toDate(value)?.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) ?? ''

// "3 days ago" style text for list rows
export const timeAgo = (value) => {
  const d = toDate(value)
  if (!d) return ''
  const s = Math.round((Date.now() - d.getTime()) / 1000)
  if (s < 60) return 'just now'
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [name, secs] of units) {
    const n = Math.floor(s / secs)
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`
  }
  return 'just now'
}
