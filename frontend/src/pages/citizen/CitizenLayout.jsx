import { LayoutDashboard, FilePlus, FileText, User } from 'lucide-react'
import AppShell from '../../components/shared/AppShell'

const navItems = [
  { label: 'Dashboard', path: '/c/dashboard', icon: LayoutDashboard },
  { label: 'Submit Complaint', path: '/c/submit', icon: FilePlus },
  { label: 'My Complaints', path: '/c/complaints', icon: FileText },
]

const mobileTabs = [
  { label: 'Home', path: '/c/dashboard', icon: LayoutDashboard },
  { label: 'Report', path: '/c/submit', icon: FilePlus },
  { label: 'Complaints', path: '/c/complaints', icon: FileText },
  { label: 'Profile', path: '/c/profile', icon: User },
]

export default function CitizenLayout() {
  return <AppShell navItems={navItems} profilePath="/c/profile" mobileTabs={mobileTabs} />
}
