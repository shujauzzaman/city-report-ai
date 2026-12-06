import { LayoutDashboard, ClipboardCheck, User } from 'lucide-react'
import AppShell from '../../components/shared/AppShell'

const navItems = [
  { label: 'Dashboard', path: '/w/dashboard', icon: LayoutDashboard },
  { label: 'My Tasks', path: '/w/tasks', icon: ClipboardCheck },
]

const mobileTabs = [
  { label: 'Home', path: '/w/dashboard', icon: LayoutDashboard },
  { label: 'My Tasks', path: '/w/tasks', icon: ClipboardCheck },
  { label: 'Profile', path: '/w/profile', icon: User },
]

export default function WorkerLayout() {
  return <AppShell navItems={navItems} profilePath="/w/profile" mobileTabs={mobileTabs} />
}
