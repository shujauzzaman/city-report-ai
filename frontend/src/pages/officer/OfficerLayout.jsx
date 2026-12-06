import { LayoutDashboard, ClipboardList, User } from 'lucide-react'
import AppShell from '../../components/shared/AppShell'

const navItems = [
  { label: 'Dashboard', path: '/o/dashboard', icon: LayoutDashboard },
  { label: 'Complaints', path: '/o/complaints', icon: ClipboardList },
]

const mobileTabs = [
  { label: 'Home', path: '/o/dashboard', icon: LayoutDashboard },
  { label: 'Complaints', path: '/o/complaints', icon: ClipboardList },
  { label: 'Profile', path: '/o/profile', icon: User },
]

export default function OfficerLayout() {
  return <AppShell navItems={navItems} profilePath="/o/profile" mobileTabs={mobileTabs} />
}
