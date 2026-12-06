import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, LogOut, ChevronUp } from 'lucide-react'
import useLogout from '../../hooks/useLogout'
import useProfile from '../../hooks/useProfile'

const roleLabel = {
  citizen: 'Citizen',
  officer: 'Officer',
  worker: 'Worker',
  admin: 'Administrator',
}

export default function SidebarUserMenu({ profilePath }) {
  const profile = useProfile()
  const [open, setOpen] = useState(false)
  const menuRef = useRef()
  const navigate = useNavigate()
  const logout = useLogout()

  // Close on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const getInitials = () => {
    if (profile.full_name?.trim()) {
      return profile.full_name
        .trim()
        .split(/\s+/)
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    }
    return profile.email?.charAt(0).toUpperCase() || '?'
  }

  return (
    <div ref={menuRef} className="px-3 py-4 border-t border-white/10 relative">
      {/* Dropdown menu */}
      {open && (
        <div className="absolute bottom-full left-3 right-3 mb-2 bg-white rounded-xl border border-gray-200 shadow-pop overflow-hidden animate-fade-up">
          <button
            onClick={() => { navigate(profilePath); setOpen(false) }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-gray-700 hover:bg-brand-surface hover:text-brand transition-colors"
          >
            <User size={14} />
            My Profile
          </button>
          <div className="border-t border-gray-100" />
          <button
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-danger hover:bg-red-50 transition-colors"
          >
            <LogOut size={14} />
            Logout
          </button>
        </div>
      )}

      {/* Trigger button */}
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/10 transition-colors"
      >
        <div className="w-9 h-9 rounded-full bg-linear-to-br from-brand-accent to-brand flex items-center justify-center shrink-0 text-white text-xs font-semibold ring-2 ring-white/15">
          {getInitials()}
        </div>

        <div className="flex-1 min-w-0 text-left">
          <p className="text-xs font-medium text-white truncate">
            {profile.full_name || profile.email || 'User'}
          </p>
          <p className="text-xs text-brand-light truncate">
            {roleLabel[profile.role] || profile.role}
          </p>
        </div>

        <ChevronUp
          size={14}
          className={`text-brand-light shrink-0 transition-transform ${open ? 'rotate-0' : 'rotate-180'}`}
        />
      </button>
    </div>
  )
}
