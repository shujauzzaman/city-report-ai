import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, CheckCircle2, BarChart3, Loader, ArrowRight, Inbox, Building2, Flag } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import ComplaintModal from '../../components/shared/ComplaintModal'
import ComplaintCard from '../../components/shared/ComplaintCard'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import { ComplaintCardSkeleton } from '../../components/ui/Skeleton'

export default function OfficerDashboard() {
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0, unreviewed: 0 })
  const [recentComplaints, setRecentComplaints] = useState([])
  const [department, setDepartment] = useState('')
  const [loading, setLoading] = useState(true)
  const [selectedComplaint, setSelectedComplaint] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      // Get officer's department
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

      // Fetch complaints for this department
      const { data: complaints } = await supabase
        .from('complaints')
        .select('id, description, status, priority, address, latitude, longitude, image_url, department, created_at, resolution_proof_url, resolution_notes, issue_type, hazard_level, detection_confidence, box_x1, box_y1, box_x2, box_y2')
        .eq('department', profile.department)
        .order('created_at', { ascending: false })

      if (complaints) {
        setStats({
          total: complaints.length,
          pending: complaints.filter(c => c.status === 'pending').length,
          inProgress: complaints.filter(c => c.status === 'in_progress').length,
          resolved: complaints.filter(c => c.status === 'resolved').length,
          unreviewed: complaints.filter(c => !c.priority && c.status !== 'resolved').length,
        })
        setRecentComplaints(complaints.slice(0, 3))
      }

      setLoading(false)
    }

    fetchData()
  }, [])

  return (
    <div>
      <PageHeader
        eyebrow="Officer dashboard"
        title={department ? `${department} Department` : 'Officer Dashboard'}
        docTitle="Dashboard"
        subtitle="Review new complaints, set priorities and assign workers."
      />

      {/* Review banner */}
      <section className="relative overflow-hidden rounded-2xl bg-brand-dark text-white p-6 sm:p-8 mb-6 animate-fade-up">
        <div className="absolute inset-0 bg-city-grid" aria-hidden="true" />
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-brand-accent/30 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5 sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
              <Flag size={22} />
            </span>
            <div>
              <p className="font-display text-3xl font-bold leading-none">{loading ? '–' : stats.unreviewed}</p>
              <p className="text-sm text-brand-light mt-1">
                {stats.unreviewed === 1 ? 'complaint is' : 'complaints are'} waiting for a priority
              </p>
            </div>
          </div>
          <Link to="/o/complaints" className="btn bg-white text-brand hover:bg-brand-surface shadow-pop self-start sm:self-auto px-5 py-3">
            Review complaints
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard label="Total" value={stats.total} icon={BarChart3} tone="brand" loading={loading} />
        <StatCard label="Pending" value={stats.pending} icon={Clock} tone="info" loading={loading} />
        <StatCard label="In progress" value={stats.inProgress} icon={Loader} tone="warning" loading={loading} />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="success" loading={loading} />
      </div>

      {/* Recent complaints */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-brand-dark">Recent complaints</h2>
          <Link to="/o/complaints" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:gap-1.5 transition-all">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        <div className="space-y-3">
          {loading ? (
            <ComplaintCardSkeleton count={3} />
          ) : !department ? (
            <div className="card">
              <EmptyState icon={Building2} title="No department assigned" message="Ask an administrator to assign you to a department." />
            </div>
          ) : recentComplaints.length === 0 ? (
            <div className="card">
              <EmptyState icon={Inbox} title="All quiet" message="No complaints in your department yet." />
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
