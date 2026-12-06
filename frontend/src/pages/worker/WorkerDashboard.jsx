import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Loader, CheckCircle2, ArrowRight, ClipboardCheck, Wrench } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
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

export default function WorkerDashboard() {
  const { full_name } = useProfile()
  const [stats, setStats] = useState({ total: 0, in_progress: 0, resolved: 0 })
  const [recentTasks, setRecentTasks] = useState([])
  const [department, setDepartment] = useState('')
  const [loading, setLoading] = useState(true)
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const firstName = full_name?.trim().split(/\s+/)[0]

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      const { data: profile } = await supabase
        .from('profiles')
        .select('department, full_name')
        .eq('id', user.id)
        .single()

      if (profile?.department) setDepartment(profile.department)

      const { data: tasks } = await supabase
        .from('complaints')
        .select('id, description, status, priority, address, image_url, department, latitude, longitude, created_at, resolution_proof_url, resolution_notes, issue_type, hazard_level, detection_confidence, box_x1, box_y1, box_x2, box_y2')
        .eq('assigned_worker_id', user.id)
        .order('created_at', { ascending: false })

      if (tasks) {
        setStats({
          total: tasks.length,
          in_progress: tasks.filter(t => t.status === 'in_progress').length,
          resolved: tasks.filter(t => t.status === 'resolved').length,
        })
        setRecentTasks(tasks.slice(0, 3))
      }

      setLoading(false)
    }

    fetchData()
  }, [])

  return (
    <div>
      <PageHeader
        docTitle="Dashboard"
        eyebrow={department ? `Worker · ${department}` : 'Worker dashboard'}
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        subtitle="Here are the jobs assigned to you."
      />

      {/* Open jobs banner */}
      <section className="relative overflow-hidden rounded-2xl bg-brand-dark text-white p-6 sm:p-8 mb-6 animate-fade-up">
        <div className="absolute inset-0 bg-city-grid" aria-hidden="true" />
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-brand-accent/30 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5 sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
              <Wrench size={22} />
            </span>
            <div>
              <p className="font-display text-3xl font-bold leading-none">{loading ? '–' : stats.in_progress}</p>
              <p className="text-sm text-brand-light mt-1">
                open {stats.in_progress === 1 ? 'job' : 'jobs'} to resolve
              </p>
            </div>
          </div>
          <Link to="/w/tasks" className="btn bg-white text-brand hover:bg-brand-surface shadow-pop self-start sm:self-auto px-5 py-3">
            Go to my tasks
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <StatCard label="Total tasks" value={stats.total} icon={BarChart3} tone="brand" loading={loading} />
        <StatCard label="In progress" value={stats.in_progress} icon={Loader} tone="warning" loading={loading} />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="success" loading={loading} />
      </div>

      {/* Recent tasks */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-brand-dark">Recent tasks</h2>
          <Link to="/w/tasks" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:gap-1.5 transition-all">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        <div className="space-y-3">
          {loading ? (
            <ComplaintCardSkeleton count={3} />
          ) : recentTasks.length === 0 ? (
            <div className="card">
              <EmptyState icon={ClipboardCheck} title="No tasks yet" message="When an officer assigns you a complaint, it will show up here." />
            </div>
          ) : (
            recentTasks.map(task => (
              <ComplaintCard key={task.id} complaint={task} onClick={() => setSelectedComplaint(task)} />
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
