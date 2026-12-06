import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FilePlus, Clock, CheckCircle2, BarChart3, Loader, ArrowRight, Inbox, Camera, MapPin, Send } from 'lucide-react'
import useComplaints from '../../hooks/useComplaints'
import useProfile from '../../hooks/useProfile'
import ComplaintModal from '../../components/shared/ComplaintModal'
import ComplaintCard from '../../components/shared/ComplaintCard'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import { ComplaintCardSkeleton } from '../../components/ui/Skeleton'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

const STEPS = [
  { icon: Camera, text: 'Snap a photo' },
  { icon: MapPin, text: 'Add the location' },
  { icon: Send, text: 'We route it' },
]

export default function CitizenDashboard() {
  const { stats, recentComplaints, loading } = useComplaints()
  const { full_name } = useProfile()
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const firstName = full_name?.trim().split(/\s+/)[0]

  return (
    <div>
      <PageHeader
        docTitle="Dashboard"
        eyebrow="Citizen dashboard"
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        subtitle="Here's what's happening with the issues you've reported."
      />

      {/* Report banner */}
      <section className="relative overflow-hidden rounded-2xl bg-brand-dark text-white p-6 sm:p-8 mb-6 animate-fade-up">
        <div className="absolute inset-0 bg-city-grid" aria-hidden="true" />
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-brand-accent/30 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col lg:flex-row lg:items-center gap-6 lg:justify-between">
          <div className="max-w-md">
            <h2 className="font-display text-xl sm:text-2xl font-bold">Spotted something that needs fixing?</h2>
            <p className="text-sm text-brand-light mt-2">
              Potholes, open manholes, garbage piles: send a photo and our AI routes it to the right department.
            </p>
            <ol className="flex flex-wrap gap-x-5 gap-y-2 mt-4">
              {STEPS.map(({ icon: Icon, text }, i) => (
                <li key={text} className="flex items-center gap-2 text-xs text-white/80">
                  <span className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center">
                    <Icon size={13} />
                  </span>
                  <span><span className="text-brand-light font-semibold">{i + 1}.</span> {text}</span>
                </li>
              ))}
            </ol>
          </div>
          <Link to="/c/submit" className="btn bg-white text-brand hover:bg-brand-surface shadow-pop self-start lg:self-auto px-5 py-3">
            <FilePlus size={16} />
            Report an issue
          </Link>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard label="Total submitted" value={stats.total} icon={BarChart3} tone="brand" loading={loading} />
        <StatCard label="Pending" value={stats.pending} icon={Clock} tone="info" loading={loading} />
        <StatCard label="In progress" value={stats.inProgress} icon={Loader} tone="warning" loading={loading} />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="success" loading={loading} />
      </div>

      {/* Recent complaints */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-brand-dark">Recent complaints</h2>
          <Link to="/c/complaints" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:gap-1.5 transition-all">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        <div className="space-y-3">
          {loading ? (
            <ComplaintCardSkeleton count={3} />
          ) : recentComplaints.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={Inbox}
                title="No complaints yet"
                message="When you report an issue it will show up here so you can follow its progress."
                action={<Link to="/c/submit" className="btn btn-primary"><FilePlus size={15} />Report your first issue</Link>}
              />
            </div>
          ) : (
            recentComplaints.map(complaint => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                onClick={() => setSelectedComplaint(complaint)}
              />
            ))
          )}
        </div>
      </section>

      {selectedComplaint && (
        <ComplaintModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </div>
  )
}
