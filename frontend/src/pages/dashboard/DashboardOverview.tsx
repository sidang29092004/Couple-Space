import {
  ArrowRight,
  Bell,
  BarChart3,
  CalendarDays,
  Heart,
  Images,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DateBadge } from '../../components/common/DateBadge'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import type { DashboardData } from '../../types/shared-space'

function formattedDate(value: string) {
  return new Date(value).toLocaleDateString('vi-VN', {
    day: 'numeric',
    month: 'long',
  })
}

export function DashboardOverview() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setError('')
    setIsLoading(true)
    try {
      const { data } = await apiClient.get<{ dashboard: DashboardData }>(
        '/dashboard',
      )
      setDashboard(data.dashboard)
    } catch (loadError) {
      setError(
        apiErrorMessage(loadError, 'Không tải được tổng quan không gian.'),
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ dashboard: DashboardData }>('/dashboard')
      .then(({ data }) => {
        if (mounted) setDashboard(data.dashboard)
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setError(
            apiErrorMessage(loadError, 'Không tải được tổng quan không gian.'),
          )
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  if (isLoading) {
    return (
      <div className="mb-5 rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 text-sm text-[#806e70]">
        <span className="inline-flex items-center gap-3">
          <RefreshCw aria-hidden="true" className="animate-spin" size={16} />
          Đang tải tổng quan…
        </span>
      </div>
    )
  }

  if (error || !dashboard) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5">
        <p className="text-sm text-[#943f44]" role="alert">
          {error || 'Không tải được tổng quan.'}
        </p>
        <button
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#f8e8e7] px-4 text-sm font-semibold text-[#8e3d56]"
          onClick={() => void loadDashboard()}
          type="button"
        >
          <RefreshCw aria-hidden="true" size={15} />
          Thử lại
        </button>
      </div>
    )
  }

  return (
    <section aria-label="Tổng quan không gian chung" className="mb-6 space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a18d8f]">
            Hành trình của hai bạn
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[#9b405d]">
            {dashboard.daysTogether === null
              ? '—'
              : dashboard.daysTogether.toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-sm text-[#806e70]">
            {dashboard.daysTogether === null
              ? 'Thêm ngày bắt đầu yêu'
              : 'ngày bên nhau'}
          </p>
          <Link
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8e3d56] hover:underline"
            to="/calendar"
          >
            {dashboard.daysTogether === null ? 'Thêm ngày' : 'Mở lịch'}
            <ArrowRight aria-hidden="true" size={13} />
          </Link>
        </article>
        <article className="rounded-[1.5rem] border border-[#f0e5e0] bg-[#f8f1ed] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a18d8f]">
            Kỷ niệm tiếp theo
          </p>
          <p className="mt-2 text-lg font-semibold text-[#57444a]">
            {dashboard.nextAnniversary
              ? formattedDate(dashboard.nextAnniversary.startsAt)
              : 'Chưa đặt ngày'}
          </p>
          <p className="mt-1 text-sm text-[#806e70]">
            {dashboard.nextAnniversary
              ? `Còn ${dashboard.nextAnniversary.daysUntil} ngày`
              : 'Thêm ngày bắt đầu yêu trong lịch'}
          </p>
          <Link
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8e3d56] hover:underline"
            to="/calendar"
          >
            Xem lịch
            <ArrowRight aria-hidden="true" size={13} />
          </Link>
        </article>
        <article className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#f8e8e7] text-[#a54763]">
            <Sparkles aria-hidden="true" size={17} />
          </span>
          <h2 className="mt-3 text-sm font-semibold">Những điều đáng nhớ</h2>
          <p className="mt-1 text-sm leading-5 text-[#806e70]">
            Lưu sở thích, điều quan trọng và nhật ký của hai bạn.
          </p>
          <Link
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8e3d56] hover:underline"
            to="/memories"
          >
            Mở ghi nhớ
            <ArrowRight aria-hidden="true" size={13} />
          </Link>
        </article>
        <article className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#f8e8e7] text-[#a54763]">
            <Images aria-hidden="true" size={17} />
          </span>
          <h2 className="mt-3 text-sm font-semibold">Album ảnh</h2>
          <p className="mt-1 text-sm leading-5 text-[#806e70]">
            Cất những bức ảnh bạn muốn xem lại.
          </p>
          <Link
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8e3d56] hover:underline"
            to="/albums"
          >
            Mở album
            <ArrowRight aria-hidden="true" size={13} />
          </Link>
        </article>
      </div>

      <Link
        className="flex min-h-16 items-center justify-between gap-4 rounded-[1.5rem] border border-[#f0e5e0] bg-white px-5 py-4 transition hover:border-[#dfbdc5] hover:shadow-sm sm:px-6"
        to="/statistics"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fff4f1] text-[#a54763]"><BarChart3 aria-hidden="true" size={18} /></span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">Thống kê hành trình</span>
            <span className="mt-1 block text-xs leading-5 text-[#806e70]">Ngày bên nhau, buổi hẹn, địa điểm, ảnh chung và mục tiêu.</span>
          </span>
        </span>
        <span aria-hidden="true" className="shrink-0 text-lg text-[#a54763]">→</span>
      </Link>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <section className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a18d8f]">
                Sắp tới
              </p>
              <h2 className="mt-1 text-lg font-semibold">
                Ngày đặc biệt & lịch hẹn
              </h2>
            </div>
            <Link
              className="text-sm font-medium text-[#8e3d56] hover:underline"
              to="/calendar"
            >
              Mở lịch
            </Link>
          </div>
          {dashboard.upcomingEvents.length === 0 ? (
            <p className="mt-5 rounded-xl bg-[#fffaf7] px-4 py-5 text-sm leading-6 text-[#806e70]">
              Chưa có ngày nào sắp tới. Thêm sự kiện trong lịch để cùng lên kế
              hoạch.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#f3e9e5]">
              {dashboard.upcomingEvents.map((event) => (
                <li
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  key={event.id}
                >
                  <DateBadge date={event.startsAt} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {event.title}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1 text-xs text-[#907c80]">
                      {event.daysUntil === 0
                        ? 'Hôm nay'
                        : `Còn ${event.daysUntil} ngày`}
                      {event.reminderDue && (
                        <>
                          <span aria-hidden="true">·</span>
                          <Bell
                            aria-label="Nhắc bạn"
                            className="text-[#a54763]"
                            size={12}
                          />
                          <span className="text-[#a54763]">Nhắc bạn</span>
                        </>
                      )}
                    </span>
                  </span>
                  <CalendarDays
                    aria-hidden="true"
                    className="shrink-0 text-[#c58a99]"
                    size={16}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-[1.5rem] border border-[#f0e5e0] bg-[#f8f1ed] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a18d8f]">
                Khoảnh khắc được yêu thích
              </p>
              <h2 className="mt-1 text-lg font-semibold">Ảnh nổi bật</h2>
            </div>
            <Link
              className="text-sm font-medium text-[#8e3d56] hover:underline"
              to="/albums"
            >
              Mở album
            </Link>
          </div>
          {dashboard.featuredPhotos.length === 0 ? (
            <div className="mt-5 rounded-xl bg-white/70 px-4 py-5">
              <p className="text-sm leading-6 text-[#806e70]">
                Chưa có ảnh yêu thích. Mở album và đánh dấu ảnh bạn muốn xem
                lại.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {dashboard.featuredPhotos.map((photo) => (
                <Link
                  aria-label={photo.caption || 'Mở ảnh nổi bật trong album'}
                  className="group relative aspect-square overflow-hidden rounded-xl bg-white"
                  key={photo.id}
                  to="/albums"
                >
                  <img
                    alt={photo.caption || 'Ảnh nổi bật của hai bạn'}
                    className="size-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                    src={photo.imageUrl}
                  />
                  <span className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-white/90 text-[#a54763]">
                    <Heart aria-hidden="true" fill="currentColor" size={14} />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
