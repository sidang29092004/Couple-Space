import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DateBadge } from '../../components/common/DateBadge'
import { AppShell } from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import type { CoupleOverview } from '../../types/auth'
import type {
  CalendarEvent,
  CalendarEventKind,
  ContentVisibility,
} from '../../types/shared-space'
import { createRequestKey } from '../../utils/request-key'

const eventLabels: Record<CalendarEventKind, string> = {
  ANNIVERSARY: 'Kỷ niệm',
  MONTHLY_ANNIVERSARY: 'Kỷ niệm tháng',
  BIRTHDAY: 'Sinh nhật',
  HOLIDAY: 'Ngày lễ',
  PERSONAL: 'Cá nhân',
  SHARED: 'Sự kiện chung',
}
const fieldClass =
  'mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'

function toLocalInputValue(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}

function localDateKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

async function fetchCalendarData(): Promise<{
  couple: CoupleOverview | null
  events: CalendarEvent[]
}> {
  const { data: coupleData } = await apiClient.get<{
    couple: CoupleOverview | null
  }>('/couples/me')
  if (!coupleData.couple) return { couple: null, events: [] }

  const [eventsResult, dashboardResult] = await Promise.all([
    apiClient.get<{ events: CalendarEvent[] }>('/calendar/events'),
    apiClient.get<{
      dashboard: {
        generatedDates: Array<{
          id: string
          title: string
          kind: string
          startsAt: string
        }>
      }
    }>('/dashboard'),
  ])
  const generatedEvents: CalendarEvent[] =
    dashboardResult.data.dashboard.generatedDates.map((item) => ({
      id: item.id,
      kind: item.kind as CalendarEventKind,
      title: item.title,
      description: null,
      location: null,
      startsAt: item.startsAt,
      endsAt: null,
      reminderMinutes: null,
      visibility: 'SHARED',
      createdAt: item.startsAt,
      updatedAt: item.startsAt,
      createdBy: null,
      generated: true,
    }))
  return {
    couple: coupleData.couple,
    events: [...eventsResult.data.events, ...generatedEvents],
  }
}

export function CalendarPage() {
  const { user } = useAuth()
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [relationshipStartDate, setRelationshipStartDate] = useState('')
  const [savedRelationshipDate, setSavedRelationshipDate] = useState('')
  const [hasCouple, setHasCouple] = useState<boolean | null>(null)
  const [kind, setKind] = useState<CalendarEventKind>('PERSONAL')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [reminderMinutes, setReminderMinutes] = useState('')
  const [visibility, setVisibility] = useState<ContentVisibility>('PRIVATE')
  const [viewMonth, setViewMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  )
  const [selectedDay, setSelectedDay] = useState('')
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState(createRequestKey)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isSavingDate, setIsSavingDate] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadCalendar() {
    setError('')
    setIsLoading(true)
    try {
      const data = await fetchCalendarData()
      if (!data.couple) {
        setHasCouple(false)
        setEvents([])
        setRelationshipStartDate('')
        setSavedRelationshipDate('')
        return
      }
      setHasCouple(true)
      const savedDate = data.couple.relationshipStartDate ?? ''
      setRelationshipStartDate(savedDate)
      setSavedRelationshipDate(savedDate)
      setEvents(data.events)
    } catch (loadError) {
      setError(
        apiErrorMessage(loadError, 'Không tải được lịch. Vui lòng thử lại.'),
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    fetchCalendarData()
      .then((data) => {
        if (!mounted) return
        if (!data.couple) {
          setHasCouple(false)
          setEvents([])
          setRelationshipStartDate('')
          setSavedRelationshipDate('')
          return
        }
        setHasCouple(true)
        const savedDate = data.couple.relationshipStartDate ?? ''
        setRelationshipStartDate(savedDate)
        setSavedRelationshipDate(savedDate)
        setEvents(data.events)
      })
      .catch((loadError: unknown) => {
        if (mounted)
          setError(
            apiErrorMessage(
              loadError,
              'Không tải được lịch. Vui lòng thử lại.',
            ),
          )
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  function resetForm() {
    setEditing(null)
    setKind('PERSONAL')
    setTitle('')
    setDescription('')
    setLocation('')
    setStartsAt('')
    setEndsAt('')
    setReminderMinutes('')
    setVisibility('PRIVATE')
  }

  function startEditing(event: CalendarEvent) {
    setEditing(event)
    setKind(event.kind)
    setTitle(event.title)
    setDescription(event.description ?? '')
    setLocation(event.location ?? '')
    setStartsAt(toLocalInputValue(event.startsAt))
    setEndsAt(toLocalInputValue(event.endsAt))
    setReminderMinutes(
      event.reminderMinutes === null ? '' : String(event.reminderMinutes),
    )
    setVisibility(event.visibility)
    setError('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSaving(true)
    const body = {
      kind,
      title,
      description: description || null,
      location: location || null,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      reminderMinutes: reminderMinutes === '' ? null : Number(reminderMinutes),
      visibility,
    }
    try {
      if (editing) {
        await apiClient.patch(`/calendar/events/${editing.id}`, body)
        setNotice('Sự kiện đã được cập nhật.')
      } else {
        await apiClient.post('/calendar/events', body, {
          headers: { 'Idempotency-Key': idempotencyKey },
        })
        setIdempotencyKey(createRequestKey())
        setNotice('Đã thêm sự kiện vào lịch.')
      }
      resetForm()
      await loadCalendar()
    } catch (saveError) {
      setError(
        apiErrorMessage(saveError, 'Chưa lưu được sự kiện. Vui lòng thử lại.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveRelationshipDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSavingDate(true)
    try {
      await apiClient.patch('/couples/me/relationship-date', {
        relationshipStartDate: relationshipStartDate || null,
      })
      setSavedRelationshipDate(relationshipStartDate)
      setNotice(
        relationshipStartDate
          ? 'Ngày bắt đầu yêu đã được lưu.'
          : 'Đã xóa ngày bắt đầu yêu.',
      )
    } catch (saveError) {
      setError(apiErrorMessage(saveError, 'Chưa lưu được ngày bắt đầu yêu.'))
    } finally {
      setIsSavingDate(false)
    }
  }

  async function handleDelete(item: CalendarEvent) {
    if (
      !window.confirm(
        `Xóa sự kiện “${item.title}”? Thao tác này không thể hoàn tác.`,
      )
    )
      return
    setError('')
    setNotice('')
    try {
      await apiClient.delete(`/calendar/events/${item.id}`)
      setEvents((items) => items.filter((event) => event.id !== item.id))
      if (editing?.id === item.id) resetForm()
      setNotice('Đã xóa sự kiện.')
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, 'Chưa xóa được sự kiện.'))
    }
  }

  const orderedEvents = [...events].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  )
  const monthEvents = orderedEvents.filter((event) => {
    const start = new Date(event.startsAt)
    return (
      start.getFullYear() === viewMonth.getFullYear() &&
      start.getMonth() === viewMonth.getMonth()
    )
  })
  const visibleEvents = selectedDay
    ? monthEvents.filter(
        (event) => localDateKey(event.startsAt) === selectedDay,
      )
    : monthEvents
  const firstDayOffset =
    (new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1).getDay() + 6) %
    7
  const calendarDays = Array.from(
    { length: 42 },
    (_, index) =>
      new Date(
        viewMonth.getFullYear(),
        viewMonth.getMonth(),
        index - firstDayOffset + 1,
      ),
  )

  return (
    <AppShell>
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-medium text-[#a54763]">
          Những ngày mình cùng nhớ
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
          Lịch của hai bạn
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#806e70] sm:text-base">
          Ngày kỷ niệm, lịch hẹn và việc quan trọng ở cùng một nơi. Sự kiện mới
          được giữ riêng tư cho đến khi bạn chọn chia sẻ.
        </p>
      </div>

      {(error || notice) && (
        <p
          aria-live="polite"
          className={`mb-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${error ? 'bg-[#fff2f0] text-[#943f44]' : 'bg-[#f2faf2] text-[#3e704b]'}`}
          role={error ? 'alert' : 'status'}
        >
          {error ? (
            <X aria-hidden="true" size={16} />
          ) : (
            <Check aria-hidden="true" size={16} />
          )}
          {error || notice}
        </p>
      )}

      {isLoading ? (
        <div className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-8 text-sm text-[#806e70]">
          <span className="inline-flex items-center gap-3">
            <RefreshCw aria-hidden="true" className="animate-spin" size={16} />
            Đang tải lịch…
          </span>
        </div>
      ) : hasCouple === false ? (
        <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-white p-7 sm:p-10">
          <CalendarDays
            aria-hidden="true"
            className="text-[#a54763]"
            size={26}
          />
          <h2 className="mt-4 text-xl font-semibold">
            Tạo không gian trước nhé
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-[#806e70]">
            Lịch chung cần một không gian cặp đôi để kiểm soát người có thể xem
            từng sự kiện.
          </p>
          <Link
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#a54763] px-5 py-2.5 text-sm font-semibold text-white"
            to="/dashboard"
          >
            Mở không gian
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="min-w-0 space-y-5">
            <section className="rounded-[1.5rem] border border-[#f0e5e0] bg-[#f8f1ed] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#a54763]">
                  <CalendarDays aria-hidden="true" size={18} />
                </span>
                <div>
                  <h2 className="font-semibold">Ngày bắt đầu yêu</h2>
                  <p className="mt-1 text-sm leading-5 text-[#806e70]">
                    Dùng để đếm ngày bên nhau và nhắc kỷ niệm hằng năm.
                  </p>
                </div>
              </div>
              <form
                className="mt-5 flex flex-col gap-3 sm:flex-row"
                onSubmit={(event) => void handleSaveRelationshipDate(event)}
              >
                <label
                  className="min-w-0 flex-1 text-sm font-medium text-[#57444a]"
                  htmlFor="relationship-start-date"
                >
                  Ngày bắt đầu
                  <input
                    className={fieldClass}
                    id="relationship-start-date"
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(event) =>
                      setRelationshipStartDate(event.target.value)
                    }
                    type="date"
                    value={relationshipStartDate}
                  />
                </label>
                <button
                  className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#8e3d56] hover:bg-[#fffaf7] disabled:opacity-60 sm:mb-0"
                  disabled={
                    isSavingDate ||
                    relationshipStartDate === savedRelationshipDate
                  }
                  type="submit"
                >
                  {isSavingDate ? 'Đang lưu…' : 'Lưu ngày'}
                </button>
              </form>
            </section>

            <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-white p-5 shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)] sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                  <Plus aria-hidden="true" size={20} />
                </span>
                <div>
                  <h2 className="font-semibold">
                    {editing ? 'Sửa sự kiện' : 'Thêm sự kiện'}
                  </h2>
                  <p className="mt-1 text-xs text-[#907c80]">
                    Lịch nhắc trong ứng dụng dựa trên thời gian bạn chọn.
                  </p>
                </div>
              </div>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => void handleSubmit(event)}
              >
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="event-kind"
                >
                  Loại sự kiện
                  <select
                    className={fieldClass}
                    id="event-kind"
                    onChange={(event) =>
                      setKind(event.target.value as CalendarEventKind)
                    }
                    value={kind}
                  >
                    {(
                      [
                        'ANNIVERSARY',
                        'BIRTHDAY',
                        'HOLIDAY',
                        'PERSONAL',
                        'SHARED',
                      ] as const
                    ).map((value) => (
                      <option key={value} value={value}>
                        {eventLabels[value]}
                      </option>
                    ))}
                  </select>
                </label>
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="event-title"
                >
                  Tên sự kiện
                  <input
                    className={fieldClass}
                    id="event-title"
                    maxLength={120}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                    value={title}
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <label
                    className="block min-w-0 text-sm font-medium text-[#57444a]"
                    htmlFor="event-start"
                  >
                    Bắt đầu
                    <input
                      className={fieldClass}
                      id="event-start"
                      onChange={(event) => setStartsAt(event.target.value)}
                      required
                      type="datetime-local"
                      value={startsAt}
                    />
                  </label>
                  <label
                    className="block min-w-0 text-sm font-medium text-[#57444a]"
                    htmlFor="event-end"
                  >
                    Kết thúc{' '}
                    <span className="font-normal text-[#9d898d]">
                      (không bắt buộc)
                    </span>
                    <input
                      className={fieldClass}
                      id="event-end"
                      min={startsAt || undefined}
                      onChange={(event) => setEndsAt(event.target.value)}
                      type="datetime-local"
                      value={endsAt}
                    />
                  </label>
                </div>
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="event-location"
                >
                  Địa điểm{' '}
                  <span className="font-normal text-[#9d898d]">
                    (không bắt buộc)
                  </span>
                  <input
                    className={fieldClass}
                    id="event-location"
                    maxLength={200}
                    onChange={(event) => setLocation(event.target.value)}
                    value={location}
                  />
                </label>
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="event-description"
                >
                  Ghi chú{' '}
                  <span className="font-normal text-[#9d898d]">
                    (không bắt buộc)
                  </span>
                  <textarea
                    className="mt-2 min-h-24 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 py-3 text-base leading-6 outline-none focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                    id="event-description"
                    maxLength={2000}
                    onChange={(event) => setDescription(event.target.value)}
                    value={description}
                  />
                </label>
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="event-reminder"
                >
                  Nhắc trong ứng dụng
                  <select
                    className={fieldClass}
                    id="event-reminder"
                    onChange={(event) => setReminderMinutes(event.target.value)}
                    value={reminderMinutes}
                  >
                    <option value="">Không nhắc</option>
                    <option value="10">10 phút trước</option>
                    <option value="60">1 giờ trước</option>
                    <option value="1440">1 ngày trước</option>
                    <option value="10080">1 tuần trước</option>
                  </select>
                </label>
                {(!editing || editing.createdBy?.id === user?.id) && (
                  <label
                    className="block text-sm font-medium text-[#57444a]"
                    htmlFor="event-visibility"
                  >
                    Quyền xem
                    <select
                      className={fieldClass}
                      id="event-visibility"
                      onChange={(event) =>
                        setVisibility(event.target.value as ContentVisibility)
                      }
                      value={visibility}
                    >
                      <option value="PRIVATE">Riêng tư — chỉ mình tôi</option>
                      <option value="SHARED">Chia sẻ với người ấy</option>
                    </select>
                  </label>
                )}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#a54763] px-5 py-3 font-semibold text-white transition hover:bg-[#8e3d56] disabled:cursor-wait disabled:opacity-60"
                    disabled={isSaving}
                    type="submit"
                  >
                    {isSaving
                      ? 'Đang lưu…'
                      : editing
                        ? 'Lưu thay đổi'
                        : 'Thêm vào lịch'}
                  </button>
                  {editing && (
                    <button
                      className="min-h-12 rounded-xl border border-[#eadbd8] px-5 py-3 text-sm font-medium text-[#806e70]"
                      onClick={resetForm}
                      type="button"
                    >
                      Hủy sửa
                    </button>
                  )}
                </div>
              </form>
            </section>
          </div>

          <section>
            <div className="mb-4 rounded-[1.5rem] border border-[#f0e5e0] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <button
                  aria-label="Tháng trước"
                  className="flex size-10 items-center justify-center rounded-full text-[#8e3d56] hover:bg-[#fff0ed]"
                  onClick={() => {
                    setViewMonth(
                      (month) =>
                        new Date(month.getFullYear(), month.getMonth() - 1, 1),
                    )
                    setSelectedDay('')
                  }}
                  type="button"
                >
                  <ChevronLeft aria-hidden="true" size={19} />
                </button>
                <h2 className="text-base font-semibold capitalize">
                  {viewMonth.toLocaleDateString('vi-VN', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </h2>
                <button
                  aria-label="Tháng sau"
                  className="flex size-10 items-center justify-center rounded-full text-[#8e3d56] hover:bg-[#fff0ed]"
                  onClick={() => {
                    setViewMonth(
                      (month) =>
                        new Date(month.getFullYear(), month.getMonth() + 1, 1),
                    )
                    setSelectedDay('')
                  }}
                  type="button"
                >
                  <ChevronRight aria-hidden="true" size={19} />
                </button>
              </div>
              <div
                aria-label="Các ngày trong tuần"
                className="mt-3 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wide text-[#a18d8f] sm:text-xs"
              >
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => (
                  <span className="py-2" key={day}>
                    {day}
                  </span>
                ))}
              </div>
              <div aria-label="Lịch tháng" className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const key = localDateKey(day)
                  const dayEvents = monthEvents.filter(
                    (event) => localDateKey(event.startsAt) === key,
                  )
                  const inMonth = day.getMonth() === viewMonth.getMonth()
                  return (
                    <button
                      aria-label={`${day.toLocaleDateString('vi-VN')}${dayEvents.length ? `, ${dayEvents.length} sự kiện` : ''}`}
                      aria-pressed={selectedDay === key}
                      className={`flex min-h-14 flex-col items-center justify-start gap-1 rounded-xl px-0.5 py-1.5 text-xs transition sm:min-h-16 sm:py-2 ${inMonth ? 'text-[#57444a]' : 'text-[#c4b6b6]'} ${selectedDay === key ? 'bg-[#a54763] text-white' : 'hover:bg-[#fff4f1]'}`}
                      key={key}
                      onClick={() => {
                        if (inMonth)
                          setSelectedDay((value) => (value === key ? '' : key))
                      }}
                      type="button"
                    >
                      <span
                        className={`flex size-6 items-center justify-center rounded-full text-xs font-medium ${localDateKey(new Date()) === key && selectedDay !== key ? 'bg-[#f8e8e7] text-[#9b405d]' : ''}`}
                      >
                        {day.getDate()}
                      </span>
                      {dayEvents.length > 0 && (
                        <>
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 size-1.5 rounded-full sm:hidden ${selectedDay === key ? 'bg-white' : 'bg-[#b45570]'}`}
                          />
                          <span
                            className={`hidden max-w-full truncate rounded-full px-1 text-[9px] leading-4 sm:block sm:text-[10px] ${selectedDay === key ? 'bg-white/20 text-white' : 'bg-[#f8e8e7] text-[#8e3d56]'}`}
                          >
                            {dayEvents.length} sự kiện
                          </span>
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {selectedDay
                  ? `Sự kiện ngày ${new Date(`${selectedDay}T12:00:00`).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long' })}`
                  : `Sự kiện trong ${viewMonth.toLocaleDateString('vi-VN', { month: 'long' })}`}
              </h2>
              {selectedDay && (
                <button
                  className="text-sm font-medium text-[#8e3d56] underline"
                  onClick={() => setSelectedDay('')}
                  type="button"
                >
                  Hiện cả tháng
                </button>
              )}
            </div>
            {visibleEvents.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-[#e7d6d3] bg-white/70 px-6 py-12 text-center">
                <CalendarDays
                  aria-hidden="true"
                  className="mx-auto text-[#c58a99]"
                  size={26}
                />
                <h2 className="mt-4 font-semibold">Lịch còn trống</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#806e70]">
                  Thêm ngày đặc biệt hoặc lịch hẹn. Những sự kiện riêng tư và
                  được chia sẻ sẽ có nhãn khác nhau.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleEvents.map((item) => (
                  <article
                    className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 sm:p-6"
                    key={item.id}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-4">
                        <DateBadge date={item.startsAt} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#f8e8e7] px-3 py-1 text-xs font-medium text-[#9b405d]">
                              {eventLabels[item.kind]}
                            </span>
                            {item.generated ? (
                              <span className="text-xs text-[#806e70]">
                                Hằng năm
                              </span>
                            ) : item.visibility === 'SHARED' ? (
                              <span className="inline-flex items-center gap-1 text-xs text-[#4f7a57]">
                                <Share2 aria-hidden="true" size={12} />
                                Đã chia sẻ
                              </span>
                            ) : (
                              <span className="text-xs text-[#806e70]">
                                Riêng tư
                              </span>
                            )}
                          </div>
                          <h2 className="mt-2 break-words font-semibold">
                            {item.title}
                          </h2>
                          <p className="mt-1 text-sm text-[#806e70]">
                            {item.generated
                              ? new Date(item.startsAt).toLocaleDateString(
                                  'vi-VN',
                                  { dateStyle: 'medium' },
                                )
                              : new Date(item.startsAt).toLocaleString(
                                  'vi-VN',
                                  { dateStyle: 'medium', timeStyle: 'short' },
                                )}
                          </p>
                        </div>
                      </div>
                      {!item.generated && (
                        <div className="flex shrink-0 gap-1">
                          <button
                            aria-label={`Sửa ${item.title}`}
                            className="flex size-10 items-center justify-center rounded-full text-[#8e3d56] hover:bg-[#fff0ed]"
                            onClick={() => startEditing(item)}
                            type="button"
                          >
                            <Pencil aria-hidden="true" size={16} />
                          </button>
                          {item.createdBy?.id === user?.id && (
                            <button
                              aria-label={`Xóa ${item.title}`}
                              className="flex size-10 items-center justify-center rounded-full text-[#9c6267] hover:bg-[#fff2f0]"
                              onClick={() => void handleDelete(item)}
                              type="button"
                            >
                              <Trash2 aria-hidden="true" size={16} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    {item.location && (
                      <p className="mt-4 flex items-start gap-2 break-words text-sm text-[#806e70]">
                        <MapPin
                          aria-hidden="true"
                          className="mt-0.5 shrink-0"
                          size={15}
                        />
                        <span className="min-w-0">{item.location}</span>
                      </p>
                    )}
                    {item.description && (
                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[#725f63]">
                        {item.description}
                      </p>
                    )}
                    {item.reminderMinutes !== null && (
                      <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#fff8f2] px-3 py-2 text-xs text-[#866443]">
                        <Bell
                          aria-hidden="true"
                          className="shrink-0"
                          size={14}
                        />
                        Nhắc trong ứng dụng{' '}
                        {item.reminderMinutes < 60
                          ? `${item.reminderMinutes} phút`
                          : item.reminderMinutes % 1440 === 0
                            ? `${item.reminderMinutes / 1440} ngày`
                            : `${item.reminderMinutes / 60} giờ`}{' '}
                        trước
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  )
}
