import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { Clock, Building2, Inbox, SearchX } from 'lucide-react'
import ComplaintModal from '../../components/shared/ComplaintModal'
import AssignWorker from '../../components/officer/AssignWorker'
import MoveDepartment from '../../components/officer/MoveDepartment'
import SetPriority from '../../components/officer/SetPriority'
import ComplaintCard from '../../components/shared/ComplaintCard'
import ComplaintFilters from '../../components/shared/ComplaintFilters'
import PageHeader from '../../components/ui/PageHeader'
import EmptyState from '../../components/ui/EmptyState'
import { ComplaintCardSkeleton } from '../../components/ui/Skeleton'
import { toDate } from '../../lib/complaintMeta'

// An unreviewed complaint gets a "Waiting" flag after this many days (changes nothing by itself)
const REVIEW_ALERT_DAYS = 2

const priorityRank = { critical: 0, high: 1, medium: 2, low: 3 }

// Complaints still waiting for a priority first, then Critical down to Low.
// Within the same level, the oldest complaint comes first.
const sortComplaints = (list) =>
  [...list].sort((a, b) => {
    const rankA = a.priority ? (priorityRank[a.priority] ?? 2) : -1
    const rankB = b.priority ? (priorityRank[b.priority] ?? 2) : -1
    if (rankA !== rankB) return rankA - rankB
    return String(a.created_at).localeCompare(String(b.created_at))
  })

const waitingDays = (c) =>
  Math.floor((Date.now() - toDate(c.created_at).getTime()) / (1000 * 60 * 60 * 24))

export default function OfficerComplaints() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [department, setDepartment] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchComplaints = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      const { data: profile } = await supabase
        .from('profiles')
        .select('department')
        .eq('id', user.id)
        .single()

      if (!profile?.department) {
        setLoading(false)
        return
      }

      setDepartment(profile.department)

      const { data } = await supabase
        .from('complaints')
        .select('id, description, status, priority, address, latitude, longitude, image_url, department, created_at, assigned_worker_id, resolution_proof_url, resolution_notes, issue_type, hazard_level, detection_confidence, box_x1, box_y1, box_x2, box_y2')
        .eq('department', profile.department)
        .order('created_at', { ascending: false })

      if (data) setComplaints(data)
      setLoading(false)
    }

    fetchComplaints()
  }, [])

  const filtered = useMemo(() => {
    return sortComplaints(complaints)
      .filter(c => filter === 'all' ? true : c.status === filter)
      .filter(c => {
        if (!search.trim()) return true
        const q = search.toLowerCase()
        return (
          c.description?.toLowerCase().includes(q) ||
          c.address?.toLowerCase().includes(q)
        )
      })
  }, [complaints, filter, search])

  const isFiltering = filter !== 'all' || search.trim()

  // Officer-only flags shown next to status and priority
  const flags = (c) => (
    <>
      {!c.priority && c.status !== 'resolved' && waitingDays(c) >= REVIEW_ALERT_DAYS && (
        <span className="badge bg-amber-50 text-amber-700 border border-amber-200">
          <Clock size={10} />
          Waiting {waitingDays(c)} days
        </span>
      )}
      {c.issue_type === 'unknown' && (
        <span className="badge bg-amber-50 text-amber-700 border border-amber-200">Needs review</span>
      )}
    </>
  )

  return (
    <div>
      <PageHeader
        title="Complaints"
        subtitle={
          <span className="inline-flex items-center gap-2 flex-wrap">
            Department
            <span className="badge bg-white text-brand border border-brand-light">
              <Building2 size={11} />
              {department || '—'}
            </span>
            <span className="text-gray-400">· unreviewed first, then by priority</span>
          </span>
        }
      />

      <ComplaintFilters
        search={search}
        onSearch={setSearch}
        filter={filter}
        onFilter={setFilter}
        complaints={complaints}
        loading={loading}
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
              <EmptyState icon={Inbox} title="No complaints yet" message="New complaints for your department will appear here." />
            )}
          </div>
        ) : (
          filtered.map(complaint => (
            <ComplaintCard
              key={complaint.id}
              complaint={complaint}
              onClick={() => setSelectedComplaint(complaint)}
              extra={flags(complaint)}
            />
          ))
        )}
      </div>

      {selectedComplaint && (
        <ComplaintModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
          actions={
            <>
              <SetPriority
                complaint={selectedComplaint}
                onSaved={(priority) => {
                  setComplaints(prev =>
                    prev.map(c => c.id === selectedComplaint.id ? { ...c, priority } : c)
                  )
                  setSelectedComplaint(prev => ({ ...prev, priority }))
                }}
              />
              <AssignWorker
                complaint={selectedComplaint}
                onAssigned={() => {
                  setComplaints(prev =>
                    prev.map(c =>
                      c.id === selectedComplaint.id
                        ? { ...c, status: 'in_progress', assigned_worker_id: true }
                        : c
                    )
                  )
                  setSelectedComplaint(null)
                }}
              />
              <MoveDepartment
                complaint={selectedComplaint}
                onMoved={() => {
                  // It now belongs to another department, so it leaves this officer's list
                  setComplaints(prev => prev.filter(c => c.id !== selectedComplaint.id))
                  setSelectedComplaint(null)
                }}
              />
            </>
          }
        />
      )}
    </div>
  )
}