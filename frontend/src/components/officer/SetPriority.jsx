import { useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { Flag } from 'lucide-react'

const LEVELS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export default function SetPriority({ complaint, onSaved }) {
  const [value, setValue] = useState(complaint.priority || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Reset when a different complaint is opened or its priority changes
  // (adjusting state during render, as React recommends, instead of in an effect)
  const resetKey = `${complaint.id}:${complaint.priority}`
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setValue(complaint.priority || '')
    setError('')
  }

  // A resolved complaint is finished
  if (complaint.status === 'resolved') return null

  const unchanged = value === (complaint.priority || '')

  const handleSave = async () => {
    if (!value || unchanged) return

    setSaving(true)
    setError('')

    const { error: saveError } = await supabase.rpc('set_complaint_priority', {
      p_complaint_id: complaint.id,
      p_priority: value,
    })

    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }

    onSaved(value)
  }

  return (
    <div>
      <p className="eyebrow text-gray-400 mb-2">
        {complaint.priority
          ? 'Priority'
          : `Set the priority after reviewing the evidence${complaint.hazard_level ? ` · AI suggests ${complaint.hazard_level}` : ''}`}
      </p>

      <div className="flex gap-2">
        <select
          value={value}
          onChange={(e) => { setValue(e.target.value); setError('') }}
          className="input flex-1 min-w-0"
        >
          <option value="">Select priority...</option>
          {LEVELS.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleSave}
          disabled={!value || unchanged || saving}
          className="btn btn-primary"
        >
          <Flag size={14} />
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {error && <p className="text-xs text-danger mt-1.5">{error}</p>}
    </div>
  )
}