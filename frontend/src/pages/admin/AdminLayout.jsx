import { LayoutDashboard, Users, FileText, User } from 'lucide-react'
import AppShell from '../../components/shared/AppShell'

const navItems = [
  { label: 'Dashboard', path: '/a/dashboard', icon: LayoutDashboard },
  { label: 'User Management', path: '/a/users', icon: Users },
  { label: 'Reports', path: '/a/reports', icon: FileText },
]

const mobileTabs = [
  { label: 'Home', path: '/a/dashboard', icon: LayoutDashboard },
  { label: 'Users', path: '/a/users', icon: Users },
  { label: 'Reports', path: '/a/reports', icon: FileText },
  { label: 'Profile', path: '/a/profile', icon: User },
]

export default function AdminLayout() {
  return <AppShell navItems={navItems} profilePath="/a/profile" mobileTabs={mobileTabs} />
}
