const TONES = {
  brand:   { chip: 'bg-brand-surface text-brand',  value: 'text-brand-dark' },
  warning: { chip: 'bg-amber-50 text-amber-600',   value: 'text-brand-dark' },
  success: { chip: 'bg-emerald-50 text-emerald-600', value: 'text-brand-dark' },
  info:    { chip: 'bg-blue-50 text-blue-600',     value: 'text-brand-dark' },
  danger:  { chip: 'bg-red-50 text-red-600',       value: 'text-brand-dark' },
}

// A single number with a label, e.g. "Pending · 4".
// Uses a container query: the card stacks icon above text when the card itself is
// narrow (3 across on a phone) and sits side by side once it has room, whatever the screen size.
export default function StatCard({ label, value, icon: Icon, tone = 'brand', hint, loading }) {
  const t = TONES[tone] || TONES.brand

  return (
    <div className="card @container">
      <div className="p-3.5 @[13rem]:p-5 flex flex-col items-start gap-2.5 @[13rem]:flex-row @[13rem]:items-center @[13rem]:gap-4">
        {Icon && (
          <div className={`w-9 h-9 @[13rem]:w-11 @[13rem]:h-11 rounded-lg @[13rem]:rounded-xl flex items-center justify-center shrink-0 ${t.chip}`}>
            <Icon size={18} />
          </div>
        )}
        <div className="min-w-0 w-full">
          <p className="text-xs font-medium text-gray-500 truncate">{label}</p>
          {loading ? (
            <div className="h-7 w-12 mt-1 rounded-md bg-gray-100 animate-pulse" />
          ) : (
            <p className={`font-display text-2xl @[13rem]:text-3xl font-bold leading-tight ${t.value}`}>{value}</p>
          )}
          {hint && !loading && <p className="text-xs text-gray-400 truncate">{hint}</p>}
        </div>
      </div>
    </div>
  )
}
