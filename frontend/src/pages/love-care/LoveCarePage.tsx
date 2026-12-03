import {
  CalendarHeart,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  LockKeyhole,
  LoaderCircle,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { AppShell } from '../../components/layout/AppShell'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import { createRequestKey } from '../../utils/request-key'
import type {
  CareMood,
  CareSymptom,
  LoveCareCycle,
  LoveCareInsights,
  LoveCareNote,
  LoveCareSettings,
  SharedCareSummary,
} from '../../types/love-care'

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-xl border border-[#eadbd8] bg-white px-3.5 py-2.5 text-sm text-[#35252a] outline-none transition placeholder:text-[#aa999b] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'
const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#a54763] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-wait disabled:opacity-60'
const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#ead8d7] bg-white px-3 py-2 text-sm font-semibold text-[#8e3d56] transition hover:bg-[#fff4f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-wait disabled:opacity-60'
const cardClass =
  'min-w-0 rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6'

interface CycleListResponse {
  cycles: LoveCareCycle[]
}

interface SingleCycleResponse {
  cycle: LoveCareCycle
}

interface NotesResponse {
  notes: LoveCareNote[]
}

interface SingleNoteResponse {
  note: LoveCareNote
}

interface InsightsResponse {
  insights: LoveCareInsights
}

interface SettingsResponse {
  settings: LoveCareSettings
}

interface SharedSummaryResponse {
  sharedSummary: SharedCareSummary | null
}

const moodOptions: Array<{ value: CareMood; label: string }> = [
  { value: 'CALM', label: 'Bình yên' },
  { value: 'HAPPY', label: 'Vui vẻ' },
  { value: 'LOW', label: 'Chùng xuống' },
  { value: 'IRRITABLE', label: 'Dễ cáu' },
  { value: 'TIRED', label: 'Mệt' },
  { value: 'OTHER', label: 'Khác' },
]

const symptomOptions: Array<{ value: CareSymptom; label: string }> = [
  { value: 'CRAMPS', label: 'Đau bụng' },
  { value: 'HEADACHE', label: 'Đau đầu' },
  { value: 'FATIGUE', label: 'Mệt mỏi' },
  { value: 'BLOATING', label: 'Đầy bụng' },
  { value: 'TENDERNESS', label: 'Căng tức' },
  { value: 'OTHER', label: 'Khác' },
]

function todayInputValue(): string {
  const today = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
}

function monthInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function displayDate(value: string): string {
  return new Date(`${value}T12:00:00`).toLocaleDateString('vi-VN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function displayMonth(value: Date): string {
  return value.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })
}

function orderCycles(cycles: LoveCareCycle[]): LoveCareCycle[] {
  return [...cycles].sort((first, second) =>
    second.periodStartDate.localeCompare(first.periodStartDate),
  )
}

function shiftMonth(value: Date, amount: number): Date {
  return new Date(value.getFullYear(), value.getMonth() + amount, 1)
}

function dateForMonthDay(month: Date, day: number): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${month.getFullYear()}-${pad(month.getMonth() + 1)}-${pad(day)}`
}

function monthGrid(month: Date): Array<number | null> {
  const firstDayOffset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
}

function moodLabel(mood: CareMood | null): string {
  return moodOptions.find((option) => option.value === mood)?.label ?? 'Chưa ghi tâm trạng'
}

export function LoveCarePage() {
  const [cycles, setCycles] = useState<LoveCareCycle[]>([])
  const [notes, setNotes] = useState<LoveCareNote[]>([])
  const [insights, setInsights] = useState<LoveCareInsights | null>(null)
  const [settings, setSettings] = useState<LoveCareSettings | null>(null)
  const [sharedSummary, setSharedSummary] = useState<SharedCareSummary | null>(null)
  const [periodStartDate, setPeriodStartDate] = useState('')
  const [periodEndDate, setPeriodEndDate] = useState('')
  const [endDateDrafts, setEndDateDrafts] = useState<Record<string, string>>({})
  const [idempotencyKey, setIdempotencyKey] = useState(createRequestKey)
  const [viewMonth, setViewMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(todayInputValue)
  const selectedDateRef = useRef(selectedDate)
  const [noteMood, setNoteMood] = useState<CareMood | null>(null)
  const [noteSymptoms, setNoteSymptoms] = useState<CareSymptom[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [notesLoadedMonth, setNotesLoadedMonth] = useState('')
  const [isSavingCycle, setIsSavingCycle] = useState(false)
  const [isSavingNote, setIsSavingNote] = useState(false)
  const [isSavingSettings, setIsSavingSettings] = useState(false)
  const [busyCycleId, setBusyCycleId] = useState('')
  const [hasLoadFailed, setHasLoadFailed] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let mounted = true
    async function load() {
      setIsLoading(true)
      setError('')
      setHasLoadFailed(false)
      try {
        const [cycleResult, insightResult, settingsResult, sharedResult] = await Promise.all([
          apiClient.get<CycleListResponse>('/love-care/cycles'),
          apiClient.get<InsightsResponse>('/love-care/insights'),
          apiClient.get<SettingsResponse>('/love-care/settings'),
          apiClient.get<SharedSummaryResponse>('/love-care/shared'),
        ])
        if (!mounted) return
        setCycles(orderCycles(cycleResult.data.cycles))
        setInsights(insightResult.data.insights)
        setSettings(settingsResult.data.settings)
        setSharedSummary(sharedResult.data.sharedSummary)
      } catch (loadError) {
        if (!mounted) return
        setError(apiErrorMessage(loadError, 'Không tải được dữ liệu Love Care.'))
        setHasLoadFailed(true)
      } finally {
        if (mounted) setIsLoading(false)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  const notesMonth = monthInputValue(viewMonth)
  const isNotesLoading = notesLoadedMonth !== notesMonth

  useEffect(() => {
    let mounted = true
    apiClient
      .get<NotesResponse>(`/love-care/notes?month=${notesMonth}`)
      .then(({ data }) => {
        if (mounted) {
          setNotes(data.notes)
          const note = data.notes.find((item) => item.date === selectedDateRef.current)
          setNoteMood(note?.mood ?? null)
          setNoteSymptoms(note?.symptoms ?? [])
        }
      })
      .catch((loadError: unknown) => {
        if (mounted) setError(apiErrorMessage(loadError, 'Không tải được ghi chú trong tháng.'))
      })
      .finally(() => {
        if (mounted) setNotesLoadedMonth(notesMonth)
      })
    return () => {
      mounted = false
    }
  }, [notesMonth])

  const days = useMemo(() => monthGrid(viewMonth), [viewMonth])
  const notesByDate = useMemo(
    () => new Map(notes.map((note) => [note.date, note])),
    [notes],
  )
  const upcomingPrediction =
    insights?.prediction.available && (insights.prediction.daysUntilStart ?? -1) >= 0
      ? insights.prediction
      : null
  const predictionIsUpcoming = upcomingPrediction !== null
  const currentPhaseCode = insights?.phase?.code
  const suggestion =
    currentPhaseCode === 'PERIOD'
      ? 'Hỏi xem người ấy muốn được giúp điều gì; đừng mặc định rằng ai cũng cần cùng một kiểu chăm sóc.'
      : currentPhaseCode === 'BEFORE_PERIOD'
        ? 'Thử hỏi thăm nhẹ nhàng và để người ấy tự chọn có muốn chia sẻ thêm hay không.'
        : currentPhaseCode
          ? 'Một lời hỏi thăm chân thành và chút thời gian lắng nghe thường là cách bắt đầu dễ chịu.'
          : 'Hỏi người ấy muốn được quan tâm như thế nào và tôn trọng câu trả lời. Một lời hỏi thăm nhẹ nhàng cũng đủ.'

  async function refreshCycleData() {
    const [cycleResult, insightResult, sharedResult] = await Promise.all([
      apiClient.get<CycleListResponse>('/love-care/cycles'),
      apiClient.get<InsightsResponse>('/love-care/insights'),
      apiClient.get<SharedSummaryResponse>('/love-care/shared'),
    ])
    setCycles(orderCycles(cycleResult.data.cycles))
    setInsights(insightResult.data.insights)
    setSharedSummary(sharedResult.data.sharedSummary)
  }

  async function handleCreateCycle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (periodEndDate && periodEndDate < periodStartDate) {
      setError('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.')
      return
    }
    setIsSavingCycle(true)
    try {
      const { data } = await apiClient.post<SingleCycleResponse>(
        '/love-care/cycles',
        { periodStartDate, periodEndDate: periodEndDate || null },
        { headers: { 'Idempotency-Key': idempotencyKey } },
      )
      setCycles((current) => orderCycles([data.cycle, ...current]))
      setPeriodStartDate('')
      setPeriodEndDate('')
      setIdempotencyKey(createRequestKey())
      await refreshCycleData()
      setNotice('Chu kỳ đã được lưu riêng tư.')
    } catch (saveError) {
      setError(apiErrorMessage(saveError, 'Chưa lưu được chu kỳ. Vui lòng thử lại.'))
    } finally {
      setIsSavingCycle(false)
    }
  }

  async function handleUpdateEndDate(cycle: LoveCareCycle) {
    const value = endDateDrafts[cycle.id] ?? cycle.periodEndDate ?? ''
    if (!value) {
      setError('Hãy nhập ngày kết thúc.')
      return
    }
    setError('')
    setNotice('')
    setBusyCycleId(cycle.id)
    try {
      const { data } = await apiClient.patch<SingleCycleResponse>(
        `/love-care/cycles/${cycle.id}/end`,
        { periodEndDate: value },
      )
      setCycles((current) => orderCycles(current.map((item) => (item.id === cycle.id ? data.cycle : item))))
      await refreshCycleData()
      setNotice('Ngày kết thúc đã được cập nhật.')
    } catch (saveError) {
      setError(apiErrorMessage(saveError, 'Chưa cập nhật được ngày kết thúc.'))
    } finally {
      setBusyCycleId('')
    }
  }

  async function handleDeleteCycle(cycle: LoveCareCycle) {
    if (!window.confirm(`Xóa bản ghi bắt đầu ngày ${displayDate(cycle.periodStartDate)}? Thao tác này không thể hoàn tác.`)) return
    setError('')
    setNotice('')
    setBusyCycleId(cycle.id)
    try {
      await apiClient.delete(`/love-care/cycles/${cycle.id}`)
      setCycles((current) => current.filter((item) => item.id !== cycle.id))
      await refreshCycleData()
      setNotice('Bản ghi chu kỳ đã được xóa.')
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, 'Chưa xóa được bản ghi chu kỳ.'))
    } finally {
      setBusyCycleId('')
    }
  }

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSavingNote(true)
    try {
      const { data } = await apiClient.put<SingleNoteResponse>('/love-care/notes', {
        date: selectedDate,
        mood: noteMood,
        symptoms: noteSymptoms,
      })
      setNotes((current) => [data.note, ...current.filter((note) => note.date !== data.note.date)])
      setNotice('Ghi chú đã được mã hóa và lưu riêng tư.')
    } catch (saveError) {
      setError(apiErrorMessage(saveError, 'Chưa lưu được ghi chú.'))
    } finally {
      setIsSavingNote(false)
    }
  }

  async function deleteNote(note: LoveCareNote) {
    if (!window.confirm(`Xóa ghi chú ngày ${displayDate(note.date)}? Thao tác này không thể hoàn tác.`)) return
    setError('')
    setNotice('')
    try {
      await apiClient.delete(`/love-care/notes/${note.id}`)
      setNotes((current) => current.filter((item) => item.id !== note.id))
      setNoteMood(null)
      setNoteSymptoms([])
      setNotice('Ghi chú đã được xóa.')
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, 'Chưa xóa được ghi chú.'))
    }
  }

  async function changeSettings(patch: Partial<Pick<LoveCareSettings, 'shareSummary' | 'reminderEnabled' | 'reminderDaysBefore'>>) {
    if (!settings) return
    setIsSavingSettings(true)
    setError('')
    setNotice('')
    try {
      const { data } = await apiClient.patch<SettingsResponse>('/love-care/settings', patch)
      setSettings(data.settings)
      setNotice(patch.shareSummary === false ? 'Đã thu hồi quyền chia sẻ tóm tắt.' : 'Thiết lập đã được cập nhật.')
    } catch (settingsError) {
      setError(apiErrorMessage(settingsError, 'Chưa cập nhật được thiết lập.'))
    } finally {
      setIsSavingSettings(false)
    }
  }

  function selectCalendarDate(value: string) {
    selectedDateRef.current = value
    setSelectedDate(value)
    const note = notesByDate.get(value)
    setNoteMood(note?.mood ?? null)
    setNoteSymptoms(note?.symptoms ?? [])
  }

  function selectNoteDate(value: string) {
    selectedDateRef.current = value
    setSelectedDate(value)
    if (value) {
      const selectedMonth = new Date(`${value}T12:00:00`)
      if (monthInputValue(selectedMonth) !== monthInputValue(viewMonth)) {
        setViewMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1))
      }
    }
  }

  function changeViewMonth(amount: number) {
    const nextMonth = shiftMonth(viewMonth, amount)
    setViewMonth(nextMonth)
    const firstOfMonth = dateForMonthDay(nextMonth, 1)
    selectedDateRef.current = firstOfMonth
    setSelectedDate(firstOfMonth)
    setNoteMood(null)
    setNoteSymptoms([])
  }

  function toggleSymptom(symptom: CareSymptom, checked: boolean) {
    setNoteSymptoms((current) =>
      checked
        ? [...new Set([...current, symptom])]
        : current.filter((item) => item !== symptom),
    )
  }

  if (isLoading) {
    return (
      <AppShell>
        <div className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-8 text-sm text-[#806e70]" role="status">
          <span className="inline-flex items-center gap-3"><LoaderCircle aria-hidden="true" className="animate-spin" size={17} />Đang tải Love Care…</span>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="mb-6 max-w-3xl">
        <p className="text-sm font-medium text-[#a54763]">Love Care</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Theo dõi chu kỳ riêng tư</h1>
        <p className="mt-3 text-sm leading-6 text-[#806e70] sm:text-base">
          Ghi mốc chu kỳ, tâm trạng và dấu hiệu để nhìn lại dữ liệu của chính bạn. Mặc định chỉ bạn xem được; dự đoán là ước tính lịch, không phải tư vấn y tế.
        </p>
      </div>

      {(error || notice) && (
        <div aria-live="polite" className={`mb-5 flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-6 ${error ? 'bg-[#fff2f0] text-[#943f44]' : 'bg-[#f2faf2] text-[#3e704b]'}`} role={error ? 'alert' : 'status'}>
          {error ? <X aria-hidden="true" className="mt-1 shrink-0" size={16} /> : <Check aria-hidden="true" className="mt-1 shrink-0" size={16} />}
          <span>{error || notice}</span>
        </div>
      )}

      {hasLoadFailed ? (
        <section className={cardClass}>
          <p className="text-sm leading-6 text-[#806e70]" role="alert">{error || 'Không tải được dữ liệu Love Care.'}</p>
          <button className={`${primaryButtonClass} mt-4`} onClick={() => window.location.reload()} type="button">Thử tải lại</button>
        </section>
      ) : (
        <div className="space-y-6">
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,.9fr)]">
            <article className={`${cardClass} bg-gradient-to-br from-[#fff8f6] to-white`}>
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]"><CalendarHeart aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a54763]">CARE04 · CARE05</p>
                  <h2 className="mt-1 text-lg font-semibold">Ước tính theo lịch sử của bạn</h2>
                </div>
              </div>
              {upcomingPrediction ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#f1e8e4] bg-white p-4">
                    <p className="text-xs text-[#806e70]">Kỳ tiếp theo có thể bắt đầu</p>
                    <p className="mt-1 text-lg font-semibold text-[#80384f]">{displayDate(upcomingPrediction.windowStart!)} – {displayDate(upcomingPrediction.windowEnd!)}</p>
                    <p className="mt-2 text-xs leading-5 text-[#907c80]">Khoảng tham khảo dựa trên {upcomingPrediction.basedOnIntervals} khoảng cách giữa các lần bắt đầu đã ghi.</p>
                  </div>
                  <div className="rounded-2xl border border-[#f1e8e4] bg-white p-4">
                    <p className="text-xs text-[#806e70]">Giai đoạn hiện tại</p>
                    <p className="mt-1 font-semibold text-[#49373d]">{insights?.phase?.label ?? 'Chưa thể ước tính'}</p>
                    <p className="mt-2 text-xs leading-5 text-[#907c80]">{insights?.phase?.note ?? 'Cập nhật kỳ gần nhất để xem gợi ý tham khảo.'}</p>
                  </div>
                  <p className="text-xs leading-5 text-[#907c80] sm:col-span-2">{upcomingPrediction.cycleLengthDays} ngày là độ dài trung bình từ dữ liệu bạn ghi. Giai đoạn chỉ là ước tính theo lịch, không dự đoán ngày rụng trứng hay khả năng thụ thai.</p>
                </div>
              ) : (
                <p className="mt-5 rounded-2xl border border-dashed border-[#dec9c8] bg-white p-4 text-sm leading-6 text-[#806e70]">
                  {insights?.prediction.available
                    ? 'Khoảng ước tính gần nhất đã qua. Hãy ghi ngày bắt đầu kỳ mới để cập nhật mốc tham khảo.'
                    : 'Cần ít nhất hai ngày bắt đầu đã ghi để ước tính khoảng kỳ tiếp theo. Chưa có đủ dữ liệu thì lịch sử của bạn vẫn dùng bình thường.'}
                </p>
              )}
              {insights?.reminder.due && insights.prediction.windowStart && (
                <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900" role="status">
                  Nhắc riêng trong ứng dụng: khoảng kỳ tiếp theo dự kiến từ {displayDate(insights.prediction.windowStart)}. Đây chỉ là mốc lịch tham khảo.
                </p>
              )}
            </article>

            <article className={`${cardClass} bg-[#fffaf7]`}>
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-[#a54763]"><Heart aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a54763]">CARE11</p>
                  <h2 className="mt-1 text-lg font-semibold">Gợi ý quan tâm nhẹ nhàng</h2>
                </div>
              </div>
              <p className="mt-5 rounded-2xl bg-white p-4 text-sm leading-6 text-[#57444a]">{suggestion}</p>
              <p className="mt-3 text-xs leading-5 text-[#907c80]">Không suy luận triệu chứng hay tâm trạng của người khác. Chỉ hỏi khi bạn thấy phù hợp và tôn trọng quyền riêng tư.</p>
            </article>
          </section>

          <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
            <article className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]"><CalendarHeart aria-hidden="true" size={20} /></span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a54763]">CARE07</p>
                    <h2 className="font-semibold">Lịch chu kỳ của bạn</h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button aria-label="Tháng trước" className={secondaryButtonClass} onClick={() => changeViewMonth(-1)} type="button"><ChevronLeft aria-hidden="true" size={16} /></button>
                  <p aria-live="polite" className="min-w-32 text-center text-sm font-semibold capitalize">{displayMonth(viewMonth)}</p>
                  <button aria-label="Tháng sau" className={secondaryButtonClass} disabled={monthInputValue(viewMonth) >= monthInputValue(new Date())} onClick={() => changeViewMonth(1)} type="button"><ChevronRight aria-hidden="true" size={16} /></button>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-7 gap-1.5 text-center sm:gap-2">
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((weekday) => (
                  <span className="py-2 text-[11px] font-semibold text-[#907c80] sm:text-xs" key={weekday}>{weekday}</span>
                ))}
                {days.map((day, index) => {
                  if (day === null) return <span aria-hidden="true" className="aspect-square" key={`blank-${index}`} />
                  const date = dateForMonthDay(viewMonth, day)
                  const actual = cycles.some((cycle) =>
                    cycle.periodEndDate
                      ? date >= cycle.periodStartDate && date <= cycle.periodEndDate
                      : date === cycle.periodStartDate,
                  )
                  const estimate = Boolean(
                    upcomingPrediction &&
                      date >= upcomingPrediction.windowStart! &&
                      date <= upcomingPrediction.expectedEnd!,
                  )
                  const hasNote = notesByDate.has(date)
                  return (
                    <button
                      aria-label={`${day}${actual ? ', kỳ đã ghi nhận' : ''}${estimate ? ', khoảng dự kiến' : ''}${hasNote ? ', có ghi chú riêng' : ''}`}
                      aria-pressed={selectedDate === date}
                      className={`relative flex aspect-square min-h-9 items-center justify-center rounded-xl text-sm transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#a54763] sm:min-h-10 ${actual ? 'bg-[#a54763] font-semibold text-white' : estimate ? 'border border-amber-300 bg-amber-50 font-semibold text-amber-900' : 'bg-[#fffaf7] text-[#57444a] hover:bg-[#fff0ed]'} ${selectedDate === date ? 'ring-2 ring-[#8e3d56] ring-offset-1' : ''}`}
                      key={date}
                      onClick={() => selectCalendarDate(date)}
                      type="button"
                    >
                      {day}
                      {hasNote && <span aria-hidden="true" className={`absolute bottom-1 size-1 rounded-full ${actual ? 'bg-white' : 'bg-[#a54763]'}`} />}
                    </button>
                  )
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#806e70]">
                <span className="inline-flex items-center gap-2"><i aria-hidden="true" className="size-3 rounded bg-[#a54763]" />Ngày đã ghi nhận</span>
                <span className="inline-flex items-center gap-2"><i aria-hidden="true" className="size-3 rounded border border-amber-300 bg-amber-50" />Khoảng dự kiến</span>
                <span className="inline-flex items-center gap-2"><i aria-hidden="true" className="size-2 rounded-full bg-[#a54763]" />Có ghi chú riêng</span>
              </div>
            </article>

            <article className={cardClass}>
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700"><LockKeyhole aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-violet-700">CARE06</p>
                  <h2 className="font-semibold">Ghi chú ngày {displayDate(selectedDate)}</h2>
                </div>
              </div>
              <form className="mt-5 space-y-4" onSubmit={(event) => void saveNote(event)}>
                <label className="block text-sm font-medium" htmlFor="care-note-date">Ngày
                  <input className={fieldClass} id="care-note-date" max={todayInputValue()} onChange={(event) => selectNoteDate(event.target.value)} required type="date" value={selectedDate} />
                </label>
                <fieldset>
                  <legend className="text-sm font-medium">Tâm trạng (không bắt buộc)</legend>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {moodOptions.map((mood) => (
                      <label className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs ${noteMood === mood.value ? 'border-[#b45570] bg-[#fff4f1] text-[#80384f]' : 'border-[#eadbd8] bg-white text-[#806e70]'}`} key={mood.value}>
                        <input checked={noteMood === mood.value} className="accent-[#a54763]" name="care-mood" onChange={() => setNoteMood(mood.value)} type="radio" />
                        {mood.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="text-sm font-medium">Dấu hiệu muốn ghi</legend>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {symptomOptions.map((symptom) => (
                      <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#eadbd8] bg-white px-3 py-2 text-xs text-[#806e70]" key={symptom.value}>
                        <input checked={noteSymptoms.includes(symptom.value)} className="accent-[#a54763]" onChange={(event) => toggleSymptom(symptom.value, event.target.checked)} type="checkbox" />
                        {symptom.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <button className={`${primaryButtonClass} w-full`} disabled={isSavingNote || (!noteMood && noteSymptoms.length === 0)} type="submit">
                  {isSavingNote ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <Check aria-hidden="true" size={16} />}
                  {isSavingNote ? 'Đang lưu…' : 'Lưu ghi chú riêng tư'}
                </button>
                <p className="text-xs leading-5 text-[#907c80]">Ngày, tâm trạng và dấu hiệu được mã hóa; không chia sẻ cùng tóm tắt chu kỳ.</p>
              </form>
            </article>
          </section>

          <section className="grid items-start gap-5 lg:grid-cols-2">
            <article className={cardClass}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-violet-700">Ghi chú cá nhân</p>
                  <h2 className="mt-1 font-semibold">Ngày {displayDate(selectedDate)}</h2>
                </div>
                {isNotesLoading && <LoaderCircle aria-label="Đang tải ghi chú" className="animate-spin text-[#a54763]" size={18} />}
              </div>
              {notesByDate.get(selectedDate) ? (
                <div className="mt-4 rounded-2xl bg-[#faf7fc] p-4">
                  {notesByDate.get(selectedDate)!.isDemo && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">Dữ liệu mẫu</span>}
                  <p className="text-sm font-semibold">Tâm trạng: {moodLabel(notesByDate.get(selectedDate)!.mood)}</p>
                  <p className="mt-2 text-sm leading-6 text-[#806e70]">Dấu hiệu: {notesByDate.get(selectedDate)!.symptoms.length ? notesByDate.get(selectedDate)!.symptoms.map((value) => symptomOptions.find((item) => item.value === value)?.label ?? value).join(', ') : 'Chưa ghi'}</p>
                  <button className={`${secondaryButtonClass} mt-3`} onClick={() => void deleteNote(notesByDate.get(selectedDate)!)} type="button"><Trash2 aria-hidden="true" size={15} />Xóa ghi chú</button>
                </div>
              ) : (
                <p className="mt-4 rounded-2xl border border-dashed border-[#dec9c8] px-4 py-6 text-center text-sm text-[#806e70]">Chưa có ghi chú cho ngày này.</p>
              )}
            </article>

            <article className={cardClass}>
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"><ShieldCheck aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">CARE08</p>
                  <h2 className="font-semibold">Nhắc riêng trong ứng dụng</h2>
                </div>
              </div>
              <label className="mt-5 flex items-start gap-3 rounded-2xl border border-[#f0e5e0] bg-[#fffdfb] p-4">
                <input checked={settings?.reminderEnabled ?? false} className="mt-1 size-4 accent-[#a54763]" disabled={isSavingSettings || (!predictionIsUpcoming && !settings?.reminderEnabled)} onChange={(event) => void changeSettings({ reminderEnabled: event.target.checked })} type="checkbox" />
                <span><span className="block text-sm font-semibold">Bật nhắc trước kỳ dự kiến</span><span className="mt-1 block text-xs leading-5 text-[#806e70]">Chỉ hiện thông báo riêng khi bạn mở trang Love Care; chưa gửi email, push hoặc nhắc nền.</span></span>
              </label>
              {settings?.reminderEnabled && (
                <label className="mt-4 block text-sm font-medium" htmlFor="care-reminder-days">Nhắc trước
                  <select className={fieldClass} disabled={isSavingSettings} id="care-reminder-days" onChange={(event) => void changeSettings({ reminderDaysBefore: Number(event.target.value) })} value={settings.reminderDaysBefore}>
                    {Array.from({ length: 8 }, (_, daysBefore) => <option key={daysBefore} value={daysBefore}>{daysBefore === 0 ? 'Đúng ngày dự kiến' : `${daysBefore} ngày`}</option>)}
                  </select>
                </label>
              )}
            </article>
          </section>

          <section className="grid items-start gap-5 lg:grid-cols-2">
            <article className={cardClass}>
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><ShieldCheck aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">CARE09 · CARE10</p>
                  <h2 className="font-semibold">Chia sẻ tóm tắt theo lựa chọn</h2>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#806e70]">Mặc định tắt. Khi bật, người ấy chỉ thấy khoảng ngày dự kiến gần nhất; ghi chú tâm trạng, dấu hiệu và lịch sử vẫn riêng tư. Bạn có thể thu hồi bất cứ lúc nào.</p>
              <label className="mt-4 flex items-start gap-3 rounded-2xl border border-[#f0e5e0] bg-[#fffdfb] p-4">
                <input checked={settings?.shareSummary ?? false} className="mt-1 size-4 accent-[#a54763]" disabled={isSavingSettings || (!predictionIsUpcoming && !settings?.shareSummary)} onChange={(event) => void changeSettings({ shareSummary: event.target.checked })} type="checkbox" />
                <span><span className="block text-sm font-semibold">Chia sẻ khoảng ngày dự kiến với người ấy</span><span className="mt-1 block text-xs leading-5 text-[#806e70]">Không gửi triệu chứng, tâm trạng hay các chu kỳ cũ.</span></span>
              </label>
              {!predictionIsUpcoming && !settings?.shareSummary && <p className="mt-3 text-xs leading-5 text-[#907c80]">Cần có khoảng ước tính hiện tại trước khi bật chia sẻ tóm tắt.</p>}
              {isSavingSettings && <p className="mt-3 text-xs text-[#907c80]" role="status">Đang cập nhật quyền riêng tư…</p>}
            </article>

            <article className={cardClass}>
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-50 text-[#a54763]"><Heart aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a54763]">Tóm tắt được chia sẻ</p>
                  <h2 className="font-semibold">Thông tin người ấy cho phép xem</h2>
                </div>
              </div>
              {sharedSummary?.nextPeriodWindow ? (
                <div className="mt-4 rounded-2xl bg-[#fff7f5] p-4">
                  <p className="text-sm font-semibold">{sharedSummary.displayName} đã chia sẻ khoảng ngày dự kiến</p>
                  <p className="mt-2 text-base font-semibold text-[#80384f]">{displayDate(sharedSummary.nextPeriodWindow.startsOn)} – {displayDate(sharedSummary.nextPeriodWindow.endsOn)}</p>
                  <p className="mt-2 text-xs leading-5 text-[#907c80]">Không hiển thị ghi chú hoặc lịch sử. Nếu quyền bị thu hồi, tóm tắt sẽ không còn được trả về.</p>
                </div>
              ) : sharedSummary ? (
                <p className="mt-4 rounded-2xl border border-dashed border-[#dec9c8] px-4 py-6 text-center text-sm leading-6 text-[#806e70]">{sharedSummary.displayName} đã bật chia sẻ, nhưng chưa có khoảng ước tính hiện tại.</p>
              ) : (
                <p className="mt-4 rounded-2xl border border-dashed border-[#dec9c8] px-4 py-6 text-center text-sm leading-6 text-[#806e70]">Người ấy chưa bật chia sẻ tóm tắt, hoặc chưa có đủ dữ liệu để tạo khoảng ước tính.</p>
              )}
            </article>
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]"><LockKeyhole aria-hidden="true" size={20} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a54763]">CARE01 · CARE02 · CARE03</p>
                <h2 className="font-semibold">Lịch sử chu kỳ của bạn</h2>
              </div>
            </div>
            <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(260px,.75fr)_minmax(0,1.25fr)]">
              <form className="space-y-4" onSubmit={(event) => void handleCreateCycle(event)}>
                <label className="block text-sm font-medium" htmlFor="cycle-start-date">Ngày bắt đầu
                  <input className={fieldClass} id="cycle-start-date" max={todayInputValue()} onChange={(event) => setPeriodStartDate(event.target.value)} required type="date" value={periodStartDate} />
                </label>
                <label className="block text-sm font-medium" htmlFor="cycle-end-date">Ngày kết thúc <span className="font-normal text-[#9d898d]">(không bắt buộc)</span>
                  <input className={fieldClass} id="cycle-end-date" max={todayInputValue()} min={periodStartDate || undefined} onChange={(event) => setPeriodEndDate(event.target.value)} type="date" value={periodEndDate} />
                </label>
                <button className={`${primaryButtonClass} w-full`} disabled={isSavingCycle || !periodStartDate} type="submit">
                  {isSavingCycle ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <Plus aria-hidden="true" size={16} />}
                  {isSavingCycle ? 'Đang lưu…' : 'Lưu chu kỳ riêng tư'}
                </button>
                <p className="text-xs leading-5 text-[#907c80]">Ngày bắt đầu và kết thúc được mã hóa trong database.</p>
              </form>
              <div className="min-w-0 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">{cycles.length} bản ghi</h3>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#806e70]"><LockKeyhole aria-hidden="true" size={13} />Chỉ bạn xem</span>
                </div>
                {cycles.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#dec9c8] px-4 py-8 text-center">
                    <p className="font-semibold">Chưa có dữ liệu chu kỳ</p>
                    <p className="mt-2 text-sm leading-6 text-[#806e70]">Thêm một bản ghi để bắt đầu lịch sử riêng của bạn.</p>
                  </div>
                ) : (
                  <div className="max-h-[35rem] space-y-3 overflow-y-auto pr-1">
                    {cycles.map((cycle) => (
                      <article className="rounded-2xl border border-[#f1e8e4] p-4" key={cycle.id}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2"><p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#a54763]">Bắt đầu</p>{cycle.isDemo && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">Dữ liệu mẫu</span>}</div>
                            <p className="mt-1 font-semibold">{displayDate(cycle.periodStartDate)}</p>
                            <p className="mt-1 text-sm text-[#806e70]">{cycle.periodEndDate ? `Kết thúc ${displayDate(cycle.periodEndDate)}` : 'Chưa ghi ngày kết thúc'}</p>
                          </div>
                          <button aria-label={`Xóa chu kỳ bắt đầu ${cycle.periodStartDate}`} className={secondaryButtonClass} disabled={busyCycleId === cycle.id} onClick={() => void handleDeleteCycle(cycle)} type="button"><Trash2 aria-hidden="true" size={15} />Xóa</button>
                        </div>
                        <form className="mt-4 grid gap-3 border-t border-[#f1e8e4] pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" onSubmit={(event) => { event.preventDefault(); void handleUpdateEndDate(cycle) }}>
                          <label className="block text-sm font-medium" htmlFor={`cycle-end-${cycle.id}`}>{cycle.periodEndDate ? 'Cập nhật ngày kết thúc' : 'Ghi ngày kết thúc'}
                            <input className={fieldClass} id={`cycle-end-${cycle.id}`} max={todayInputValue()} min={cycle.periodStartDate} onChange={(event) => setEndDateDrafts((current) => ({ ...current, [cycle.id]: event.target.value }))} required type="date" value={endDateDrafts[cycle.id] ?? cycle.periodEndDate ?? ''} />
                          </label>
                          <button className={secondaryButtonClass} disabled={busyCycleId === cycle.id} type="submit"><Check aria-hidden="true" size={15} />Lưu ngày kết thúc</button>
                        </form>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
          <p className="flex items-start gap-2 rounded-2xl bg-[#fff8f5] px-4 py-3 text-xs leading-5 text-[#806e70]">
            <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#a54763]" size={15} />
            Dự đoán lịch chu kỳ chỉ dùng dữ liệu các ngày bắt đầu đã nhập. Ứng dụng không dự đoán ngày rụng trứng, không xác định khả năng thụ thai và không dùng để tránh thai hay thay thế tư vấn y tế.
          </p>
        </div>
      )}
    </AppShell>
  )
}
