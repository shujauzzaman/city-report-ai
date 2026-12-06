import { NavLink } from 'react-router-dom'
import SidebarUserMenu from './SidebarUserMenu'

// Dark navigation panel shared by every role; each role passes its own links.
export default function Sidebar({ navItems, profilePath }) {
  return (
    <aside className="relative w-60 h-full bg-brand-dark flex flex-col overflow-hidden">
      <div className="absolute inset-0 bg-city-grid pointer-events-none" aria-hidden="true" />
      <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-brand-accent/20 blur-3xl pointer-events-none" aria-hidden="true" />

      {/* Logo */}
      <div className="relative px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-11 w-auto brightness-0 invert" />
          <div>
            <p className="eyebrow text-brand-light">Smart City</p>
            <p className="font-display text-white text-sm font-semibold mt-0.5">Reporting System</p>
          </div>
        </div>
      </div>

      {/* Links */}
      <nav className="relative flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="eyebrow text-brand-light/60 px-3 mb-2">Menu</p>
        {navItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            className={({ isActive }) =>
              `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-light/70 ${
                isActive
                  ? 'bg-white/10 text-white font-medium before:absolute before:left-0 before:top-2 before:bottom-2 before:w-0.5 before:rounded-full before:bg-brand-light'
                  : 'text-brand-light hover:text-white hover:bg-white/5'
              }`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="relative">
        <SidebarUserMenu profilePath={profilePath} />
      </div>
    </aside>
  )
}
