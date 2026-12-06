import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FilePlus, Inbox, SearchX } from 'lucide-react'
import ComplaintModal from '../../components/shared/ComplaintModal'
import ComplaintCard from '../../components/shared/ComplaintCard'
import ComplaintFilters from '../../components/shared/ComplaintFilters'
import PageHeader from '../../components/ui/PageHeader'
import EmptyState from '../../components/ui/EmptyState'
import { ComplaintCardSkeleton } from '../../components/ui/Skeleton'
import useComplaints from '../../hooks/useComplaints'

export default function MyComplaints() {
  const { complaints, loading } = useComplaints()
  const [filter, setFilter] = useState('all')
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [search, setSearch] = useState('')

  const filtered = complaints
    .filter(c => filter === 'all' ? true : c.status === filter)
    .filter(c => {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        c.description?.toLowerCase().includes(q) ||
        c.address?.toLowerCase().includes(q)
      )
    })

  const isFiltering = filter !== 'all' || search.trim()

  return (
    <div>
      <PageHeader
        title="My Complaints"
        subtitle="Track every issue you've reported"
        actionsDesktopOnly
        actions={
          <Link to="/c/submit" className="btn btn-primary">
            <FilePlus size={15} />
            New complaint
          </Link>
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

      {/* List */}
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
                action={
                  <button className="btn btn-secondary" onClick={() => { setFilter('all'); setSearch('') }}>
                    Clear filters
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon={Inbox}
                title="No complaints yet"
                message="Report an issue in your area and track its progress here."
                action={<Link to="/c/submit" className="btn btn-primary"><FilePlus size={15} />Submit your first complaint</Link>}
              />
            )}
          </div>
        ) : (
          filtered.map(complaint => (
            <ComplaintCard
              key={complaint.id}
              complaint={complaint}
              onClick={() => setSelectedComplaint(complaint)}
            />
          ))
        )}
      </div>

      {selectedComplaint && (
        <ComplaintModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </div>
  )
}
