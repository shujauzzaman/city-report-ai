import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { ArrowLeft, Trash2, Users, Wrench, ClipboardList, Inbox, SearchX, UserX } from 'lucide-react'
import ComplaintModal from '../../components/shared/ComplaintModal'
import ComplaintCard from '../../components/shared/ComplaintCard'
import ComplaintFilters from '../../components/shared/ComplaintFilters'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import { Skeleton, ComplaintCardSkeleton } from '../../components/ui/Skeleton'

// Officers or workers in this department
function StaffList({ people, role, icon: Icon, loading }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1].map(i => (
          <div key={i} className="card p-4 flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-full" />
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>
    )
  }
  if (people.length === 0) {
    return <div className="card"><EmptyState icon={UserX} title={`No ${role.toLowerCase()}s yet`} message={`There are no ${role.toLowerCase()}s in this department.`} /></div>
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {people.map(person => (
        <div key={person.id} className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-surface rounded-full flex items-center justify-center shrink-0">
            <Icon size={16} className="text-brand" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand-dark truncate">{person.full_name || `Unnamed ${role}`}</p>
            <p className="text-xs text-gray-500">{role} · {person.department}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

const LIMIT = 10

export default function DepartmentDetail() {
  const { name } = useParams()
  const navigate = useNavigate()
  const department = name.charAt(0).toUpperCase() + name.slice(1)

  const [activeTab, setActiveTab] = useState('complaints')
  const [complaints, setComplaints] = useState([])
  const [officers, setOfficers] = useState([])
  const [workers, setWorkers] = useState([])
  const [loading, setLoading] = useState(true)
  const [visibleCount, setVisibleCount] = useState(LIMIT)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)

      // Fetch complaints
      const { data: complaintsData } = await supabase
        .from('complaints')
        .select('id, description, status, priority, address, latitude, longitude, image_url, department, created_at, resolution_proof_url, resolution_notes, issue_type, hazard_level, detection_confidence, box_x1, box_y1, box_x2, box_y2')
        .eq('department', department)
        .order('created_at', { ascending: false })

      // Fetch officers and workers
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, role, department, full_name')
        .eq('department', department)
        .in('role', ['officer', 'worker'])

      if (complaintsData) setComplaints(complaintsData)
      if (profilesData) {
        setOfficers(profilesData.filter(p => p.role === 'officer'))
        setWorkers(profilesData.filter(p => p.role === 'worker'))
      }

      setLoading(false)
    }

    fetchData()
  }, [department])

  // Delete complaint
  const handleDelete = async (e, complaintId) => {
    e.stopPropagation()

    if (confirmDelete !== complaintId) {
      setConfirmDelete(complaintId)
      return
    }

    setDeleting(complaintId)

    const { error } = await supabase
      .from('complaints')
      .delete()
      .eq('id', complaintId)

    if (!error) {
      setComplaints(prev => prev.filter(c => c.id !== complaintId))
      setConfirmDelete(null)
    }

    setDeleting(null)
  }

  const filteredComplaints = complaints
    .filter(c => filter === 'all' ? true : c.status === filter)
    .filter(c => {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        c.description?.toLowerCase().includes(q) ||
        c.address?.toLowerCase().includes(q)
      )
    })

  const visibleComplaints = filteredComplaints.slice(0, visibleCount)

  const tabs = [
    { key: 'complaints', label: 'Complaints', count: complaints.length, icon: ClipboardList },
    { key: 'officers', label: 'Officers', count: officers.length, icon: Users },
    { key: 'workers', label: 'Workers', count: workers.length, icon: Wrench },
  ]

  const isFiltering = filter !== 'all' || search.trim()

  return (
    <div>
      <button
        onClick={() => navigate('/a/dashboard')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-brand transition-colors mb-4 group"
      >
        <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
        Back to dashboard
      </button>

      <PageHeader eyebrow="Department" title={`${department} Department`} subtitle="Manage complaints, officers and workers" />

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
        <StatCard label="Complaints" value={complaints.length} icon={ClipboardList} tone="brand" loading={loading} />
        <StatCard label="Officers" value={officers.length} icon={Users} tone="info" loading={loading} />
        <StatCard label="Workers" value={workers.length} icon={Wrench} tone="warning" loading={loading} />
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 sm:inline-flex gap-1 p-1 rounded-xl bg-white border border-gray-200/80 shadow-card mb-4">
        {tabs.map(tab => {
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center justify-center gap-1.5 text-xs font-medium px-3 sm:px-4 py-2 rounded-lg transition-colors ${
                active ? 'bg-brand text-white shadow-sm' : 'text-gray-500 hover:text-brand hover:bg-brand-surface'
              }`}
            >
              <tab.icon size={13} className="hidden sm:block" />
              {tab.label}
              <span className={`px-1.5 rounded-md text-[10px] ${active ? 'bg-white/20' : 'bg-gray-100 text-gray-500'}`}>
                {loading ? '·' : tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Complaints tab */}
      {activeTab === 'complaints' && (
        <div>
          <ComplaintFilters
            search={search}
            onSearch={(v) => { setSearch(v); setVisibleCount(LIMIT) }}
            filter={filter}
            onFilter={(v) => { setFilter(v); setVisibleCount(LIMIT) }}
            complaints={complaints}
            loading={loading}
          />

          <div className="space-y-3">
            {loading ? (
              <ComplaintCardSkeleton count={3} />
            ) : filteredComplaints.length === 0 ? (
              <div className="card">
                {isFiltering ? (
                  <EmptyState
                    icon={SearchX}
                    title="Nothing matches"
                    message="Try a different search or status filter."
                    action={<button className="btn btn-secondary" onClick={() => { setFilter('all'); setSearch('') }}>Clear filters</button>}
                  />
                ) : (
                  <EmptyState icon={Inbox} title="No complaints" message="This department has no complaints yet." />
                )}
              </div>
            ) : (
              <>
                {visibleComplaints.map(complaint => (
                  <ComplaintCard
                    key={complaint.id}
                    complaint={complaint}
                    onClick={() => setSelectedComplaint(complaint)}
                    footer={
                      <>
                        {confirmDelete === complaint.id && deleting !== complaint.id && (
                          <button onClick={() => setConfirmDelete(null)} className="btn btn-secondary py-1.5 text-xs">
                            Cancel
                          </button>
                        )}
                        <button
                          onClick={(e) => handleDelete(e, complaint.id)}
                          disabled={deleting === complaint.id}
                          className={`btn py-1.5 text-xs ${
                            confirmDelete === complaint.id
                              ? 'bg-danger text-white hover:bg-red-600'
                              : 'bg-white text-danger border border-red-200 hover:bg-red-50'
                          }`}
                        >
                          <Trash2 size={12} />
                          {deleting === complaint.id ? 'Deleting...' : confirmDelete === complaint.id ? 'Confirm delete' : 'Delete'}
                        </button>
                      </>
                    }
                  />
                ))}

                {visibleCount < filteredComplaints.length && (
                  <button onClick={() => setVisibleCount(v => v + LIMIT)} className="btn btn-soft w-full">
                    Load {Math.min(LIMIT, filteredComplaints.length - visibleCount)} more
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'officers' && <StaffList people={officers} role="Officer" icon={Users} loading={loading} />}
      {activeTab === 'workers' && <StaffList people={workers} role="Worker" icon={Wrench} loading={loading} />}

      {selectedComplaint && (
        <ComplaintModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </div>
  )
}
