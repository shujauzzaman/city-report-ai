import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import NotificationBell from './NotificationBell'
import Sidebar from './Sidebar'
import MobileTabBar from './MobileTabBar'

// Shared page frame for every role. The sidebar slides in on phones and stays
// visible from tablets up. Roles that pass `mobileTabs` also get a bottom tab bar on phones.
export default function AppShell({ navItems, profilePath, mobileTabs }) {
  const { pathname } = useLocation()
  // The menu remembers which page it was opened on, so it closes by itself after navigation
  const [openOn, setOpenOn] = useState(null)
  const open = openOn === pathname
  const setOpen = (value) => setOpenOn(value ? pathname : null)

  return (
    <div className="flex min-h-screen bg-brand-surface">

      {/* Dark backdrop behind the open menu (phones only) */}
      {open && (
        <div
          className="fixed inset-0 bg-brand-dark/50 backdrop-blur-[2px] z-40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-60 transition-transform duration-200 md:translate-x-0 ${
          open ? 'translate-x-0 shadow-pop' : '-translate-x-full'
        }`}
      >
        <Sidebar navItems={navItems} profilePath={profilePath} />
      </div>

      <div className="flex-1 min-w-0 md:ml-60">
        <div className="mx-auto w-full max-w-6xl min-h-screen flex flex-col">

          {/* Top bar */}
          <header className="sticky top-0 z-30 md:static flex items-center justify-between md:justify-end gap-3 px-4 sm:px-8 py-3 md:py-4 bg-brand-surface/85 backdrop-blur md:bg-transparent md:backdrop-blur-none">
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                className="p-2 -ml-2 rounded-lg text-brand-dark hover:bg-white"
              >
                <Menu size={22} />
              </button>
              <img src="/logo.png" alt="" className="h-7 w-auto" />
              <span className="font-display text-sm font-bold text-brand-dark">Smart City</span>
            </div>
            <NotificationBell />
          </header>

          {/* Page content */}
          <main className={`flex-1 px-4 sm:px-8 pt-2 md:pt-0 ${mobileTabs ? 'pb-28 md:pb-10' : 'pb-10'}`}>
            <Outlet />
          </main>

        </div>
      </div>

      {mobileTabs && <MobileTabBar tabs={mobileTabs} />}
    </div>
  )
}
