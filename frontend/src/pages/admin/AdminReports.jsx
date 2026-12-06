import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import ComplaintModal from '../../components/shared/ComplaintModal'
import { Search, X, Download, MapPin, BarChart3, Clock, Loader, CheckCircle2, SearchX } from 'lucide-react'
import ComplaintCard from '../../components/shared/ComplaintCard'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import { ComplaintCardSkeleton } from '../../components/ui/Skeleton'

const COLUMNS =
  'id, description, status, priority, address, latitude, longitude, image_url, department, created_at, citizen_id, assigned_worker_id, resolution_proof_url, resolution_notes, issue_type, hazard_level, detection_confidence, box_x1, box_y1, box_x2, box_y2'

const DEPARTMENTS = ['Infrastructure', 'Municipal', 'Traffic']
const CELL = 0.01 // degrees: roughly 1 km, so each area is about 1 km across
const LIST_STEP = 20
const AREAS_SHOWN = 10

const issueLabels = {
  pothole: 'Pothole',
  garbage: 'Garbage / Waste',
  open_manhole: 'Open Manhole',
  accident: 'Accident',
  unknown: 'Not identified',
  garbage_pile: 'Garbage Pile',
  road_damage: 'Road Damage',
  cracked_road: 'Cracked Road',
}
const issueLabel = (t) => issueLabels[t] || t || 'Not identified'


// Read a whole table, 1000 rows at a time (the server returns at most 1000 per request)
const fetchAll = async (table, columns) => {
  const PAGE = 1000
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data } = await supabase
      .from(table)
      .select(columns)
      .order('id')
      .range(from, from + PAGE - 1)
    if (!data) break
    rows.push(...data)
    if (data.length < PAGE) break
  }
  return rows
}

const countBy = (items, fn) => {
  const counts = new Map()
  items.forEach((i) => {
    const k = fn(i)
    counts.set(k, (counts.get(k) || 0) + 1)
  })
  return counts
}

const topOf = (items, fn) => {
  let best = null
  countBy(items, fn).forEach((n, k) => {
    if (!best || n > best.n) best = { k, n }
  })
  return best ? best.k : ''
}

const avg = (nums) => nums.reduce((s, n) => s + n, 0) / nums.length

// Complaints inside the same ~1 km square belong to the same area
const areaKey = (c) => {
  const lat = Number(c.latitude)
  const lon = Number(c.longitude)
  if (c.latitude == null || c.longitude == null || Number.isNaN(lat) || Number.isNaN(lon)) return 'none'
  return `${Math.floor(lat / CELL)}_${Math.floor(lon / CELL)}`
}

const SKIP = new Set([
  'pakistan', 'pk', 'islamabad capital territory', 'punjab', 'sindh',
  'khyber pakhtunkhwa', 'balochistan', 'azad kashmir', 'gilgit-baltistan',
])

const addressParts = (address) =>
  (address || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !/^[\d.\s-]+$/.test(s) && !SKIP.has(s.toLowerCase()))

// Name an area after the road/neighbourhood names that appear most in its addresses
const areaLabel = (items, lat, lon) => {
  const counts = new Map()
  items.forEach((c) =>
    addressParts(c.address).forEach((part, pos) => {
      const e = counts.get(part)
      if (e) {
        e.n += 1
        e.pos = Math.min(e.pos, pos)
      } else {
        counts.set(part, { n: 1, pos })
      }
    })
  )
  const top = [...counts.entries()]
    .sort((a, b) => b[1].n - a[1].n || a[1].pos - b[1].pos)
    .slice(0, 2)
    .map(([part]) => part)
  return top.length ? top.join(', ') : `${lat.toFixed(3)}, ${lon.toFixed(3)}`
}

const buildAreas = (list) => {
  const groups = new Map()
  list.forEach((c) => {
    const key = areaKey(c)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(c)
  })

  return [...groups.entries()]
    .map(([key, items]) => {
      const located = key !== 'none'
      const lat = located ? avg(items.map((i) => Number(i.latitude))) : null
      const lon = located ? avg(items.map((i) => Number(i.longitude))) : null
      return {
        key,
        name: located ? areaLabel(items, lat, lon) : 'Location not recorded',
        lat,
        lon,
        items,
        total: items.length,
        pending: items.filter((i) => i.status === 'pending').length,
        in_progress: items.filter((i) => i.status === 'in_progress').length,
        resolved: items.filter((i) => i.status === 'resolved').length,
        topIssue: issueLabel(topOf(items, (i) => i.issue_type)),
      }
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
}

// CSV helpers (text cells are protected against spreadsheet formulas)
const csvText = (v) => {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@]/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}
const csvNum = (v) => (v == null ? '' : String(v))

export default function AdminReports() {
  const [complaints, setComplaints] = useState([])
  const [citizens, setCitizens] = useState({})
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const [selectedKey, setSelectedKey] = useState(null)
  const [showAllAreas, setShowAllAreas] = useState(false)
  const [visible, setVisible] = useState(LIST_STEP)
  const [selectedComplaint, setSelectedComplaint] = useState(null)

  useEffect(() => {
    const load = async () => {
      const [rows, profiles] = await Promise.all([
        fetchAll('complaints', COLUMNS),
        fetchAll('profiles', 'id, full_name, email'),
      ])
      const map = {}
      profiles.forEach((p) => { map[p.id] = p })
      setCitizens(map)
      setComplaints(rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))))
      setLoading(false)
    }
    load()
  }, [])

  // Department, date range and search all narrow the same set of complaints
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return complaints.filter((c) => {
      if (department && c.department !== department) return false
      const day = String(c.created_at).slice(0, 10)
      if (from && day < from) return false
      if (to && day > to) return false
      if (!q) return true
      const citizen = citizens[c.citizen_id]
      return [c.address, c.description, citizen?.full_name, citizen?.email].some((v) =>
        v?.toLowerCase().includes(q)
      )
    })
  }, [complaints, citizens, search, department, from, to])

  const areas = useMemo(() => buildAreas(filtered), [filtered])

  const stats = useMemo(
    () => ({
      total: filtered.length,
      pending: filtered.filter((c) => c.status === 'pending').length,
      in_progress: filtered.filter((c) => c.status === 'in_progress').length,
      resolved: filtered.filter((c) => c.status === 'resolved').length,
    }),
    [filtered]
  )

  const selectedArea = areas.find((a) => a.key === selectedKey) || null
  const listed = selectedArea ? selectedArea.items : filtered
  const maxTotal = areas.length ? areas[0].total : 1
  const shownAreas = showAllAreas ? areas : areas.slice(0, AREAS_SHOWN)

  const hasFilters = department || from || to
  const emptyMessage =
    search.trim() || !hasFilters ? 'No complaints found.' : 'No data for the selected period'

  const handleDownload = () => {
    const header = ['Rank', 'Area', 'Latitude', 'Longitude', 'Complaints', 'Pending', 'In Progress', 'Resolved', 'Most common issue']
    const rows = areas.map((a, i) =>
      [
        csvNum(i + 1),
        csvText(a.name),
        csvNum(a.lat == null ? '' : a.lat.toFixed(5)),
        csvNum(a.lon == null ? '' : a.lon.toFixed(5)),
        csvNum(a.total),
        csvNum(a.pending),
        csvNum(a.in_progress),
        csvNum(a.resolved),
        csvText(a.topIssue),
      ].join(',')
    )
    rows.push(
      [
        '',
        csvText('Total'),
        '',
        '',
        csvNum(stats.total),
        csvNum(stats.pending),
        csvNum(stats.in_progress),
        csvNum(stats.resolved),
        '',
      ].join(',')
    )

    const csv = [header.map(csvText).join(','), ...rows].join('\r\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `complaints-report-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const clearFilters = () => {
    setDepartment('')
    setFrom('')
    setTo('')
  }

  const breakdown = (items, fn) =>
    [...countBy(items, fn).entries()].sort((a, b) => b[1] - a[1])

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Find complaints and see which areas have the most"
        actions={
          <button
            type="button"
            onClick={handleDownload}
            disabled={filtered.length === 0}
            className="btn btn-primary"
          >
            <Download size={15} />
            Download report
          </button>
        }
      />

      {/* Search and filters */}
      <div className="card p-3 sm:p-4 mb-6 space-y-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by area, road, address, name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setVisible(LIST_STEP) }}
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

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-3">
          <div className="col-span-2 sm:col-span-1 sm:w-52">
            <label className="block eyebrow text-gray-400 mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => { setDepartment(e.target.value); setVisible(LIST_STEP) }}
              className="input"
            >
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="min-w-0 sm:w-44">
            <label className="block eyebrow text-gray-400 mb-1">From</label>
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setVisible(LIST_STEP) }}
              className="input"
            />
          </div>

          <div className="min-w-0 sm:w-44">
            <label className="block eyebrow text-gray-400 mb-1">To</label>
            <input
              type="date"
              value={to}
              onChange={(e) => { setTo(e.target.value); setVisible(LIST_STEP) }}
              className="input"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="col-span-2 sm:col-span-1 btn btn-secondary py-2.5"
            >
              <X size={14} />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <StatCard label="Total" value={stats.total} icon={BarChart3} tone="brand" loading={loading} />
        <StatCard label="Pending" value={stats.pending} icon={Clock} tone="info" loading={loading} />
        <StatCard label="In progress" value={stats.in_progress} icon={Loader} tone="warning" loading={loading} />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="success" loading={loading} />
      </div>

      {loading ? (
        <div className="space-y-3"><ComplaintCardSkeleton count={3} /></div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={SearchX} title="No complaints" message={emptyMessage} />
        </div>
      ) : (
        <>
          {/* Areas ranked by number of complaints */}
          <section className="mb-8">
            <h2 className="font-display text-base font-semibold text-brand-dark">Areas with the most complaints</h2>
            <p className="text-xs text-gray-500 mt-0.5 mb-3">
              Each area is about 1 km across. Select an area to see its details.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
              {shownAreas.map((a, i) => {
                const active = selectedKey === a.key
                return (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => { setSelectedKey(active ? null : a.key); setVisible(LIST_STEP) }}
                    className={`w-full text-left card p-4 transition-all ${
                      active ? 'border-brand ring-2 ring-brand-light/60' : 'hover:border-brand-light hover:shadow-card-hover'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        i < 3 ? 'bg-brand text-white' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-brand-dark truncate">{a.name}</p>
                          <p className="font-display text-base font-bold text-brand shrink-0">{a.total}</p>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
                          <div
                            className="h-full bg-brand-accent rounded-full"
                            style={{ width: `${(a.total / maxTotal) * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          {a.pending} pending · {a.in_progress} in progress · {a.resolved} resolved
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {areas.length > AREAS_SHOWN && (
              <button
                type="button"
                onClick={() => setShowAllAreas((s) => !s)}
                className="mt-3 text-sm text-brand font-medium hover:underline"
              >
                {showAllAreas ? 'Show fewer areas' : `Show all ${areas.length} areas`}
              </button>
            )}
          </section>

          {/* Details of the selected area */}
          {selectedArea && (
            <section className="relative overflow-hidden card border-brand-light p-5 mb-8 animate-fade-up">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="min-w-0 flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-brand-surface text-brand flex items-center justify-center shrink-0">
                    <MapPin size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="eyebrow text-gray-400">Selected area</p>
                    <p className="font-display text-sm font-semibold text-brand-dark">{selectedArea.name}</p>
                    {selectedArea.lat != null && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        GPS: {selectedArea.lat.toFixed(5)}, {selectedArea.lon.toFixed(5)}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  aria-label="Close area details"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  ['By issue type', (c) => issueLabel(c.issue_type)],
                  ['By department', (c) => c.department || 'Not set'],
                ].map(([title, fn]) => (
                  <div key={title} className="rounded-lg bg-gray-50 p-3">
                    <p className="eyebrow text-gray-400 mb-2">{title}</p>
                    <div className="space-y-1.5">
                      {breakdown(selectedArea.items, fn).map(([name, n]) => (
                        <div key={name} className="flex justify-between text-sm text-gray-700">
                          <span>{name}</span>
                          <span className="font-semibold">{n}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Complaints */}
          <section>
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="font-display text-base font-semibold text-brand-dark min-w-0 truncate">
                {selectedArea
                  ? `Complaints in ${selectedArea.name} (${listed.length})`
                  : `Complaints (${listed.length})`}
              </h2>
              {selectedArea && (
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  className="text-sm text-brand font-medium hover:underline shrink-0"
                >
                  Show all
                </button>
              )}
            </div>

            <div className="space-y-3">
              {listed.slice(0, visible).map((c) => {
                const citizen = citizens[c.citizen_id]
                return (
                  <ComplaintCard
                    key={c.id}
                    complaint={c}
                    onClick={() => setSelectedComplaint(c)}
                    extra={
                      <>
                        <span className="badge bg-white text-brand border border-brand-light">
                          {c.department || 'No department'}
                        </span>
                        <span className="w-full text-xs text-gray-500 truncate">
                          Reported by {citizen?.full_name || 'Unknown citizen'} · {citizen?.email || '—'}
                        </span>
                      </>
                    }
                  />
                )
              })}
            </div>

            {visible < listed.length && (
              <button
                type="button"
                onClick={() => setVisible((v) => v + LIST_STEP)}
                className="btn btn-soft w-full mt-3"
              >
                Load {Math.min(LIST_STEP, listed.length - visible)} more
              </button>
            )}
          </section>
        </>
      )}

      {selectedComplaint && (
        <ComplaintModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </div>
  )
}
