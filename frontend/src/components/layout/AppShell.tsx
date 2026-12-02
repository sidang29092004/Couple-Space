import {
  BookHeart,
  CalendarDays,
  Heart,
  Home,
  Images,
  LogOut,
  UserRound,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/use-auth'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] ${
    isActive
      ? 'bg-[#f8e8e7] text-[#9b405d]'
      : 'text-[#806e70] hover:bg-[#fff4f1] hover:text-[#9b405d]'
  }`

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const initials =
    user?.displayName.trim().slice(0, 1).toLocaleUpperCase() ?? '♡'

  async function handleSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#fffaf7] text-[#35252a]">
      <header className="sticky top-0 z-20 border-b border-[#f0e5e0] bg-[#fffaf7]/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:h-[72px] sm:px-8">
          <Link
            aria-label="Couple Space - Trang chủ"
            className="flex items-center gap-3"
            to="/dashboard"
          >
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#f7dce2] text-[#a54763]">
              <Heart aria-hidden="true" fill="currentColor" size={19} />
            </span>
            <span className="text-[15px] font-semibold tracking-tight sm:text-base">
              Couple Space
            </span>
          </Link>

          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-1 lg:flex"
          >
            <NavLink className={linkClass} to="/dashboard">
              <Home aria-hidden="true" size={16} />
              Không gian
            </NavLink>
            <NavLink className={linkClass} to="/memories">
              <BookHeart aria-hidden="true" size={16} />
              Ghi nhớ
            </NavLink>
            <NavLink className={linkClass} to="/calendar">
              <CalendarDays aria-hidden="true" size={16} />
              Lịch chung
            </NavLink>
            <NavLink className={linkClass} to="/albums">
              <Images aria-hidden="true" size={16} />
              Album
            </NavLink>
            <NavLink className={linkClass} to="/profile">
              <UserRound aria-hidden="true" size={16} />
              Hồ sơ
            </NavLink>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              aria-label="Mở hồ sơ"
              className="flex size-10 items-center justify-center rounded-full border border-[#ead8d7] bg-white text-sm font-semibold text-[#9b405d]"
              to="/profile"
            >
              {initials}
            </Link>
            <button
              aria-label="Đăng xuất"
              className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-[#806e70] transition hover:bg-[#fff0ed] hover:text-[#9b405d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
              onClick={() => void handleSignOut()}
              type="button"
            >
              <LogOut aria-hidden="true" size={16} />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-8 sm:pt-12 lg:pb-16">
        {children}
      </main>

      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-[#f0e5e0] bg-white/95 px-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-20px_rgba(94,53,64,0.35)] backdrop-blur lg:hidden"
      >
        <NavLink
          aria-label="Không gian"
          className={({ isActive }) =>
            `flex min-h-12 flex-col items-center justify-center gap-1 whitespace-nowrap text-[10px] font-medium leading-3 sm:text-[11px] ${isActive ? 'text-[#a54763]' : 'text-[#8a7779]'}`
          }
          to="/dashboard"
        >
          <Home aria-hidden="true" size={18} />
          Không gian
        </NavLink>
        <NavLink
          aria-label="Ghi nhớ"
          className={({ isActive }) =>
            `flex min-h-12 flex-col items-center justify-center gap-1 whitespace-nowrap text-[10px] font-medium leading-3 sm:text-[11px] ${isActive ? 'text-[#a54763]' : 'text-[#8a7779]'}`
          }
          to="/memories"
        >
          <BookHeart aria-hidden="true" size={18} />
          Ghi nhớ
        </NavLink>
        <NavLink
          aria-label="Lịch chung"
          className={({ isActive }) =>
            `flex min-h-12 flex-col items-center justify-center gap-1 whitespace-nowrap text-[10px] font-medium leading-3 sm:text-[11px] ${isActive ? 'text-[#a54763]' : 'text-[#8a7779]'}`
          }
          to="/calendar"
        >
          <CalendarDays aria-hidden="true" size={18} />
          Lịch chung
        </NavLink>
        <NavLink
          aria-label="Album ảnh"
          className={({ isActive }) =>
            `flex min-h-12 flex-col items-center justify-center gap-1 whitespace-nowrap text-[10px] font-medium leading-3 sm:text-[11px] ${isActive ? 'text-[#a54763]' : 'text-[#8a7779]'}`
          }
          to="/albums"
        >
          <Images aria-hidden="true" size={18} />
          Album
        </NavLink>
        <NavLink
          aria-label="Hồ sơ"
          className={({ isActive }) =>
            `flex min-h-12 flex-col items-center justify-center gap-1 whitespace-nowrap text-[10px] font-medium leading-3 sm:text-[11px] ${isActive ? 'text-[#a54763]' : 'text-[#8a7779]'}`
          }
          to="/profile"
        >
          <UserRound aria-hidden="true" size={18} />
          Hồ sơ
        </NavLink>
      </nav>
    </div>
  )
}
