export default function Spinner({ size = 'md', className = '' }) {
  const s = size === 'sm' ? 'w-4 h-4 border-2' : size === 'lg' ? 'w-8 h-8 border-[3px]' : 'w-6 h-6 border-2'
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`${s} border-brand border-t-transparent rounded-full animate-spin ${className}`}
    />
  )
}
