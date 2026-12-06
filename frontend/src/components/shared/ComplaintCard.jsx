import { MapPin, Clock, ImageOff, ChevronRight } from 'lucide-react'
import { PriorityBadge, StatusBadge } from '../ui/Badges'
import { priorityMeta, issueLabel, timeAgo, formatDate } from '../../lib/complaintMeta'

// One complaint in a list. The coloured left edge shows the priority.
// Badges sit under the text so the row works at phone width.
// `extra` adds role-specific badges after status and priority.
// `footer` renders actions (e.g. "Mark resolved") in a strip below, outside the clickable area.
export default function ComplaintCard({ complaint, onClick, compact = false, extra, footer }) {
  const edge = priorityMeta(complaint.priority).edge
  const hasIssue = complaint.issue_type && complaint.issue_type !== 'unknown'
  const thumb = compact ? 'w-14 h-14' : 'w-16 h-16 sm:w-20 sm:h-20'

  return (
    <div className="group relative card overflow-hidden transition-all duration-200 hover:border-brand-light hover:shadow-card-hover">
      <span className={`absolute left-0 inset-y-0 w-1 ${edge}`} aria-hidden="true" />

      <button
        type="button"
        onClick={onClick}
        className="w-full text-left flex gap-3 sm:gap-4 p-3 sm:p-4 pl-4 sm:pl-5 cursor-pointer focus-visible:outline-none focus-visible:bg-brand-surface/50"
      >
        {complaint.image_url ? (
          <img
            src={complaint.image_url}
            alt=""
            loading="lazy"
            className={`${thumb} object-cover rounded-lg shrink-0 bg-gray-100`}
          />
        ) : (
          <div className={`${thumb} rounded-lg shrink-0 bg-gray-100 text-gray-300 flex items-center justify-center`}>
            <ImageOff size={18} />
          </div>
        )}

        <div className="flex-1 min-w-0">
          {hasIssue && (
            <p className="eyebrow text-brand mb-0.5">{issueLabel(complaint.issue_type)}</p>
          )}
          <p className={`text-sm font-medium text-gray-800 ${compact ? 'truncate' : 'line-clamp-2'}`}>
            {complaint.description || 'Voice message / no written description'}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-400 mt-1">
            <span className="flex items-center gap-1 min-w-0 max-w-full">
              <MapPin size={11} className="shrink-0" />
              <span className="truncate">{complaint.address || 'No location'}</span>
            </span>
            <span className="flex items-center gap-1 shrink-0" title={formatDate(complaint.created_at)}>
              <Clock size={11} />
              {timeAgo(complaint.created_at)}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            {extra}
          </div>
        </div>

        <ChevronRight
          size={16}
          className="self-center text-gray-300 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-brand hidden sm:block"
        />
      </button>

      {footer && (
        <div className="border-t border-gray-100 bg-gray-50/60 pl-4 sm:pl-5 pr-3 sm:pr-4 py-2.5 flex items-center justify-end gap-2">
          {footer}
        </div>
      )}
    </div>
  )
}
