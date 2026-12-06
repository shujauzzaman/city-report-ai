import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

import Home from './pages/Home'
import Authentication from './pages/auth/Authentication'
import OTPVerification from './pages/auth/OTPVerification'
import SetPassword from './pages/auth/SetPassword'
import ProtectedRoute from './components/shared/ProtectedRoute'

// Role pages are code-split so each user only downloads the area they use.
const ProfilePage = lazy(() => import('./pages/shared/ProfilePage'))
// Admin routes
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const DepartmentDetail = lazy(() => import('./pages/admin/DepartmentDetail'))
const AdminUsersList = lazy(() => import('./pages/admin/AdminUsersList'))
const AdminReports = lazy(() => import('./pages/admin/AdminReports'))
// citizen routes
const CitizenLayout = lazy(() => import('./pages/citizen/CitizenLayout'))
const CitizenDashboard = lazy(() => import('./pages/citizen/CitizenDashboard'))
const SubmitComplaint = lazy(() => import('./pages/citizen/SubmitComplaint'))
const MyComplaints = lazy(() => import('./pages/citizen/MyComplaints'))
// officer routes
const OfficerLayout = lazy(() => import('./pages/officer/OfficerLayout'))
const OfficerDashboard = lazy(() => import('./pages/officer/OfficerDashboard'))
const OfficerComplaints = lazy(() => import('./pages/officer/OfficerComplaints'))
// worker routes
const WorkerLayout = lazy(() => import('./pages/worker/WorkerLayout'))
const WorkerDashboard = lazy(() => import('./pages/worker/WorkerDashboard'))
const WorkerTasks = lazy(() => import('./pages/worker/WorkerTasks'))

const Spinner = () => (
  <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
)

// Shown while a role layout chunk loads (same look as ProtectedRoute's loader).
const ScreenLoader = () => (
  <div className="min-h-screen bg-brand-surface flex items-center justify-center">
    <Spinner />
  </div>
)

// Shown inside the layout while a page chunk loads, so the sidebar stays put.
const page = (element) => (
  <Suspense fallback={<div className="flex justify-center py-16"><Spinner /></div>}>
    {element}
  </Suspense>
)

function App () {
  return (
    <Suspense fallback={<ScreenLoader />}>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/authenticate' element={<Authentication />} />
        <Route path="/verify-otp" element={<OTPVerification />} />
        <Route path="/set-password" element={<SetPassword />} />

        {/* admin */}
        <Route path="/a" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={page(<AdminDashboard />)} />
          <Route path="department/:name" element={page(<DepartmentDetail />)} />
          <Route path="users" element={page(<AdminUsers />)} />
          <Route path="reports" element={page(<AdminReports />)} />
          <Route path="/a/users/:role" element={page(<AdminUsersList />)} />
          <Route path="profile" element={page(<ProfilePage />)} />
        </Route>

        {/* citizen */}
        <Route path="/c" element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <CitizenLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={page(<CitizenDashboard />)} />
          <Route path="submit" element={page(<SubmitComplaint />)} />
          <Route path="complaints" element={page(<MyComplaints />)} />
          <Route path="profile" element={page(<ProfilePage />)} />
        </Route>

        {/* officer */}
        <Route path="/o" element={
          <ProtectedRoute allowedRoles={['officer']}>
            <OfficerLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={page(<OfficerDashboard />)} />
          <Route path="complaints" element={page(<OfficerComplaints />)} />
          <Route path="profile" element={page(<ProfilePage />)} />
        </Route>

        {/* worker */}
        <Route path="/w" element={
          <ProtectedRoute allowedRoles={['worker']}>
            <WorkerLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={page(<WorkerDashboard />)} />
          <Route path="tasks" element={page(<WorkerTasks />)} />
          <Route path="profile" element={page(<ProfilePage />)} />
        </Route>
      </Routes>
    </Suspense>
  )
}

export default App
