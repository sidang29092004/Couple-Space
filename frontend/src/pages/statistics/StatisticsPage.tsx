import {
  ArrowLeft,
  CalendarCheck2,
  Heart,
  Images,
  ListChecks,
  MapPin,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../../components/layout/AppShell'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import type { CoupleStatistics } from '../../types/statistics'

const cardClass = 'rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 sm:p-6'

function displayStartDate(value: string | null) {
  if (!value) return null
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString('vi-VN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function StatisticsPage() {
  const [statistics, setStatistics] = useState<CoupleStatistics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadStatistics() {
    setIsLoading(true)
    setError('')
    try {
      const { data } = await apiClient.get<{ statistics: CoupleStatistics }>('/statistics')
      setStatistics(data.statistics)
    } catch (loadError) {
      setError(apiErrorMessage(loadError, 'Không tải được thống kê của hai bạn.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ statistics: CoupleStatistics }>('/statistics')
      .then(({ data }) => {
        if (mounted) setStatistics(data.statistics)
      })
      .catch((loadError: unknown) => {
        if (mounted) setError(apiErrorMessage(loadError, 'Không tải được thống kê của hai bạn.'))
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const metrics = statistics
    ? [
        { label: 'Buổi hẹn đã hoàn thành', value: statistics.completedDatesCount, icon: CalendarCheck2, href: '/dates' },
        { label: 'Địa điểm đã ghé', value: statistics.visitedPlacesCount, icon: MapPin, href: '/dates' },
        { label: 'Ảnh trong album chung', value: statistics.sharedPhotoCount, icon: Images, href: '/albums' },
        { label: 'Mục tiêu đã hoàn thành', value: statistics.completedGoalsCount, icon: ListChecks, href: '/bucket-list' },
      ]
    : []

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl">
        <Link className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-[#8e3d56] hover:bg-[#fff0ed]" to="/dashboard">
          <ArrowLeft aria-hidden="true" size={16} />Về không gian
        </Link>
        <header className="mt-4 rounded-[1.75rem] bg-gradient-to-br from-[#f8e8e7] via-[#fff7f3] to-white p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#a54763] shadow-sm"><Sparkles aria-hidden="true" size={21} /></span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.13em] text-[#a54763]">STAT01–STAT05</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Hành trình của hai bạn</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#806e70]">Những con số này được tổng hợp từ ngày hẹn hoàn thành, địa điểm gắn với buổi hẹn, album chung và mục tiêu đã hoàn thành.</p>
            </div>
          </div>
        </header>

        {isLoading ? (
          <div className={`${cardClass} mt-5`} role="status"><span className="inline-flex items-center gap-3 text-sm text-[#806e70]"><RefreshCw aria-hidden="true" className="animate-spin" size={16} />Đang tải thống kê…</span></div>
        ) : error || !statistics ? (
          <div className={`${cardClass} mt-5 flex flex-wrap items-center justify-between gap-4`}>
            <p className="text-sm leading-6 text-[#943f44]" role="alert">{error || 'Không có dữ liệu thống kê.'}</p>
            <button className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#f8e8e7] px-4 text-sm font-semibold text-[#8e3d56]" onClick={() => void loadStatistics()} type="button"><RefreshCw aria-hidden="true" size={15} />Thử lại</button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <section aria-label="Ngày bên nhau" className={`${cardClass} flex items-center gap-4 bg-[#fffaf7]`}>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]"><Heart aria-hidden="true" fill="currentColor" size={20} /></span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#806e70]">Hai bạn đã bên nhau</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[#9b405d]">{statistics.daysTogether === null ? 'Chưa đặt ngày' : `${statistics.daysTogether.toLocaleString('vi-VN')} ngày`}</p>
                <p className="mt-1 text-xs leading-5 text-[#907c80]">{statistics.relationshipStartDate ? `Bắt đầu từ ${displayStartDate(statistics.relationshipStartDate)}` : 'Thêm ngày bắt đầu yêu trong lịch chung để xem con số này.'}</p>
              </div>
            </section>

            <section aria-label="Thống kê hoạt động" className="grid gap-3 sm:grid-cols-2">
              {metrics.map(({ label, value, icon: Icon, href }) => (
                <Link className={`${cardClass} group transition hover:border-[#dfbdc5] hover:shadow-sm`} key={label} to={href}>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#fff4f1] text-[#a54763]"><Icon aria-hidden="true" size={18} /></span>
                  <p className="mt-4 text-3xl font-semibold tracking-tight text-[#49373d]">{value.toLocaleString('vi-VN')}</p>
                  <p className="mt-1 text-sm text-[#806e70]">{label}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#8e3d56]">Mở nội dung <span aria-hidden="true" className="transition group-hover:translate-x-0.5">→</span></span>
                </Link>
              ))}
            </section>

            <p className="px-1 text-xs leading-5 text-[#907c80]">Chỉ dữ liệu thuộc không gian cặp đôi đang hoạt động được tính. Ảnh riêng tư không nằm trong thống kê ảnh chung.</p>
          </div>
        )}
      </div>
    </AppShell>
  )
}
