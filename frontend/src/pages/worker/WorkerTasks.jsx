import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { CheckCircle, CheckCircle2, ImagePlus, X, FileText, ClipboardCheck, SearchX } from 'lucide-react'
import ComplaintModal from '../../components/shared/ComplaintModal'
import { validateImageFile } from '../../lib/imageValidation'
import ComplaintCard from '../../components/shared/ComplaintCard'
import ComplaintFilters from '../../components/shared/ComplaintFilters'
import PageHeader from '../../components/ui/PageHeader'
import EmptyState from '../../components/ui/EmptyState'
import Spinner from '../../components/ui/Spinner'
import { ComplaintCardSkeleton } from '../../components/ui/Skeleton'

// Resolution proof modal
function ResolveModal({ task, onClose, onResolved }) {
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

    const handleImageChange = (e) => {
      const file = e.target.files[0]
      if (!file) return

      const problem = validateImageFile(file)
      if (problem) {
        setError(problem)
        e.target.value = ''
        return
      }

      setError('')
      setImage(file)
      setImagePreview(URL.createObjectURL(file))
    }

  const handleSubmit = async () => {
    if (!image) {
      setError('Please upload a resolution proof image.')
      return
    }

    setError('')
    setLoading(true)

    await supabase.auth.getUser()

    // Upload proof image
    const fileExt = image.name.split('.').pop()
    const fileName = `resolution/${task.id}/${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('complaint-images')
      .upload(fileName, image)

    if (uploadError) {
      setError(uploadError.message)
      setLoading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from('complaint-images')
      .getPublicUrl(fileName)

    // Update complaint
    const { error: updateError } = await supabase
      .from('complaints')
      .update({
        status: 'resolved',
        resolution_proof_url: publicUrl,
        resolution_notes: notes.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', task.id)

    setLoading(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    onResolved(task.id, publicUrl, notes.trim())
    onClose()
  }

  return (
    <div
      onClick={handleBackdrop}
      className="fixed inset-0 bg-brand-dark/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-white w-full sm:max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] overflow-y-auto scrollbar-hide rounded-2xl shadow-pop animate-sheet-up"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-gray-100 flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-base font-bold text-brand-dark">Mark as resolved</h2>
            <p className="text-xs text-gray-500 mt-0.5">Upload a photo showing the issue has been fixed</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 -mr-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100">
            <X size={16} />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-5 space-y-5">

          {/* Proof image */}
          <div>
            <p className="label mb-2">
              <ImagePlus size={14} className="text-brand" />
              Proof photo <span className="text-danger">*</span>
            </p>

            {!imagePreview ? (
              <label
                htmlFor="proof-input"
                className="group block border-2 border-dashed border-gray-300 rounded-xl px-4 py-8 text-center bg-gray-50/60 hover:border-brand-accent hover:bg-brand-surface/60 transition-colors cursor-pointer"
              >
                <span className="w-11 h-11 mx-auto mb-2 rounded-2xl bg-white shadow-card text-brand flex items-center justify-center group-hover:scale-105 transition-transform">
                  <ImagePlus size={20} />
                </span>
                <p className="text-sm font-semibold text-brand">
                  <span className="sm:hidden">Tap to take or choose a photo</span>
                  <span className="hidden sm:inline">Click to choose a photo</span>
                </p>
                <input
                  id="proof-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="relative overflow-hidden rounded-xl">
                <img src={imagePreview} alt="Proof" className="w-full h-48 object-cover" />
                <button
                  onClick={() => { setImage(null); setImagePreview(null) }}
                  className="absolute top-2 right-2 btn bg-white/95 text-gray-700 hover:text-danger px-3 py-1.5 text-xs"
                >
                  <X size={12} />
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <p className="label mb-2">
              <FileText size={14} className="text-brand" />
              Notes <span className="text-xs text-gray-400 font-normal">(optional)</span>
            </p>
            <textarea
              rows={3}
              placeholder="What was done to fix the issue?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input resize-none"
            />
          </div>

          {error && <p className="alert-error">{error}</p>}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-gray-100 flex flex-col-reverse sm:flex-row gap-2">
          <button onClick={onClose} className="btn btn-secondary sm:flex-1">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="btn bg-success text-white hover:bg-emerald-700 sm:flex-1"
          >
            {loading ? <Spinner size="sm" className="border-white border-t-transparent" /> : <CheckCircle size={14} />}
            {loading ? 'Submitting...' : 'Submit resolution'}
          </button>
        </div>

      </div>
    </div>
  )
}

export default function WorkerTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [resolvingTask, setResolvingTask] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchTasks = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      const { data } = await supabase
        .from('complaints')
        .select('id, description, status, priority, address, latitude, longitude, image_url, department, created_at, resolution_proof_url, resolution_notes, issue_type, hazard_level, detection_confidence, box_x1, box_y1, box_x2, box_y2')
        .eq('assigned_worker_id', user.id)
        .order('created_at', { ascending: false })

      if (data) setTasks(data)
      setLoading(false)
    }

    fetchTasks()
  }, [])

  const handleResolved = (taskId, proofUrl, notes) => {
    setTasks(prev =>
      prev.map(t => t.id === taskId
        ? { ...t, status: 'resolved', resolution_proof_url: proofUrl, resolution_notes: notes }
        : t
      )
    )
  }

  const filtered = tasks
    .filter(t => filter === 'all' ? true : t.status === filter)
    .filter(t => {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return t.description?.toLowerCase().includes(q) || t.address?.toLowerCase().includes(q)
    })

  const isFiltering = filter !== 'all' || search.trim()

  return (
    <div>

      <PageHeader title="My Tasks" subtitle="Complaints assigned to you. Mark them resolved with a proof photo." />

      <ComplaintFilters
        search={search}
        onSearch={setSearch}
        filter={filter}
        onFilter={setFilter}
        complaints={tasks}
        loading={loading}
        tabs={['all', 'in_progress', 'resolved']}
      />

      <div className="space-y-3">
        {loading ? (
          <ComplaintCardSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <div className="card">
            {isFiltering ? (
              <EmptyState
                icon={SearchX}
                title="Nothing matches"
                message="Try a different search or status filter."
                action={<button className="btn btn-secondary" onClick={() => { setFilter('all'); setSearch('') }}>Clear filters</button>}
              />
            ) : (
              <EmptyState icon={ClipboardCheck} title="No tasks yet" message="When an officer assigns you a complaint, it will show up here." />
            )}
          </div>
        ) : (
          filtered.map(task => (
            <ComplaintCard
              key={task.id}
              complaint={task}
              onClick={() => setSelectedComplaint(task)}
              footer={
                task.status !== 'resolved' ? (
                  <button
                    onClick={() => setResolvingTask(task)}
                    className="btn bg-success text-white hover:bg-emerald-700 w-full sm:w-auto py-2"
                  >
                    <CheckCircle size={14} />
                    Mark resolved
                  </button>
                ) : task.resolution_proof_url ? (
                  <span className="text-xs font-medium text-success flex items-center gap-1 py-1">
                    <CheckCircle size={13} />
                    Proof uploaded
                  </span>
                ) : null
              }
            />
          ))
        )}
      </div>

      {/* Complaint detail modal */}
      {selectedComplaint && (
        <ComplaintModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}

      {/* Resolve modal */}
      {resolvingTask && (
        <ResolveModal
          task={resolvingTask}
          onClose={() => setResolvingTask(null)}
          onResolved={handleResolved}
        />
      )}

    </div>
  )
}