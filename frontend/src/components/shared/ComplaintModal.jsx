import { useEffect, useState, useRef } from 'react'
import { MapPin, Calendar, Clock, Building2, Cpu, Mic, X, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { PriorityBadge, StatusBadge } from '../ui/Badges'
import StatusTimeline from './StatusTimeline'
import { HAZARD, issueLabel, formatDate, formatTime } from '../../lib/complaintMeta'

// Small labelled section inside the modal
function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <p className="eyebrow text-gray-400 mb-1">{label}</p>
      <div className="flex items-start gap-2">
        {Icon && <Icon size={14} className="text-brand mt-0.5 shrink-0" />}
        <div className="text-sm text-gray-700 min-w-0">{children}</div>
      </div>
    </div>
  )
}

export default function ComplaintModal({ complaint, onClose, actions }) {
  const [imgSize, setImgSize] = useState(null)
  const [loaded, setLoaded] = useState({ id: null, data: null })
  const imgRef = useRef(null)

  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  // Stop the page behind the modal from scrolling
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  // Voice message: loaded here so every role that opens a complaint gets it
  useEffect(() => {
    let cancelled = false

    supabase
      .from('complaints')
      .select('voice_url, voice_duration')
      .eq('id', complaint.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setLoaded({ id: complaint.id, data })
      })

    return () => { cancelled = true }
  }, [complaint.id])

  // Where the location came from: separate query so a missing column never breaks the voice load
  const [source, setSource] = useState({ id: null, value: null })
  useEffect(() => {
    let cancelled = false

    supabase
      .from('complaints')
      .select('location_source')
      .eq('id', complaint.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setSource({ id: complaint.id, value: data.location_source })
      })

    return () => { cancelled = true }
  }, [complaint.id])

  // Ignore data that belongs to a previously opened complaint
  const voiceUrl = loaded.id === complaint.id ? loaded.data?.voice_url : null
  const locationSource = complaint.location_source ??
    (source.id === complaint.id ? source.value : null)

  const handleImageLoad = () => {
    if (imgRef.current) {
      setImgSize({
        displayedWidth: imgRef.current.clientWidth,
        displayedHeight: imgRef.current.clientHeight,
        naturalWidth: imgRef.current.naturalWidth,
        naturalHeight: imgRef.current.naturalHeight,
      })
    }
  }

  const hasBox =
    complaint.box_x1 != null && complaint.box_y1 != null &&
    complaint.box_x2 != null && complaint.box_y2 != null

  const hasDetection = complaint.issue_type && complaint.issue_type !== 'unknown'

  return (
    <div
      onClick={handleBackdrop}
      className="fixed inset-0 bg-brand-dark/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4"
    >
      {/* Floating card near the bottom on phones (thumb reach), centred dialog from sm up */}
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-white w-full sm:max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] overflow-y-auto scrollbar-hide rounded-2xl shadow-pop animate-sheet-up"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-white/90 backdrop-blur text-gray-600 hover:text-gray-900 shadow-card flex items-center justify-center"
        >
          <X size={16} />
        </button>

        {/* Grab handle (phones) */}
        <div className="sm:hidden absolute top-2 left-1/2 -translate-x-1/2 z-20 w-10 h-1 rounded-full bg-white/80 shadow" aria-hidden="true" />

        {/* Image with the detected issue outlined */}
        {complaint.image_url && (
          <div className="relative w-full h-56 sm:h-64 overflow-hidden bg-gray-100">
            <img
              ref={imgRef}
              src={complaint.image_url}
              alt="Complaint"
              onLoad={handleImageLoad}
              className="w-full h-full object-cover"
            />
            {hasBox && imgSize && (() => {
              // object-cover crops the image to fill the box, so scale like it does
              const scale = Math.max(
                imgSize.displayedWidth / imgSize.naturalWidth,
                imgSize.displayedHeight / imgSize.naturalHeight
              )
              const offsetX = (imgSize.naturalWidth * scale - imgSize.displayedWidth) / 2
              const offsetY = (imgSize.naturalHeight * scale - imgSize.displayedHeight) / 2

              // Keep the box inside the visible image so its border and label clear the rounded corners
              const M = 10
              const left = Math.max(M, complaint.box_x1 * scale - offsetX)
              const top = Math.max(M, complaint.box_y1 * scale - offsetY)
              const right = Math.min(imgSize.displayedWidth - M, complaint.box_x2 * scale - offsetX)
              const bottom = Math.min(imgSize.displayedHeight - M, complaint.box_y2 * scale - offsetY)

              if (right <= left || bottom <= top) return null   // box is entirely in the cropped-off part

              return (
                <div
                  className="absolute border-2 border-brand-accent bg-brand-accent/20 rounded-sm pointer-events-none"
                  style={{
                    left: `${left}px`,
                    top: `${top}px`,
                    width: `${right - left}px`,
                    height: `${bottom - top}px`,
                    boxShadow: '0 0 0 1px rgba(255,255,255,0.85), inset 0 0 0 1px rgba(0,0,0,0.25)',
                  }}
                >
                  <span className="absolute left-0 top-0 bg-brand-accent text-white text-[10px] font-medium px-1.5 py-0.5 rounded-br-sm whitespace-nowrap">
                    {issueLabel(complaint.issue_type)}{' '}
                    {Math.round((complaint.detection_confidence || 0) * 100)}%
                  </span>
                </div>
              )
            })()}
          </div>
        )}

        {/* Content */}
        <div className="px-5 sm:px-6 py-5 space-y-5">

          {/* Title + badges */}
          <div className={complaint.image_url ? '' : 'pr-10'}>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
            </div>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {hasDetection ? issueLabel(complaint.issue_type) : 'Complaint details'}
            </h2>
          </div>

          {/* Progress */}
          <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-4">
            <StatusTimeline status={complaint.status} />
          </div>

          {/* AI Detection */}
          {hasDetection && (
            <div className="bg-brand-surface border border-brand-light rounded-xl px-4 py-3">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Cpu size={13} className="text-brand" />
                <p className="eyebrow text-brand">AI Detection</p>
              </div>
              <div className="flex items-center justify-between flex-wrap gap-1.5">
                <p className="text-sm text-gray-800 font-medium">{issueLabel(complaint.issue_type)}</p>
                <div className="flex items-center gap-1.5">
                  {complaint.hazard_level && (
                    <span className={`badge ${HAZARD[complaint.hazard_level] || HAZARD.Medium}`}>
                      {complaint.hazard_level} Hazard
                    </span>
                  )}
                  {complaint.detection_confidence != null && (
                    <span className="text-xs text-gray-500">
                      {Math.round(complaint.detection_confidence * 100)}% confidence
                    </span>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5">
                The hazard level is only a suggestion. The officer sets the priority.
              </p>
            </div>
          )}

          {/* AI could not identify the issue */}
          {complaint.issue_type === 'unknown' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex gap-2.5">
              <AlertTriangle size={15} className="text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="eyebrow text-amber-700 mb-0.5">AI Detection</p>
                <p className="text-sm text-amber-800">
                  The AI could not identify this issue. An officer will review it.
                </p>
              </div>
            </div>
          )}

          <Field label="Description">
            <p className="leading-relaxed">
              {complaint.description ||
                (voiceUrl ? 'No written description. Please listen to the voice message below.' : 'No description provided.')}
            </p>
          </Field>

          {voiceUrl && (
            <Field label="Voice description" icon={Mic}>
              <audio controls preload="metadata" src={voiceUrl} className="w-full h-9" />
            </Field>
          )}

          <Field label="Location" icon={MapPin}>
            <p>{complaint.address || 'No location provided.'}</p>
            {complaint.latitude && complaint.longitude && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400 mt-1">
                GPS: {complaint.latitude.toFixed(5)}, {complaint.longitude.toFixed(5)}
                {locationSource === 'photo' && (
                  <span className="badge bg-brand-surface text-brand">Location from photo</span>
                )}
              </p>
            )}
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {complaint.department && (
              <Field label="Department" icon={Building2}>{complaint.department}</Field>
            )}
            <Field label="Submitted" icon={Calendar}>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {formatDate(complaint.created_at, { year: 'numeric', month: 'long', day: 'numeric' })}
                <span className="inline-flex items-center gap-1 text-gray-500">
                  <Clock size={12} className="text-brand" />
                  {formatTime(complaint.created_at)}
                </span>
              </span>
            </Field>
          </div>

          {/* Resolution proof: shown once resolved */}
          {complaint.resolution_proof_url && (
            <div>
              <p className="eyebrow text-gray-400 mb-2">Resolution evidence</p>
              <div className="grid grid-cols-2 gap-2">
                {[['Before', complaint.image_url], ['After', complaint.resolution_proof_url]].map(([label, src]) => (
                  <figure key={label} className="relative">
                    <img src={src} alt={label} className="w-full h-32 object-cover rounded-lg" />
                    <figcaption className="absolute top-1.5 left-1.5 badge bg-white/90 text-gray-700 shadow-card">{label}</figcaption>
                  </figure>
                ))}
              </div>
              {complaint.resolution_notes && (
                <p className="text-sm text-gray-600 mt-2 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                  {complaint.resolution_notes}
                </p>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-gray-100 bg-white flex flex-col gap-3">
          {actions && actions}
          <button onClick={onClose} className="btn btn-secondary w-full">
            Close
          </button>
        </div>

      </div>
    </div>
  )
}
