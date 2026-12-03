import { Heart } from 'lucide-react'
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import App from '../App'
import { AuthProvider } from '../contexts/AuthContext'
import { useAuth } from '../contexts/use-auth'
import { AuthPage } from '../pages/auth/AuthPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { DatesPage } from '../pages/dates/DatesPage'
import { FundPage } from '../pages/fund/FundPage'
import { FunPage } from '../pages/fun/FunPage'
import { BucketListPage } from '../pages/bucket-list/BucketListPage'
import { AlbumsPage } from '../pages/albums/AlbumsPage'
import { CalendarPage } from '../pages/calendar/CalendarPage'
import { InvitationPage } from '../pages/couple/InvitationPage'
import { LoveCarePage } from '../pages/love-care/LoveCarePage'
import { MemoriesPage } from '../pages/memories/MemoriesPage'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { StatisticsPage } from '../pages/statistics/StatisticsPage'

function RequireAuth() {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fffaf7] px-5 text-[#765f65]">
        <p className="inline-flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-sm">
          <Heart
            aria-hidden="true"
            className="animate-pulse text-[#a54763]"
            fill="currentColor"
            size={18}
          />
          Đang mở không gian của bạn…
        </p>
      </main>
    )
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`
    return (
      <Navigate
        replace
        to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
      />
    )
  }

  return <Outlet />
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<App />} path="/" />
          <Route element={<AuthPage mode="login" />} path="/login" />
          <Route element={<AuthPage mode="register" />} path="/register" />
          <Route element={<RequireAuth />}>
            <Route element={<DashboardPage />} path="/dashboard" />
            <Route element={<MemoriesPage />} path="/memories" />
            <Route element={<CalendarPage />} path="/calendar" />
            <Route element={<DatesPage />} path="/dates" />
            <Route element={<FundPage />} path="/funds" />
            <Route element={<FunPage />} path="/fun" />
            <Route element={<BucketListPage />} path="/bucket-list" />
            <Route element={<AlbumsPage />} path="/albums" />
            <Route element={<ProfilePage />} path="/profile" />
            <Route element={<LoveCarePage />} path="/love-care" />
            <Route element={<StatisticsPage />} path="/statistics" />
            <Route element={<InvitationPage />} path="/invite/:token" />
          </Route>
          <Route element={<Navigate replace to="/" />} path="*" />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
