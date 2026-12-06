import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { ArrowLeft, Users, Shield, Wrench, Search, X, UserX } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import EmptyState from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'

const LIMIT = 10

const ROLE_META = {
  citizen: { label: 'Citizens', icon: Users,  chip: 'bg-blue-50 text-blue-600'     },
  officer: { label: 'Officers', icon: Shield, chip: 'bg-purple-50 text-purple-600' },
  worker:  { label: 'Workers',  icon: Wrench, chip: 'bg-amber-50 text-amber-600'   },
}

const initials = (u) =>
  (u.full_name?.trim()
    ? u.full_name.trim().split(/\s+/).map(n => n[0]).join('').slice(0, 2)
    : u.email?.charAt(0) || '?'
  ).toUpperCase()

export default function AdminUsersList() {
  const { role } = useParams()
  const navigate = useNavigate()
  const meta = ROLE_META[role]

  const [users, setUsers]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState('')
  const [visibleCount, setVisibleCount] = useState(LIMIT)
  const [togglingId, setTogglingId]     = useState(null)
  const [confirmId, setConfirmId]       = useState(null)

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true)
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, email, department, is_disabled, created_at')
        .eq('role', role)
        .order('created_at', { ascending: false })

      if (data) setUsers(data)
      setLoading(false)
    }

    fetchUsers()
  }, [role])

  const handleToggle = async (e, user) => {
    e.stopPropagation()

    if (confirmId !== user.id) {
      setConfirmId(user.id)
      return
    }

    setConfirmId(null)
    setTogglingId(user.id)

    const { error } = await supabase
      .from('profiles')
      .update({ is_disabled: !user.is_disabled })
      .eq('id', user.id)

    if (!error) {
      setUsers(prev =>
        prev.map(u => u.id === user.id ? { ...u, is_disabled: !u.is_disabled } : u)
      )
    }

    setTogglingId(null)
  }

  const filtered = users.filter(u => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      u.full_name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    )
  })

  const visible = filtered.slice(0, visibleCount)

  if (!meta) return null

  const Icon = meta.icon

  return (
    <div>
      <button
        onClick={() => navigate('/a/users')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-brand transition-colors mb-4 group"
      >
        <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
        Back to users
      </button>

      <PageHeader
        title={
          <span className="inline-flex items-center gap-3">
            <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${meta.chip}`}>
              <Icon size={20} />
            </span>
            {meta.label}
          </span>
        }
        docTitle={meta.label}
        subtitle={`${loading ? '–' : filtered.length} ${meta.label.toLowerCase()} found`}
      />

      {/* Search */}
      <div className="card p-3 sm:p-4 mb-4">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setVisibleCount(LIMIT) }}
            className="input pl-9 pr-9"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map(i => (
            <div key={i} className="card p-4 flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={UserX} title={`No ${meta.label.toLowerCase()} found`} message={search ? 'Try a different name or email.' : undefined} />
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(user => (
            <div
              key={user.id}
              className={`card p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 transition-all ${user.is_disabled ? 'bg-gray-50' : ''}`}
            >
              <div className={`flex items-center gap-3 flex-1 min-w-0 ${user.is_disabled ? 'opacity-60' : ''}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${meta.chip}`}>
                  {initials(user)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-brand-dark truncate">
                    {user.full_name || 'Unnamed user'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{user.email || '—'}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className={`badge ${user.is_disabled ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${user.is_disabled ? 'bg-red-500' : 'bg-emerald-500'}`} />
                      {user.is_disabled ? 'Disabled' : 'Active'}
                    </span>
                    {user.department && <span className="badge bg-gray-100 text-gray-600">{user.department}</span>}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 sm:shrink-0">
                {/* Make staff / change role */}
                {user.email && (
                  <button
                    onClick={() => navigate('/a/users', { state: { email: user.email } })}
                    className="btn btn-soft flex-1 sm:flex-none py-2 text-xs"
                  >
                    {role === 'citizen' ? 'Make staff' : 'Change role'}
                  </button>
                )}

                {/* Disable / Enable button */}
                <button
                  onClick={(e) => handleToggle(e, user)}
                  disabled={togglingId === user.id}
                  className={`btn flex-1 sm:flex-none py-2 text-xs ${
                    confirmId === user.id
                      ? user.is_disabled
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-danger text-white hover:bg-red-600'
                      : user.is_disabled
                        ? 'bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-50'
                        : 'bg-white text-danger border border-red-200 hover:bg-red-50'
                  }`}
                >
                  {togglingId === user.id
                    ? '...'
                    : confirmId === user.id
                      ? 'Confirm?'
                      : user.is_disabled ? 'Re-enable' : 'Disable'}
                </button>
              </div>
            </div>
          ))}

          {/* Load more */}
          {visibleCount < filtered.length && (
            <button
              onClick={() => setVisibleCount(v => v + LIMIT)}
              className="btn btn-soft w-full"
            >
              Load {Math.min(LIMIT, filtered.length - visibleCount)} more
            </button>
          )}
        </div>
      )}
    </div>
  )
}
