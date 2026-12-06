// Friendly message when a list has nothing to show
export default function EmptyState({ icon: Icon, title, message, action, className = '' }) {
  return (
    <div className={`px-6 py-12 text-center ${className}`}>
      {Icon && (
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-brand-surface text-brand flex items-center justify-center">
          <Icon size={24} />
        </div>
      )}
      <p className="font-display text-base font-semibold text-brand-dark">{title}</p>
      {message && <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">{message}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
