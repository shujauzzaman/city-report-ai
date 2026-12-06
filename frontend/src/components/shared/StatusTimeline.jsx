import { Check } from 'lucide-react'
import { STATUS_ORDER } from '../../lib/complaintMeta'

const STEPS = [
  { key: 'pending', label: 'Submitted' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'resolved', label: 'Resolved' },
]

// Shows how far a complaint has moved: Submitted → In progress → Resolved
export default function StatusTimeline({ status }) {
  const current = Math.max(0, STATUS_ORDER.indexOf(status))

  return (
    <ol className="flex items-start">
      {STEPS.map((step, i) => {
        const done = i < current || current === STEPS.length - 1
        const active = i === current && !done
        return (
          <li key={step.key} className="flex-1 flex flex-col items-center relative">
            {i > 0 && (
              <span
                className={`absolute top-3 right-1/2 w-full h-0.5 -z-0 ${i <= current ? 'bg-brand-accent' : 'bg-gray-200'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold ring-4 ring-white ${
                done ? 'bg-brand-accent text-white'
                  : active ? 'bg-white text-brand border-2 border-brand-accent'
                  : 'bg-gray-100 text-gray-400'
              }`}
            >
              {done ? <Check size={13} strokeWidth={3} /> : i + 1}
            </span>
            <span className={`mt-1.5 text-[11px] font-medium ${i <= current ? 'text-brand-dark' : 'text-gray-400'}`}>
              {step.label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
