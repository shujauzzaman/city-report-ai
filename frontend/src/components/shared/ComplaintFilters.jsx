import { Search, X } from 'lucide-react'
import { STATUS } from '../../lib/complaintMeta'

const ALL_TABS = ['all', 'pending', 'in_progress', 'resolved']

// Search box plus status filter used above every complaint list
// `tabs` picks which status filters to show (workers never see Pending)
export default function ComplaintFilters({ search, onSearch, filter, onFilter, complaints, loading, tabs = ALL_TABS, placeholder = 'Search by description or address...' }) {
  const countFor = (tab) => tab === 'all' ? complaints.length : complaints.filter(c => c.status === tab).length

  return (
    <div className="card p-3 sm:p-4 mb-4 space-y-3">
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder={placeholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="input pl-9 pr-9"
        />
        {search && (
          <button
            onClick={() => onSearch('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Grid on phones so every filter stays visible; one row from sm up */}
      <div className={`grid ${tabs.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} sm:flex gap-2`}>
        {tabs.map(tab => {
          const active = filter === tab
          return (
            <button
              key={tab}
              onClick={() => onFilter(tab)}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-medium px-3 py-2 rounded-lg transition-colors ${
                active
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-gray-50 border border-gray-200 text-gray-600 hover:border-brand-light hover:text-brand'
              }`}
            >
              {tab === 'all' ? 'All' : STATUS[tab].label}
              <span className={`min-w-5 px-1 rounded-md text-[10px] ${active ? 'bg-white/20' : 'bg-white text-gray-400'}`}>
                {loading ? '·' : countFor(tab)}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
