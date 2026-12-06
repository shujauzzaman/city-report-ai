import { NavLink } from 'react-router-dom'

// Bottom navigation on phones. All tabs look the same; only the current page is highlighted.
export default function MobileTabBar({ tabs }) {
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 pb-[env(safe-area-inset-bottom)]"
      aria-label="Main"
    >
      <ul className="flex justify-around px-2">
        {tabs.map(({ label, path, icon: Icon }) => (
          <li key={path} className="flex-1">
            <NavLink
              to={path}
              end
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-[11px] transition-colors outline-none focus-visible:text-brand-dark ${
                  isActive ? 'text-brand font-semibold' : 'text-gray-400 font-medium hover:text-gray-600'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${isActive ? 'bg-brand-surface' : ''}`}>
                    <Icon size={19} strokeWidth={isActive ? 2.25 : 2} />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
