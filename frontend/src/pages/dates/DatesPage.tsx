import {
  CalendarHeart,
  Check,
  Compass,
  Heart,
  LocateFixed,
  MapPin,
  MapPinned,
  Plus,
  Shuffle,
  Star,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { AppShell } from '../../components/layout/AppShell'
import { CoupleRequiredState } from '../../components/common/CoupleRequiredState'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import { createRequestKey } from '../../utils/request-key'
import type {
  DatePlace,
  DatePlaceCategory,
  DatePlan,
  DatePlanStatus,
} from '../../types/dates'

type PageTab = 'discover' | 'plans' | 'history'
type PlanFilter = 'ALL' | 'PLANNED' | 'COMPLETED' | 'CANCELLED'

const categories: Array<{ value: DatePlaceCategory; label: string }> = [
  { value: 'CAFE', label: 'Cà phê' },
  { value: 'RESTAURANT', label: 'Ăn uống' },
  { value: 'ENTERTAINMENT', label: 'Vui chơi' },
  { value: 'CINEMA', label: 'Rạp phim' },
  { value: 'TRAVEL', label: 'Du lịch' },
  { value: 'OTHER', label: 'Khác' },
]

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-xl border border-[#eadbd8] bg-white px-3.5 py-2.5 text-sm text-[#35252a] outline-none transition placeholder:text-[#aa999b] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'
const buttonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#a54763] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#ead8d7] bg-white px-4 py-2 text-sm font-semibold text-[#8e3d56] transition hover:bg-[#fff4f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'

function formatMoney(value: number | null): string {
  return value === null
    ? 'Chưa rõ'
    : `${new Intl.NumberFormat('vi-VN').format(value)} đ`
}

function formatBudget(minimum: number | null, maximum: number | null): string {
  if (minimum === null && maximum === null) return 'Chưa có ngân sách'
  if (minimum === null) return `Tối đa ${formatMoney(maximum)}`
  if (maximum === null || maximum === minimum)
    return `Từ ${formatMoney(minimum)}`
  return `${formatMoney(minimum)} – ${formatMoney(maximum)}`
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('vi-VN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function localDateTimeValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function statusLabel(status: DatePlanStatus): string {
  if (status === 'COMPLETED') return 'Đã đi hẹn'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Sắp tới'
}

export function DatesPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<PageTab>('discover')
  const [planFilter, setPlanFilter] = useState<PlanFilter>('ALL')
  const [places, setPlaces] = useState<DatePlace[]>([])
  const [recommendations, setRecommendations] = useState<DatePlace[]>([])
  const [plans, setPlans] = useState<DatePlan[]>([])
  const [hasCouple, setHasCouple] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [origin, setOrigin] = useState({ latitude: '', longitude: '' })
  const [locationNotice, setLocationNotice] = useState('')
  const [filters, setFilters] = useState({
    category: '' as DatePlaceCategory | '',
    area: '',
    maxBudgetVnd: '',
    maxDistanceKm: '',
    savedOnly: false,
  })
  const [placeDraft, setPlaceDraft] = useState({
    name: '',
    category: 'CAFE' as DatePlaceCategory,
    area: '',
    address: '',
    description: '',
    minBudgetVnd: '',
    maxBudgetVnd: '',
    latitude: '',
    longitude: '',
  })
  const [reviewPlaceId, setReviewPlaceId] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [randomPlace, setRandomPlace] = useState<DatePlace | null>(null)
  const [planDraft, setPlanDraft] = useState({
    title: '',
    scheduledAt: '',
    budgetVnd: '',
    notes: '',
    placeId: '',
  })
  const [planRequestKey, setPlanRequestKey] = useState(createRequestKey)
  const [placeRequestKey, setPlaceRequestKey] = useState(createRequestKey)

  async function loadPlaces(query = '') {
    const { data } = await apiClient.get<{ places: DatePlace[] }>(
      `/dates/places${query}`,
    )
    setPlaces(data.places)
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ couple: { id: string } | null }>('/couples/me')
      .then(async ({ data: coupleData }) => {
        if (!mounted) return
        if (!coupleData.couple) {
          setHasCouple(false)
          return
        }
        setHasCouple(true)
        const [placesResponse, recommendationsResponse, plansResponse] =
          await Promise.all([
            apiClient.get<{ places: DatePlace[] }>('/dates/places'),
            apiClient.get<{ places: DatePlace[] }>(
              '/dates/places/recommendations',
            ),
            apiClient.get<{ plans: DatePlan[] }>('/dates/plans'),
          ])
        if (!mounted) return
        setPlaces(placesResponse.data.places)
        setRecommendations(recommendationsResponse.data.places)
        setPlans(plansResponse.data.plans)
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setError(apiErrorMessage(loadError, 'Không tải được dữ liệu hẹn hò.'))
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  async function loadRecommendations() {
    try {
      const { data } = await apiClient.get<{ places: DatePlace[] }>(
        '/dates/places/recommendations',
      )
      setRecommendations(data.places)
    } catch (loadError) {
      setError(apiErrorMessage(loadError, 'Không tải được gợi ý địa điểm.'))
    }
  }

  function buildFilterQuery(): string {
    const query = new URLSearchParams()
    if (filters.category) query.set('category', filters.category)
    if (filters.area.trim()) query.set('area', filters.area.trim())
    if (filters.maxBudgetVnd) query.set('maxBudgetVnd', filters.maxBudgetVnd)
    if (filters.savedOnly) query.set('savedOnly', 'true')
    if (origin.latitude && origin.longitude) {
      query.set('latitude', origin.latitude)
      query.set('longitude', origin.longitude)
      if (filters.maxDistanceKm)
        query.set('maxDistanceKm', filters.maxDistanceKm)
    }
    const encoded = query.toString()
    return encoded ? `?${encoded}` : ''
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      await loadPlaces(buildFilterQuery())
    } catch (searchError) {
      setError(apiErrorMessage(searchError, 'Không lọc được địa điểm.'))
    }
  }

  function handleUseMyLocation() {
    setError('')
    setLocationNotice('')
    if (!navigator.geolocation) {
      setLocationNotice(
        'Trình duyệt này chưa hỗ trợ lấy vị trí. Bạn vẫn có thể lọc theo khu vực.',
      )
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin({
          latitude: coords.latitude.toFixed(6),
          longitude: coords.longitude.toFixed(6),
        })
        setLocationNotice(
          'Đã chọn vị trí hiện tại. Nhấn “Lọc địa điểm” để áp dụng khoảng cách.',
        )
      },
      () =>
        setLocationNotice(
          'Chưa lấy được vị trí. Hãy cho phép truy cập hoặc tìm theo khu vực.',
        ),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  async function handleCreatePlace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusyId('new-place')
    try {
      const optionalInteger = (value: string) =>
        value.trim() ? Number(value) : null
      const optionalCoordinate = (value: string) =>
        value.trim() ? Number(value) : null
      await apiClient.post(
        '/dates/places',
        {
          ...placeDraft,
          minBudgetVnd: optionalInteger(placeDraft.minBudgetVnd),
          maxBudgetVnd: optionalInteger(placeDraft.maxBudgetVnd),
          latitude: optionalCoordinate(placeDraft.latitude),
          longitude: optionalCoordinate(placeDraft.longitude),
        },
        { headers: { 'Idempotency-Key': placeRequestKey } },
      )
      setPlaceRequestKey(createRequestKey())
      setPlaceDraft({
        name: '',
        category: 'CAFE',
        area: '',
        address: '',
        description: '',
        minBudgetVnd: '',
        maxBudgetVnd: '',
        latitude: '',
        longitude: '',
      })
      await loadPlaces()
      await loadRecommendations()
      setNotice('Đã thêm địa điểm vào bộ sưu tập chung.')
    } catch (createError) {
      setError(apiErrorMessage(createError, 'Chưa thêm được địa điểm.'))
    } finally {
      setBusyId('')
    }
  }

  async function handleSaveToggle(place: DatePlace) {
    setError('')
    setNotice('')
    setBusyId(place.id)
    try {
      if (place.savedByMe) {
        await apiClient.delete(`/dates/places/${place.id}/saved`)
      } else {
        await apiClient.put(`/dates/places/${place.id}/saved`)
      }
      await loadPlaces(buildFilterQuery())
      await loadRecommendations()
      setNotice(
        place.savedByMe
          ? 'Đã bỏ lưu địa điểm.'
          : 'Đã lưu địa điểm cho riêng bạn.',
      )
    } catch (saveError) {
      setError(
        apiErrorMessage(saveError, 'Chưa cập nhật được địa điểm đã lưu.'),
      )
    } finally {
      setBusyId('')
    }
  }

  async function handleSaveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reviewPlaceId) return
    setError('')
    setNotice('')
    setBusyId(reviewPlaceId)
    try {
      await apiClient.put(`/dates/places/${reviewPlaceId}/review`, {
        rating: reviewRating,
        comment: reviewComment,
      })
      setReviewPlaceId('')
      setReviewComment('')
      await loadPlaces(buildFilterQuery())
      await loadRecommendations()
      setNotice('Đã lưu đánh giá của bạn.')
    } catch (reviewError) {
      setError(apiErrorMessage(reviewError, 'Chưa lưu được đánh giá.'))
    } finally {
      setBusyId('')
    }
  }

  function startPlan(place?: DatePlace) {
    setPlanDraft((draft) => ({
      ...draft,
      title: place ? `Hẹn hò tại ${place.name}` : draft.title,
      placeId: place?.id ?? draft.placeId,
    }))
    setTab('plans')
  }

  async function handleCreatePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusyId('new-plan')
    try {
      await apiClient.post(
        '/dates/plans',
        {
          ...planDraft,
          scheduledAt: new Date(planDraft.scheduledAt).toISOString(),
          budgetVnd: planDraft.budgetVnd.trim()
            ? Number(planDraft.budgetVnd)
            : null,
          placeId: planDraft.placeId || null,
        },
        { headers: { 'Idempotency-Key': planRequestKey } },
      )
      setPlanRequestKey(createRequestKey())
      setPlanDraft({
        title: '',
        scheduledAt: localDateTimeValue(
          new Date(Date.now() + 24 * 60 * 60 * 1000),
        ),
        budgetVnd: '',
        notes: '',
        placeId: '',
      })
      const { data } = await apiClient.get<{ plans: DatePlan[] }>(
        '/dates/plans',
      )
      setPlans(data.plans)
      setNotice('Đã thêm kế hoạch hẹn hò vào lịch của hai bạn.')
    } catch (createError) {
      setError(apiErrorMessage(createError, 'Chưa tạo được kế hoạch.'))
    } finally {
      setBusyId('')
    }
  }

  async function updatePlanStatus(plan: DatePlan, status: DatePlanStatus) {
    setError('')
    setNotice('')
    setBusyId(plan.id)
    try {
      await apiClient.patch(`/dates/plans/${plan.id}`, { status })
      const { data } = await apiClient.get<{ plans: DatePlan[] }>(
        '/dates/plans',
      )
      setPlans(data.plans)
      await loadPlaces()
      setNotice(
        status === 'COMPLETED'
          ? 'Đã lưu buổi hẹn vào lịch sử.'
          : 'Đã cập nhật kế hoạch.',
      )
    } catch (updateError) {
      setError(apiErrorMessage(updateError, 'Chưa cập nhật được kế hoạch.'))
    } finally {
      setBusyId('')
    }
  }

  async function handleRandomPlace() {
    setError('')
    setNotice('')
    try {
      const { data } = await apiClient.get<{ place: DatePlace }>(
        `/dates/places/random${buildFilterQuery()}`,
      )
      setRandomPlace(data.place)
    } catch (randomError) {
      setError(apiErrorMessage(randomError, 'Chưa chọn được địa điểm phù hợp.'))
    }
  }

  const shownPlans = plans.filter((plan) => {
    if (tab === 'history') return plan.status === 'COMPLETED'
    if (planFilter === 'ALL') return plan.status !== 'COMPLETED'
    return plan.status === planFilter
  })
  const planPlaces = Array.from(
    new Map(
      [...places, ...recommendations].map((place) => [place.id, place]),
    ).values(),
  )

  return (
    <AppShell>
      {hasCouple === false ? (
        <CoupleRequiredState feature="Địa điểm hẹn hò" />
      ) : isLoading ? (
        <p
          aria-live="polite"
          className="rounded-3xl border border-[#f0e5e0] bg-white p-6 text-sm text-[#806e70]"
        >
          Đang tải địa điểm và kế hoạch…
        </p>
      ) : (
        <div className="space-y-6 sm:space-y-8">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-[#f8e8e7] px-3 py-1.5 text-xs font-semibold text-[#9b405d]">
                <CalendarHeart aria-hidden="true" size={15} />
                Cùng chọn điều muốn làm
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Hẹn hò & địa điểm
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#806e70] sm:text-base">
                Lưu nơi hai bạn muốn ghé, xem đánh giá và biến ý tưởng thành một
                buổi hẹn cụ thể.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-medium text-[#806e70]">
              <span className="rounded-full border border-[#eadbd8] bg-white px-3 py-2">
                {places.length} địa điểm đang lọc
              </span>
              <span className="rounded-full border border-[#eadbd8] bg-white px-3 py-2">
                {plans.filter((plan) => plan.status === 'PLANNED').length} kế
                hoạch sắp tới
              </span>
            </div>
          </header>

          {error && (
            <p
              aria-live="assertive"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              aria-live="polite"
              className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {notice}
            </p>
          )}

          <nav
            aria-label="Mục hẹn hò"
            className="flex gap-2 overflow-x-auto rounded-2xl border border-[#f0e5e0] bg-white p-1.5"
          >
            {(
              [
                ['discover', 'Khám phá'],
                ['plans', 'Kế hoạch'],
                ['history', 'Lịch sử'],
              ] as const
            ).map(([value, label]) => (
              <button
                aria-current={tab === value ? 'page' : undefined}
                className={`min-h-10 shrink-0 rounded-xl px-4 text-sm font-semibold transition ${tab === value ? 'bg-[#f8e8e7] text-[#9b405d]' : 'text-[#806e70] hover:bg-[#fff8f6]'}`}
                key={value}
                onClick={() => setTab(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </nav>

          {tab === 'discover' && (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <section className="min-w-0 space-y-5">
                <div className="rounded-3xl border border-[#f0e5e0] bg-white p-4 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h2 className="flex items-center gap-2 text-lg font-semibold">
                        <Compass
                          aria-hidden="true"
                          className="text-[#a54763]"
                          size={20}
                        />
                        Bộ lọc địa điểm
                      </h2>
                      <p className="mt-1 text-sm leading-5 text-[#806e70]">
                        Tìm trong danh sách do hai bạn lưu. Chưa có dịch vụ tìm
                        địa điểm bên ngoài.
                      </p>
                    </div>
                    <button
                      className={secondaryButtonClass}
                      onClick={() => void handleUseMyLocation()}
                      type="button"
                    >
                      <LocateFixed aria-hidden="true" size={16} />
                      Dùng vị trí hiện tại
                    </button>
                  </div>
                  {locationNotice && (
                    <p
                      aria-live="polite"
                      className="mt-3 text-xs text-[#8e3d56]"
                    >
                      {locationNotice}
                    </p>
                  )}
                  <form
                    className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
                    onSubmit={(event) => void handleSearch(event)}
                  >
                    <label className="text-xs font-semibold text-[#705b60]">
                      Loại hình
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setFilters({
                            ...filters,
                            category: event.target.value as
                              DatePlaceCategory | '',
                          })
                        }
                        value={filters.category}
                      >
                        <option value="">Tất cả loại hình</option>
                        {categories.map((category) => (
                          <option key={category.value} value={category.value}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-semibold text-[#705b60]">
                      Khu vực
                      <input
                        className={fieldClass}
                        onChange={(event) =>
                          setFilters({ ...filters, area: event.target.value })
                        }
                        placeholder="Ví dụ: Quận 1, Đà Lạt"
                        value={filters.area}
                      />
                    </label>
                    <label className="text-xs font-semibold text-[#705b60]">
                      Ngân sách tối đa (VND)
                      <input
                        className={fieldClass}
                        min="0"
                        onChange={(event) =>
                          setFilters({
                            ...filters,
                            maxBudgetVnd: event.target.value,
                          })
                        }
                        placeholder="500000"
                        type="number"
                        value={filters.maxBudgetVnd}
                      />
                    </label>
                    <label className="text-xs font-semibold text-[#705b60]">
                      Bán kính (km)
                      <select
                        className={fieldClass}
                        disabled={!origin.latitude || !origin.longitude}
                        onChange={(event) =>
                          setFilters({
                            ...filters,
                            maxDistanceKm: event.target.value,
                          })
                        }
                        value={filters.maxDistanceKm}
                      >
                        <option value="">Không lọc khoảng cách</option>
                        <option value="3">Trong 3 km</option>
                        <option value="5">Trong 5 km</option>
                        <option value="10">Trong 10 km</option>
                        <option value="25">Trong 25 km</option>
                      </select>
                    </label>
                    <label className="flex min-h-11 items-center gap-2 self-end rounded-xl border border-[#eadbd8] px-3 text-sm text-[#705b60]">
                      <input
                        checked={filters.savedOnly}
                        className="size-4 accent-[#a54763]"
                        onChange={(event) =>
                          setFilters({
                            ...filters,
                            savedOnly: event.target.checked,
                          })
                        }
                        type="checkbox"
                      />
                      Chỉ địa điểm đã lưu
                    </label>
                    <button className={`${buttonClass} self-end`} type="submit">
                      <Compass aria-hidden="true" size={16} />
                      Lọc địa điểm
                    </button>
                  </form>
                </div>

                <section
                  aria-labelledby="date-places-heading"
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2
                      className="text-lg font-semibold"
                      id="date-places-heading"
                    >
                      Địa điểm của hai bạn
                    </h2>
                    <button
                      className={secondaryButtonClass}
                      onClick={() => void handleRandomPlace()}
                      type="button"
                    >
                      <Shuffle aria-hidden="true" size={16} />
                      Chọn ngẫu nhiên
                    </button>
                  </div>
                  {randomPlace && (
                    <article className="flex flex-col gap-3 rounded-3xl border border-[#e7c3ca] bg-[#fff5f6] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#9b405d]">
                          Điểm hẹn được chọn
                        </p>
                        <h3 className="mt-1 font-semibold">
                          {randomPlace.name}
                        </h3>
                        <p className="mt-1 text-sm text-[#806e70]">
                          {randomPlace.area} ·{' '}
                          {formatBudget(
                            randomPlace.minBudgetVnd,
                            randomPlace.maxBudgetVnd,
                          )}
                        </p>
                      </div>
                      <button
                        className={buttonClass}
                        onClick={() => startPlan(randomPlace)}
                        type="button"
                      >
                        <CalendarHeart aria-hidden="true" size={16} />
                        Lên kế hoạch
                      </button>
                    </article>
                  )}
                  {places.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-[#dec9c8] bg-white/75 px-5 py-10 text-center">
                      <MapPin
                        aria-hidden="true"
                        className="mx-auto text-[#b45570]"
                        size={28}
                      />
                      <h3 className="mt-3 font-semibold">
                        Chưa có địa điểm khớp
                      </h3>
                      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#806e70]">
                        Thêm một quán, hoạt động hoặc điểm đến ở bên cạnh để bắt
                        đầu bộ sưu tập chung.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {places.map((place) => (
                        <article
                          className="flex min-w-0 flex-col rounded-3xl border border-[#f0e5e0] bg-white p-4 shadow-sm"
                          key={place.id}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="inline-flex rounded-full bg-[#f8e8e7] px-2.5 py-1 text-[11px] font-semibold text-[#9b405d]">
                                {categories.find(
                                  (item) => item.value === place.category,
                                )?.label ?? 'Khác'}
                              </span>
                              <h3 className="mt-2 break-words text-base font-semibold">
                                {place.name}
                              </h3>
                              <p className="mt-1 flex items-start gap-1.5 text-sm text-[#806e70]">
                                <MapPin
                                  aria-hidden="true"
                                  className="mt-0.5 shrink-0"
                                  size={14}
                                />
                                {place.area}
                                {place.address ? ` · ${place.address}` : ''}
                              </p>
                            </div>
                            <button
                              aria-label={
                                place.savedByMe
                                  ? 'Bỏ lưu địa điểm'
                                  : 'Lưu địa điểm'
                              }
                              className={`flex size-10 shrink-0 items-center justify-center rounded-full border transition ${place.savedByMe ? 'border-[#efc6ce] bg-[#fff0f2] text-[#a54763]' : 'border-[#eadbd8] bg-white text-[#806e70] hover:text-[#a54763]'}`}
                              disabled={busyId === place.id}
                              onClick={() => void handleSaveToggle(place)}
                              type="button"
                            >
                              <Heart
                                aria-hidden="true"
                                fill={place.savedByMe ? 'currentColor' : 'none'}
                                size={17}
                              />
                            </button>
                          </div>
                          <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#806e70]">
                            {place.description || 'Chưa có mô tả.'}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#705b60]">
                            <span>
                              {formatBudget(
                                place.minBudgetVnd,
                                place.maxBudgetVnd,
                              )}
                            </span>
                            <span>
                              {place.ratingAverage === null
                                ? 'Chưa có đánh giá'
                                : `★ ${place.ratingAverage} · ${place.reviewCount} lượt`}
                            </span>
                            {place.distanceKm !== null && (
                              <span>{place.distanceKm} km</span>
                            )}
                          </div>
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#f5ece9] pt-3">
                            <button
                              className={secondaryButtonClass}
                              onClick={() => startPlan(place)}
                              type="button"
                            >
                              <CalendarHeart aria-hidden="true" size={15} />
                              Lên hẹn
                            </button>
                            {place.mapUrl && (
                              <a
                                className={secondaryButtonClass}
                                href={place.mapUrl}
                                rel="noreferrer"
                                target="_blank"
                              >
                                <MapPinned aria-hidden="true" size={15} />
                                Bản đồ
                              </a>
                            )}
                            <button
                              className="min-h-10 rounded-full px-3 text-sm font-semibold text-[#8e3d56] hover:bg-[#fff4f1]"
                              onClick={() => {
                                const ownReview = place.reviews.find(
                                  (review) => review.createdBy.id === user?.id,
                                )
                                setReviewPlaceId(
                                  reviewPlaceId === place.id ? '' : place.id,
                                )
                                setReviewRating(ownReview?.rating ?? 5)
                                setReviewComment(ownReview?.comment ?? '')
                              }}
                              type="button"
                            >
                              <Star
                                aria-hidden="true"
                                className="mr-1 inline"
                                size={15}
                              />
                              Đánh giá
                            </button>
                          </div>
                          {place.reviews.length > 0 && (
                            <div className="mt-3 space-y-2">
                              {place.reviews.slice(0, 2).map((review) => (
                                <p
                                  className="rounded-xl bg-[#fffaf7] px-3 py-2 text-xs leading-5 text-[#806e70]"
                                  key={review.id}
                                >
                                  <strong className="text-[#705b60]">
                                    {review.createdBy.displayName} ·{' '}
                                    {review.rating}/5
                                  </strong>
                                  {review.comment ? ` — ${review.comment}` : ''}
                                </p>
                              ))}
                            </div>
                          )}
                          {reviewPlaceId === place.id && (
                            <form
                              className="mt-3 space-y-2 rounded-2xl bg-[#fff8f6] p-3"
                              onSubmit={(event) => void handleSaveReview(event)}
                            >
                              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
                                <label className="text-xs font-semibold text-[#705b60]">
                                  Số sao
                                  <select
                                    className={fieldClass}
                                    onChange={(event) =>
                                      setReviewRating(
                                        Number(event.target.value),
                                      )
                                    }
                                    value={reviewRating}
                                  >
                                    {[5, 4, 3, 2, 1].map((rating) => (
                                      <option key={rating} value={rating}>
                                        {rating} sao
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="text-xs font-semibold text-[#705b60]">
                                  Nhận xét
                                  <textarea
                                    className={`${fieldClass} min-h-11 resize-y`}
                                    maxLength={1000}
                                    onChange={(event) =>
                                      setReviewComment(event.target.value)
                                    }
                                    placeholder="Chia sẻ cảm nhận sau buổi hẹn"
                                    rows={2}
                                    value={reviewComment}
                                  />
                                </label>
                              </div>
                              <button
                                className={buttonClass}
                                disabled={busyId === place.id}
                                type="submit"
                              >
                                <Check aria-hidden="true" size={15} />
                                Lưu đánh giá
                              </button>
                            </form>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section
                  aria-labelledby="recommendations-heading"
                  className="rounded-3xl border border-[#f0e5e0] bg-white p-4 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2
                        className="text-lg font-semibold"
                        id="recommendations-heading"
                      >
                        Gợi ý cho hai bạn
                      </h2>
                      <p className="mt-1 text-sm text-[#806e70]">
                        Dựa trên đánh giá, địa điểm đã lưu và lịch sử hẹn.
                      </p>
                    </div>
                    <button
                      aria-label="Tải lại gợi ý"
                      className={secondaryButtonClass}
                      onClick={() => void loadRecommendations()}
                      type="button"
                    >
                      <Compass aria-hidden="true" size={16} />
                      Làm mới
                    </button>
                  </div>
                  {recommendations.length === 0 ? (
                    <p className="mt-4 rounded-2xl bg-[#fffaf7] px-4 py-3 text-sm leading-6 text-[#806e70]">
                      Khi có địa điểm và đánh giá, các gợi ý sẽ được xếp theo
                      điều hai bạn thích.
                    </p>
                  ) : (
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {recommendations.slice(0, 4).map((place) => (
                        <div
                          className="flex items-start justify-between gap-2 rounded-2xl bg-[#fffaf7] p-3"
                          key={place.id}
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {place.name}
                            </p>
                            <p className="mt-1 text-xs text-[#806e70]">
                              {place.reason}
                            </p>
                          </div>
                          <button
                            aria-label={`Lên kế hoạch tại ${place.name}`}
                            className="rounded-full p-2 text-[#a54763] hover:bg-[#f8e8e7]"
                            onClick={() => startPlan(place)}
                            type="button"
                          >
                            <CalendarHeart aria-hidden="true" size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </section>

              <aside className="h-fit rounded-3xl border border-[#f0e5e0] bg-white p-4 shadow-sm sm:p-6 xl:sticky xl:top-24">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Plus
                    aria-hidden="true"
                    className="text-[#a54763]"
                    size={20}
                  />
                  Thêm địa điểm
                </h2>
                <p className="mt-1 text-sm leading-5 text-[#806e70]">
                  Địa điểm hai bạn thêm sẽ thuộc không gian chung.
                </p>
                <form
                  className="mt-4 space-y-3"
                  onSubmit={(event) => void handleCreatePlace(event)}
                >
                  <label className="block text-xs font-semibold text-[#705b60]">
                    Tên địa điểm
                    <input
                      className={fieldClass}
                      maxLength={120}
                      onChange={(event) =>
                        setPlaceDraft({
                          ...placeDraft,
                          name: event.target.value,
                        })
                      }
                      placeholder="Ví dụ: Quán cà phê nhỏ"
                      required
                      value={placeDraft.name}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#705b60]">
                    Loại hình
                    <select
                      className={fieldClass}
                      onChange={(event) =>
                        setPlaceDraft({
                          ...placeDraft,
                          category: event.target.value as DatePlaceCategory,
                        })
                      }
                      value={placeDraft.category}
                    >
                      {categories.map((category) => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[#705b60]">
                    Khu vực
                    <input
                      className={fieldClass}
                      maxLength={120}
                      onChange={(event) =>
                        setPlaceDraft({
                          ...placeDraft,
                          area: event.target.value,
                        })
                      }
                      placeholder="Quận, thành phố"
                      required
                      value={placeDraft.area}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#705b60]">
                    Địa chỉ
                    <input
                      className={fieldClass}
                      maxLength={250}
                      onChange={(event) =>
                        setPlaceDraft({
                          ...placeDraft,
                          address: event.target.value,
                        })
                      }
                      placeholder="Số nhà, đường (không bắt buộc)"
                      value={placeDraft.address}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#705b60]">
                    Mô tả
                    <textarea
                      className={`${fieldClass} min-h-20 resize-y`}
                      maxLength={1000}
                      onChange={(event) =>
                        setPlaceDraft({
                          ...placeDraft,
                          description: event.target.value,
                        })
                      }
                      placeholder="Điều hai bạn muốn nhớ về nơi này"
                      rows={2}
                      value={placeDraft.description}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs font-semibold text-[#705b60]">
                      Từ (VND)
                      <input
                        className={fieldClass}
                        min="0"
                        onChange={(event) =>
                          setPlaceDraft({
                            ...placeDraft,
                            minBudgetVnd: event.target.value,
                          })
                        }
                        type="number"
                        value={placeDraft.minBudgetVnd}
                      />
                    </label>
                    <label className="text-xs font-semibold text-[#705b60]">
                      Đến (VND)
                      <input
                        className={fieldClass}
                        min="0"
                        onChange={(event) =>
                          setPlaceDraft({
                            ...placeDraft,
                            maxBudgetVnd: event.target.value,
                          })
                        }
                        type="number"
                        value={placeDraft.maxBudgetVnd}
                      />
                    </label>
                  </div>
                  <details className="rounded-2xl border border-[#f0e5e0] p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-[#705b60]">
                      Tọa độ bản đồ (không bắt buộc)
                    </summary>
                    <p className="mt-2 text-xs leading-5 text-[#806e70]">
                      Nhập cả vĩ độ và kinh độ để hiện liên kết bản đồ và lọc
                      khoảng cách.
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="text-[11px] font-semibold text-[#705b60]">
                        Vĩ độ
                        <input
                          className={fieldClass}
                          max="90"
                          min="-90"
                          onChange={(event) =>
                            setPlaceDraft({
                              ...placeDraft,
                              latitude: event.target.value,
                            })
                          }
                          step="any"
                          type="number"
                          value={placeDraft.latitude}
                        />
                      </label>
                      <label className="text-[11px] font-semibold text-[#705b60]">
                        Kinh độ
                        <input
                          className={fieldClass}
                          max="180"
                          min="-180"
                          onChange={(event) =>
                            setPlaceDraft({
                              ...placeDraft,
                              longitude: event.target.value,
                            })
                          }
                          step="any"
                          type="number"
                          value={placeDraft.longitude}
                        />
                      </label>
                    </div>
                  </details>
                  <button
                    className={`${buttonClass} w-full`}
                    disabled={busyId === 'new-place'}
                    type="submit"
                  >
                    <Plus aria-hidden="true" size={16} />
                    {busyId === 'new-place' ? 'Đang lưu…' : 'Lưu địa điểm'}
                  </button>
                </form>
              </aside>
            </div>
          )}

          {(tab === 'plans' || tab === 'history') && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
              {tab === 'plans' && (
                <section className="h-fit rounded-3xl border border-[#f0e5e0] bg-white p-4 shadow-sm sm:p-6">
                  <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <CalendarHeart
                      aria-hidden="true"
                      className="text-[#a54763]"
                      size={20}
                    />
                    Lên kế hoạch hẹn hò
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-[#806e70]">
                    Kế hoạch được chia sẻ với cả hai thành viên.
                  </p>
                  <form
                    className="mt-4 space-y-3"
                    onSubmit={(event) => void handleCreatePlan(event)}
                  >
                    <label className="block text-xs font-semibold text-[#705b60]">
                      Tên buổi hẹn
                      <input
                        className={fieldClass}
                        maxLength={120}
                        onChange={(event) =>
                          setPlanDraft({
                            ...planDraft,
                            title: event.target.value,
                          })
                        }
                        placeholder="Ví dụ: Tối xem phim"
                        required
                        value={planDraft.title}
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[#705b60]">
                      Thời gian
                      <input
                        className={fieldClass}
                        onChange={(event) =>
                          setPlanDraft({
                            ...planDraft,
                            scheduledAt: event.target.value,
                          })
                        }
                        required
                        type="datetime-local"
                        value={planDraft.scheduledAt}
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[#705b60]">
                      Địa điểm
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setPlanDraft({
                            ...planDraft,
                            placeId: event.target.value,
                          })
                        }
                        value={planDraft.placeId}
                      >
                        <option value="">Chưa chọn</option>
                        {planPlaces.map((place) => (
                          <option key={place.id} value={place.id}>
                            {place.name} · {place.area}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-[#705b60]">
                      Ngân sách dự kiến (VND)
                      <input
                        className={fieldClass}
                        min="0"
                        onChange={(event) =>
                          setPlanDraft({
                            ...planDraft,
                            budgetVnd: event.target.value,
                          })
                        }
                        placeholder="Không bắt buộc"
                        type="number"
                        value={planDraft.budgetVnd}
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[#705b60]">
                      Ghi chú
                      <textarea
                        className={`${fieldClass} min-h-20 resize-y`}
                        maxLength={1000}
                        onChange={(event) =>
                          setPlanDraft({
                            ...planDraft,
                            notes: event.target.value,
                          })
                        }
                        placeholder="Việc cần chuẩn bị hoặc điều muốn nhớ"
                        rows={2}
                        value={planDraft.notes}
                      />
                    </label>
                    <button
                      className={`${buttonClass} w-full`}
                      disabled={busyId === 'new-plan'}
                      type="submit"
                    >
                      <Plus aria-hidden="true" size={16} />
                      Tạo kế hoạch
                    </button>
                  </form>
                </section>
              )}
              <section className="min-w-0 space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {tab === 'history'
                        ? 'Lịch sử hẹn hò'
                        : 'Kế hoạch của hai bạn'}
                    </h2>
                    <p className="mt-1 text-sm text-[#806e70]">
                      {tab === 'history'
                        ? 'Các buổi hẹn đã được đánh dấu hoàn thành.'
                        : 'Hoàn thành một kế hoạch để lưu vào lịch sử.'}
                    </p>
                  </div>
                  {tab === 'plans' && (
                    <select
                      aria-label="Lọc kế hoạch"
                      className={`${fieldClass} mt-0 w-auto min-w-40`}
                      onChange={(event) =>
                        setPlanFilter(event.target.value as PlanFilter)
                      }
                      value={planFilter}
                    >
                      <option value="ALL">Đang mở</option>
                      <option value="PLANNED">Sắp tới</option>
                      <option value="CANCELLED">Đã hủy</option>
                      <option value="COMPLETED">Đã đi hẹn</option>
                    </select>
                  )}
                </div>
                {shownPlans.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-[#dec9c8] bg-white px-5 py-10 text-center">
                    <CalendarHeart
                      aria-hidden="true"
                      className="mx-auto text-[#b45570]"
                      size={28}
                    />
                    <h3 className="mt-3 font-semibold">
                      Chưa có kế hoạch ở đây
                    </h3>
                    <p className="mt-1 text-sm text-[#806e70]">
                      Tạo kế hoạch mới hoặc đánh dấu một buổi hẹn đã hoàn thành.
                    </p>
                  </div>
                ) : (
                  shownPlans.map((plan) => (
                    <article
                      className="rounded-3xl border border-[#f0e5e0] bg-white p-4 shadow-sm sm:p-5"
                      key={plan.id}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${plan.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : plan.status === 'CANCELLED' ? 'bg-stone-100 text-stone-600' : 'bg-[#f8e8e7] text-[#9b405d]'}`}
                          >
                            {statusLabel(plan.status)}
                          </span>
                          <h3 className="mt-2 break-words text-base font-semibold">
                            {plan.title}
                          </h3>
                          <p className="mt-1 text-sm text-[#806e70]">
                            {formatDateTime(plan.scheduledAt)}
                          </p>
                          {plan.place && (
                            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#806e70]">
                              <MapPin aria-hidden="true" size={14} />
                              {plan.place.name} · {plan.place.area}
                              {plan.place.mapUrl && (
                                <>
                                  {' '}
                                  ·{' '}
                                  <a
                                    className="font-semibold text-[#8e3d56] underline"
                                    href={plan.place.mapUrl}
                                    rel="noreferrer"
                                    target="_blank"
                                  >
                                    Bản đồ
                                  </a>
                                </>
                              )}
                            </p>
                          )}
                          <p className="mt-2 text-sm font-medium text-[#705b60]">
                            Ngân sách: {formatMoney(plan.budgetVnd)}
                          </p>
                          {plan.notes && (
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#806e70]">
                              {plan.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          {plan.status === 'PLANNED' && (
                            <>
                              <button
                                className={buttonClass}
                                disabled={busyId === plan.id}
                                onClick={() =>
                                  void updatePlanStatus(plan, 'COMPLETED')
                                }
                                type="button"
                              >
                                <Check aria-hidden="true" size={15} />
                                Hoàn thành
                              </button>
                              <button
                                className={secondaryButtonClass}
                                disabled={busyId === plan.id}
                                onClick={() =>
                                  void updatePlanStatus(plan, 'CANCELLED')
                                }
                                type="button"
                              >
                                Hủy
                              </button>
                            </>
                          )}
                          {plan.status === 'CANCELLED' && (
                            <button
                              className={secondaryButtonClass}
                              disabled={busyId === plan.id}
                              onClick={() =>
                                void updatePlanStatus(plan, 'PLANNED')
                              }
                              type="button"
                            >
                              Khôi phục
                            </button>
                          )}
                          {plan.status === 'COMPLETED' && (
                            <button
                              className={secondaryButtonClass}
                              disabled={busyId === plan.id}
                              onClick={() =>
                                void updatePlanStatus(plan, 'PLANNED')
                              }
                              type="button"
                            >
                              Sửa trạng thái
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-3 border-t border-[#f5ece9] pt-3 text-xs text-[#927e80]">
                        Tạo bởi {plan.createdBy.displayName}
                      </p>
                    </article>
                  ))
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
