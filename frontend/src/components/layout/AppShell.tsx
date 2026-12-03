import {
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  LogOut,
  Search,
  User,
  X,
} from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/use-auth'
import {
  MOBILE_PRIMARY_ITEMS,
  NAV_GROUPS,
  filterNavGroups,
  isSecondaryRoute,
} from './navigation'

const SIDEBAR_STORAGE_KEY = 'couple-space:sidebar-collapsed'
const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches
      : true,
  )

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_MEDIA_QUERY)
    const handleChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches)
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  return isDesktop
}

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 whitespace-nowrap text-[11px] font-medium leading-3 transition ${
    isActive ? 'text-[#a54763]' : 'text-[#8a7779] hover:text-[#9b405d]'
  }`

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isDesktop = useIsDesktop()

  const [isCollapsed, setIsCollapsed] = useState(readInitialCollapsed)
  const [desktopQuery, setDesktopQuery] = useState('')
  const [mobileQuery, setMobileQuery] = useState('')
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false)

  const desktopSearchRef = useRef<HTMLInputElement>(null)

  const initials =
    user?.displayName.trim().slice(0, 1).toLocaleUpperCase() ?? '♡'

  const filteredDesktopGroups = useMemo(
    () => filterNavGroups(NAV_GROUPS, desktopQuery),
    [desktopQuery],
  )
  const filteredMobileGroups = useMemo(
    () => filterNavGroups(NAV_GROUPS, mobileQuery),
    [mobileQuery],
  )

  const isMoreTabActive =
    isMobileDrawerOpen || isSecondaryRoute(location.pathname)

  useEffect(() => {
    if (!isMobileDrawerOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMobileDrawerOpen])

  function toggleSidebar() {
    setIsCollapsed((previous) => {
      const next = !previous
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage write errors in restricted browser contexts.
      }
      if (next) setDesktopQuery('')
      return next
    })
  }

  function handleExpandForSearch() {
    setIsCollapsed(false)
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, 'false')
    } catch {
      // Ignore storage write errors in restricted browser contexts.
    }
    window.requestAnimationFrame(() => {
      desktopSearchRef.current?.focus()
    })
  }

  function closeMobileDrawer() {
    setIsMobileDrawerOpen(false)
    setMobileQuery('')
  }

  async function handleSignOut() {
    closeMobileDrawer()
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#fffaf7] text-[#35252a] lg:flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Thanh menu bên trái"
        className={`relative hidden shrink-0 flex-col border-r border-[#f0e5e0] bg-white/95 backdrop-blur transition-[width] duration-200 lg:sticky lg:top-0 lg:z-30 lg:flex lg:h-screen ${
          isCollapsed ? 'lg:w-[80px]' : 'lg:w-[264px]'
        }`}
      >
        <button
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Mở rộng thanh menu' : 'Thu gọn thanh menu'}
          className="absolute -right-3.5 top-6 z-10 flex size-7 items-center justify-center rounded-full border border-[#ead8d7] bg-white text-[#9b405d] shadow-sm transition hover:bg-[#fff4f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
          onClick={toggleSidebar}
          title={isCollapsed ? 'Mở rộng thanh menu' : 'Thu gọn thanh menu'}
          type="button"
        >
          {isCollapsed ? (
            <ChevronRight aria-hidden="true" size={15} />
          ) : (
            <ChevronLeft aria-hidden="true" size={15} />
          )}
        </button>

        {/* Brand Header */}
        <div
          className={`flex items-center px-4 pb-3 pt-4 ${
            isCollapsed ? 'justify-center' : 'gap-3'
          }`}
        >
          <Link
            aria-label="Couple Space - Trang chủ"
            className="flex min-w-0 items-center gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
            title="Couple Space"
            to="/dashboard"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f7dce2] text-[#a54763]">
              <Heart aria-hidden="true" fill="currentColor" size={18} />
            </span>
            {!isCollapsed && (
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold tracking-tight text-[#35252a]">
                  Couple Space
                </span>
                <span className="block truncate text-xs text-[#8a7779]">
                  Không gian hai người
                </span>
              </span>
            )}
          </Link>
        </div>

        {/* Search Input / Collapsed Trigger */}
        <div className="px-3 pb-1.5">
          {isCollapsed ? (
            <button
              aria-label="Tìm chức năng trong menu"
              className="mx-auto flex size-10 items-center justify-center rounded-xl bg-[#fff6f4] text-[#806e70] transition hover:bg-[#fff0ed] hover:text-[#9b405d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
              onClick={handleExpandForSearch}
              title="Tìm chức năng..."
              type="button"
            >
              <Search aria-hidden="true" size={17} />
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-[#f0e5e0] bg-[#fff6f4] px-3 py-1.5 transition focus-within:border-[#dfbdc5] focus-within:bg-white">
              <Search
                aria-hidden="true"
                className="shrink-0 text-[#9c878a]"
                size={15}
              />
              <input
                aria-label="Tìm chức năng trong menu"
                className="w-full min-w-0 bg-transparent text-[13px] text-[#35252a] placeholder:text-[#9c878a] focus:outline-none"
                onChange={(event) => setDesktopQuery(event.target.value)}
                placeholder="Tìm chức năng..."
                ref={desktopSearchRef}
                type="text"
                value={desktopQuery}
              />
              {desktopQuery && (
                <button
                  aria-label="Xóa từ khóa tìm menu"
                  className="shrink-0 rounded-full p-0.5 text-[#8a7779] transition hover:bg-[#f8e8e7] hover:text-[#9b405d]"
                  onClick={() => setDesktopQuery('')}
                  type="button"
                >
                  <X aria-hidden="true" size={14} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Main Navigation Links */}
        <nav
          aria-label="Điều hướng chính"
          className="flex-1 overflow-y-auto px-3 py-1 [scrollbar-color:#ead8d7_transparent] [scrollbar-width:thin]"
        >
          {filteredDesktopGroups.length === 0 ? (
            !isCollapsed && (
              <p className="px-3 py-3 text-xs text-[#8a7779]">
                Không tìm thấy chức năng phù hợp.
              </p>
            )
          ) : (
            <div className="space-y-1">
              {filteredDesktopGroups.map((group, groupIndex) => (
                <div key={group.id}>
                  {isCollapsed ? (
                    groupIndex > 0 && (
                      <div
                        aria-hidden="true"
                        className="mx-3 my-2 border-t border-[#f4eae6]"
                      />
                    )
                  ) : (
                    <p
                      className={`px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9c878a] ${
                        groupIndex === 0 ? 'pt-1' : 'pt-2.5'
                      }`}
                    >
                      {group.title}
                    </p>
                  )}

                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon
                      return (
                        <NavLink
                          aria-label={item.ariaLabel ?? item.label}
                          className={({ isActive }) =>
                            isCollapsed
                              ? `mx-auto flex size-10 items-center justify-center rounded-xl transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] ${
                                  isActive
                                    ? 'bg-[#a54763] text-white shadow-sm shadow-[#a54763]/20'
                                    : 'text-[#705d60] hover:bg-[#fff2ef] hover:text-[#9b405d]'
                                }`
                              : `flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] ${
                                  isActive
                                    ? 'bg-[#a54763] text-white shadow-sm shadow-[#a54763]/20'
                                    : 'text-[#705d60] hover:bg-[#fff2ef] hover:text-[#9b405d]'
                                }`
                          }
                          key={item.to}
                          title={isCollapsed ? item.label : undefined}
                          to={item.to}
                        >
                          <Icon
                            aria-hidden="true"
                            className="shrink-0"
                            size={17}
                          />
                          {!isCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </NavLink>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-1 border-t border-[#f0e5e0] p-2.5">
          <NavLink
            aria-label="Mở hồ sơ"
            className={({ isActive }) =>
              isCollapsed
                ? `mx-auto flex size-10 items-center justify-center rounded-xl transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] ${
                    isActive
                      ? 'bg-[#a54763] text-white shadow-sm shadow-[#a54763]/20'
                      : 'text-[#705d60] hover:bg-[#fff2ef] hover:text-[#9b405d]'
                  }`
                : `flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] ${
                    isActive
                      ? 'bg-[#a54763] text-white shadow-sm shadow-[#a54763]/20'
                      : 'text-[#705d60] hover:bg-[#fff2ef] hover:text-[#9b405d]'
                  }`
            }
            title={isCollapsed ? 'Hồ sơ & riêng tư' : undefined}
            to="/profile"
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    isActive
                      ? 'bg-white text-[#a54763]'
                      : 'border border-[#ead8d7] bg-[#fffaf7] text-[#9b405d]'
                  }`}
                >
                  {initials}
                </span>
                {!isCollapsed && (
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium">
                      {user?.displayName ?? 'Hồ sơ'}
                    </span>
                    <span
                      className={`block truncate text-[11px] ${
                        isActive ? 'text-white/85' : 'text-[#8a7779]'
                      }`}
                    >
                      Hồ sơ & riêng tư
                    </span>
                  </span>
                )}
              </>
            )}
          </NavLink>

          <button
            aria-label={isDesktop ? 'Đăng xuất' : undefined}
            className={
              isCollapsed
                ? 'mx-auto flex size-10 items-center justify-center rounded-xl text-[#806e70] transition hover:bg-[#fff0ed] hover:text-[#9b405d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]'
                : 'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium text-[#806e70] transition hover:bg-[#fff0ed] hover:text-[#9b405d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]'
            }
            onClick={() => void handleSignOut()}
            title="Đăng xuất"
            type="button"
          >
            <LogOut aria-hidden="true" className="shrink-0" size={17} />
            {!isCollapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Content Column */}
      <div className="min-w-0 flex-1">
        {/* Compact Mobile / Tablet Header */}
        <header className="sticky top-0 z-20 border-b border-[#f0e5e0] bg-[#fffaf7]/95 backdrop-blur lg:hidden">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
            <Link
              aria-label="Couple Space - Trang chủ"
              className="flex shrink-0 items-center gap-3"
              to="/dashboard"
            >
              <span className="flex size-10 items-center justify-center rounded-2xl bg-[#f7dce2] text-[#a54763]">
                <Heart aria-hidden="true" fill="currentColor" size={19} />
              </span>
              <span className="text-[15px] font-semibold tracking-tight sm:text-base">
                Couple Space
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <Link
                aria-label="Mở hồ sơ"
                className="flex size-10 items-center justify-center rounded-full border border-[#ead8d7] bg-white text-sm font-semibold text-[#9b405d]"
                to="/profile"
              >
                {initials}
              </Link>
              <button
                aria-label={!isDesktop ? 'Đăng xuất' : undefined}
                className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-medium text-[#806e70] transition hover:bg-[#fff0ed] hover:text-[#9b405d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
                onClick={() => void handleSignOut()}
                title="Đăng xuất"
                type="button"
              >
                <LogOut aria-hidden="true" size={16} />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12 lg:pt-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Bar (5 spacious tabs) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-[#f0e5e0] bg-white/95 px-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-20px_rgba(94,53,64,0.35)] backdrop-blur lg:hidden"
      >
        {MOBILE_PRIMARY_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              aria-label={item.ariaLabel ?? item.label}
              className={mobileLinkClass}
              key={item.to}
              onClick={closeMobileDrawer}
              to={item.to}
            >
              <Icon aria-hidden="true" size={19} />
              <span>{item.shortLabel ?? item.label}</span>
            </NavLink>
          )
        })}

        <button
          aria-controls="mobile-more-menu"
          aria-expanded={isMobileDrawerOpen}
          aria-label="Mở menu chức năng"
          className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 whitespace-nowrap text-[11px] font-medium leading-3 transition ${
            isMoreTabActive
              ? 'text-[#a54763]'
              : 'text-[#8a7779] hover:text-[#9b405d]'
          }`}
          onClick={() => setIsMobileDrawerOpen((open) => !open)}
          type="button"
        >
          <LayoutGrid aria-hidden="true" size={19} />
          <span>Thêm</span>
        </button>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {isMobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-[#35252a]/35 backdrop-blur-[2px] lg:hidden"
          onClick={closeMobileDrawer}
        >
          <div
            aria-label="Tất cả chức năng"
            aria-modal="true"
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-[1.75rem] border-t border-[#f0e5e0] bg-[#fffaf7] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl"
            id="mobile-more-menu"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#e4d2d0]" />

            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#35252a]">
                  Tất cả chức năng
                </h2>
                <p className="text-xs text-[#8a7779]">
                  Chọn mục bạn muốn mở trong Couple Space
                </p>
              </div>
              <button
                aria-label="Đóng menu chức năng"
                className="flex size-9 items-center justify-center rounded-full border border-[#ead8d7] bg-white text-[#806e70] transition hover:bg-[#fff0ed] hover:text-[#9b405d]"
                onClick={closeMobileDrawer}
                type="button"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>

            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#f0e5e0] bg-white px-3 py-2.5 focus-within:border-[#dfbdc5]">
              <Search
                aria-hidden="true"
                className="shrink-0 text-[#9c878a]"
                size={16}
              />
              <input
                aria-label="Tìm chức năng trên di động"
                className="w-full min-w-0 bg-transparent text-sm text-[#35252a] placeholder:text-[#9c878a] focus:outline-none"
                onChange={(event) => setMobileQuery(event.target.value)}
                placeholder="Tìm chức năng..."
                type="text"
                value={mobileQuery}
              />
              {mobileQuery && (
                <button
                  aria-label="Xóa tìm kiếm"
                  className="shrink-0 rounded-full p-0.5 text-[#8a7779] hover:bg-[#f8e8e7]"
                  onClick={() => setMobileQuery('')}
                  type="button"
                >
                  <X aria-hidden="true" size={14} />
                </button>
              )}
            </div>

            {filteredMobileGroups.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#8a7779]">
                Không tìm thấy chức năng phù hợp.
              </p>
            ) : (
              <div className="space-y-4">
                {filteredMobileGroups.map((group) => (
                  <div key={group.id}>
                    <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[#9c878a]">
                      {group.title}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {group.items.map((item) => {
                        const Icon = item.icon
                        return (
                          <NavLink
                            className={({ isActive }) =>
                              `flex min-h-12 items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition ${
                                isActive
                                  ? 'border-[#a54763] bg-[#a54763] text-white shadow-sm shadow-[#a54763]/20'
                                  : 'border-[#f0e5e0] bg-white text-[#5d4b4e] hover:border-[#dfbdc5] hover:bg-[#fff4f1]'
                              }`
                            }
                            key={item.to}
                            onClick={closeMobileDrawer}
                            to={item.to}
                          >
                            <Icon
                              aria-hidden="true"
                              className="shrink-0"
                              size={17}
                            />
                            <span className="truncate">{item.label}</span>
                          </NavLink>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#f0e5e0] pt-4">
              <NavLink
                className={({ isActive }) =>
                  `flex min-h-11 items-center justify-center gap-2 rounded-2xl border px-3 text-sm font-medium transition ${
                    isActive
                      ? 'border-[#a54763] bg-[#a54763] text-white'
                      : 'border-[#ead8d7] bg-white text-[#5d4b4e]'
                  }`
                }
                onClick={closeMobileDrawer}
                to="/profile"
              >
                <User aria-hidden="true" size={16} />
                <span>Hồ sơ</span>
              </NavLink>
              <button
                className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-[#ead8d7] bg-white px-3 text-sm font-medium text-[#806e70] transition hover:bg-[#fff0ed] hover:text-[#9b405d]"
                onClick={() => void handleSignOut()}
                type="button"
              >
                <LogOut aria-hidden="true" size={16} />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
