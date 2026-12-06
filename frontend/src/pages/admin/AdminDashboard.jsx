import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useNavigate } from 'react-router-dom'
import { BarChart3, Clock, CheckCircle2, Loader, Building2, Users, Wrench, ChevronRight } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'

const DEPARTMENTS = ['Infrastructure', 'Municipal', 'Traffic']

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [systemStats, setSystemStats] = useState({ total: 0, pending: 0, in_progress: 0, resolved: 0 })
  const [deptStats, setDeptStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      // Fetch all complaints
      const { data: complaints } = await supabase
        .from('complaints')
        .select('id, status, department')

      // Fetch all profiles (officers + workers)
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, role, department')
        .in('role', ['officer', 'worker'])

      if (complaints) {
        // System-wide stats
        setSystemStats({
          total: complaints.length,
          pending: complaints.filter(c => c.status === 'pending').length,
          in_progress: complaints.filter(c => c.status === 'in_progress').length,
          resolved: complaints.filter(c => c.status === 'resolved').length,
        })

        // Per department stats
        const stats = {}
        DEPARTMENTS.forEach(dept => {
          const deptComplaints = complaints.filter(c => c.department === dept)
          const deptProfiles = profiles?.filter(p => p.department === dept) || []

          stats[dept] = {
            complaints: deptComplaints.length,
            pending: deptComplaints.filter(c => c.status === 'pending').length,
            resolved: deptComplaints.filter(c => c.status === 'resolved').length,
            officers: deptProfiles.filter(p => p.role === 'officer').length,
            workers: deptProfiles.filter(p => p.role === 'worker').length,
          }
        })

        setDeptStats(stats)
      }

      setLoading(false)
    }

    fetchData()
  }, [])

  const resolvedPct = systemStats.total ? Math.round((systemStats.resolved / systemStats.total) * 100) : 0

  return (
    <div>
      <PageHeader eyebrow="Administrator" title="Admin Dashboard" subtitle="System-wide overview of complaints and departments" />

      {/* Resolution rate banner */}
      <section className="relative overflow-hidden rounded-2xl bg-brand-dark text-white p-6 sm:p-8 mb-6 animate-fade-up">
        <div className="absolute inset-0 bg-city-grid" aria-hidden="true" />
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-brand-accent/30 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col sm:flex-row sm:items-end gap-5 sm:justify-between">
          <div>
            <p className="eyebrow text-brand-light mb-2">City-wide resolution rate</p>
            <p className="font-display text-4xl sm:text-5xl font-bold leading-none">{loading ? '–' : `${resolvedPct}%`}</p>
            <p className="text-sm text-brand-light mt-2">
              {loading ? '' : `${systemStats.resolved} of ${systemStats.total} complaints resolved`}
            </p>
          </div>
          <div className="w-full sm:w-64">
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full rounded-full bg-brand-light transition-all duration-700" style={{ width: `${loading ? 0 : resolvedPct}%` }} />
            </div>
            <div className="flex justify-between text-[11px] text-white/60 mt-1.5">
              <span>0%</span><span>100%</span>
            </div>
          </div>
        </div>
      </section>

      {/* System stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <StatCard label="Total" value={systemStats.total} icon={BarChart3} tone="brand" loading={loading} />
        <StatCard label="Pending" value={systemStats.pending} icon={Clock} tone="info" loading={loading} />
        <StatCard label="In progress" value={systemStats.in_progress} icon={Loader} tone="warning" loading={loading} />
        <StatCard label="Resolved" value={systemStats.resolved} icon={CheckCircle2} tone="success" loading={loading} />
      </div>

      {/* Departments */}
      <h2 className="font-display text-base font-semibold text-brand-dark mb-3">Departments</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        {DEPARTMENTS.map(dept => {
          const d = deptStats[dept] || {}
          const pct = d.complaints ? Math.round((d.resolved / d.complaints) * 100) : 0
          return (
            <button
              key={dept}
              type="button"
              onClick={() => navigate(`/a/department/${dept.toLowerCase()}`)}
              className="card-clickable group p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-surface rounded-xl flex items-center justify-center">
                    <Building2 size={18} className="text-brand" />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-brand-dark">{dept}</h3>
                </div>
                <ChevronRight size={16} className="text-gray-300 group-hover:text-brand group-hover:translate-x-0.5 transition-all" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center mb-4">
                {[
                  ['Total', d.complaints, 'text-brand-dark'],
                  ['Pending', d.pending, 'text-blue-600'],
                  ['Resolved', d.resolved, 'text-emerald-600'],
                ].map(([label, value, color]) => (
                  <div key={label} className="rounded-lg bg-gray-50 py-2">
                    <p className={`font-display text-lg font-bold ${color}`}>{loading ? '–' : value ?? 0}</p>
                    <p className="text-[11px] text-gray-500">{label}</p>
                  </div>
                ))}
              </div>

              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden mb-3">
                <div className="h-full bg-brand-accent rounded-full" style={{ width: `${loading ? 0 : pct}%` }} />
              </div>

              <div className="flex gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1.5"><Users size={12} />{loading ? '–' : d.officers ?? 0} Officers</span>
                <span className="flex items-center gap-1.5"><Wrench size={12} />{loading ? '–' : d.workers ?? 0} Workers</span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
