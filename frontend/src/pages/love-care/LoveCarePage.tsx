import {
  CalendarHeart,
  Check,
  LoaderCircle,
  LockKeyhole,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { AppShell } from '../../components/layout/AppShell'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import { createRequestKey } from '../../utils/request-key'
import type { LoveCareCycle } from '../../types/shared-space'

interface CycleResponse {
  cycles?: LoveCareCycle[]
}

interface SingleCycleResponse {
  cycle: LoveCareCycle
}

function todayInputValue(): string {
  const today = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
}

function displayDate(value: string): string {
  return new Date(`${value}T12:00:00`).toLocaleDateString('vi-VN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function orderCycles(cycles: LoveCareCycle[]): LoveCareCycle[] {
  return [...cycles].sort((first, second) =>
    second.periodStartDate.localeCompare(first.periodStartDate),
  )
}

export function LoveCarePage() {
  const [cycles, setCycles] = useState<LoveCareCycle[]>([])
  const [periodStartDate, setPeriodStartDate] = useState('')
  const [periodEndDate, setPeriodEndDate] = useState('')
  const [endDateDrafts, setEndDateDrafts] = useState<Record<string, string>>({})
  const [idempotencyKey, setIdempotencyKey] = useState(createRequestKey)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [busyCycleId, setBusyCycleId] = useState('')
  const [hasLoadFailed, setHasLoadFailed] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadCycles() {
    setError('')
    setHasLoadFailed(false)
    setIsLoading(true)
    try {
      const { data } = await apiClient.get<CycleResponse>('/love-care/cycles')
      setCycles(orderCycles(data.cycles ?? []))
    } catch (loadError) {
      setError(apiErrorMessage(loadError, 'Không tải được lịch sử chu kỳ.'))
      setHasLoadFailed(true)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<CycleResponse>('/love-care/cycles')
      .then(({ data }) => {
        if (mounted) setCycles(orderCycles(data.cycles ?? []))
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setError(apiErrorMessage(loadError, 'Không tải được lịch sử chu kỳ.'))
          setHasLoadFailed(true)
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (periodEndDate && periodEndDate < periodStartDate) {
      setError('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.')
      return
    }

    setIsSaving(true)
    try {
      const { data } = await apiClient.post<SingleCycleResponse>(
        '/love-care/cycles',
        { periodStartDate, periodEndDate: periodEndDate || null },
        { headers: { 'Idempotency-Key': idempotencyKey } },
      )
      setCycles((items) => orderCycles([data.cycle, ...items]))
      setPeriodStartDate('')
      setPeriodEndDate('')
      setIdempotencyKey(createRequestKey())
      setNotice('Chu kỳ đã được lưu riêng tư.')
    } catch (saveError) {
      setError(
        apiErrorMessage(saveError, 'Chưa lưu được chu kỳ. Vui lòng thử lại.'),
      )
    } finally {
      setIsSaving(false)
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
      setCycles((items) =>
        orderCycles(
          items.map((item) => (item.id === cycle.id ? data.cycle : item)),
        ),
      )
      setEndDateDrafts((items) => ({
        ...items,
        [cycle.id]: data.cycle.periodEndDate ?? '',
      }))
      setNotice('Ngày kết thúc đã được cập nhật.')
    } catch (saveError) {
      setError(apiErrorMessage(saveError, 'Chưa cập nhật được ngày kết thúc.'))
    } finally {
      setBusyCycleId('')
    }
  }

  async function handleDelete(cycle: LoveCareCycle) {
    if (
      !window.confirm(
        `Xóa bản ghi bắt đầu ngày ${displayDate(cycle.periodStartDate)}? Thao tác này không thể hoàn tác.`,
      )
    ) {
      return
    }
    setError('')
    setNotice('')
    setBusyCycleId(cycle.id)
    try {
      await apiClient.delete(`/love-care/cycles/${cycle.id}`)
      setCycles((items) => items.filter((item) => item.id !== cycle.id))
      setEndDateDrafts((items) => {
        const remaining = { ...items }
        delete remaining[cycle.id]
        return remaining
      })
      setNotice('Bản ghi chu kỳ đã được xóa.')
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, 'Chưa xóa được bản ghi chu kỳ.'))
    } finally {
      setBusyCycleId('')
    }
  }

  const noticeOrError = error || notice

  return (
    <AppShell>
      <div className="mb-7 max-w-2xl">
        <p className="text-sm font-medium text-[#a54763]">Love Care</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
          Lịch sử chu kỳ
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#806e70] sm:text-base">
          Ghi ngày bắt đầu và kết thúc để lưu lại lịch sử của bạn. Chỉ tài khoản
          của bạn có thể xem dữ liệu này.
        </p>
      </div>

      {noticeOrError && (
        <div
          aria-live="polite"
          className={`mb-5 flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-6 ${error ? 'bg-[#fff2f0] text-[#943f44]' : 'bg-[#f2faf2] text-[#3e704b]'}`}
          role={error ? 'alert' : 'status'}
        >
          {error ? (
            <X aria-hidden="true" className="mt-1 shrink-0" size={16} />
          ) : (
            <Check aria-hidden="true" className="mt-1 shrink-0" size={16} />
          )}
          <span>{noticeOrError}</span>
        </div>
      )}

      {isLoading ? (
        <div
          aria-live="polite"
          className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-8 text-sm text-[#806e70]"
          role="status"
        >
          <span className="inline-flex items-center gap-3">
            <LoaderCircle
              aria-hidden="true"
              className="animate-spin"
              size={17}
            />
            Đang tải lịch sử chu kỳ…
          </span>
        </div>
      ) : hasLoadFailed ? (
        <section className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-6 sm:p-8">
          <p className="text-sm leading-6 text-[#806e70]" role="alert">
            {error || 'Không tải được lịch sử chu kỳ.'}
          </p>
          <button
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#a54763] px-5 py-2.5 text-sm font-semibold text-white"
            onClick={() => void loadCycles()}
            type="button"
          >
            Thử tải lại
          </button>
        </section>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <section className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)] sm:p-7">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                <CalendarHeart aria-hidden="true" size={20} />
              </span>
              <div>
                <h2 className="font-semibold">Ghi chu kỳ</h2>
                <p className="mt-1 text-xs text-[#907c80]">
                  Có thể bổ sung ngày kết thúc sau.
                </p>
              </div>
            </div>

            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => void handleCreate(event)}
            >
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="cycle-start-date"
              >
                Ngày bắt đầu
                <input
                  className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                  id="cycle-start-date"
                  max={todayInputValue()}
                  onChange={(event) => setPeriodStartDate(event.target.value)}
                  required
                  type="date"
                  value={periodStartDate}
                />
              </label>
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="cycle-end-date"
              >
                Ngày kết thúc{' '}
                <span className="font-normal text-[#9d898d]">
                  (không bắt buộc)
                </span>
                <input
                  className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                  id="cycle-end-date"
                  max={todayInputValue()}
                  min={periodStartDate || undefined}
                  onChange={(event) => setPeriodEndDate(event.target.value)}
                  type="date"
                  value={periodEndDate}
                />
              </label>
              <button
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#a54763] px-5 py-3 font-semibold text-white transition hover:bg-[#8e3d56] disabled:cursor-wait disabled:opacity-60"
                disabled={isSaving || !periodStartDate}
                type="submit"
              >
                {isSaving ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin"
                    size={17}
                  />
                ) : (
                  <Plus aria-hidden="true" size={17} />
                )}
                {isSaving ? 'Đang lưu…' : 'Lưu chu kỳ'}
              </button>
            </form>
          </section>

          <section className="min-w-0 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Các chu kỳ đã ghi</h2>
              <span className="rounded-full bg-[#f8e8e7] px-3 py-1 text-xs font-semibold text-[#8e3d56]">
                {cycles.length}
              </span>
            </div>
            {cycles.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-[#dfceca] bg-white px-5 py-10 text-center">
                <LockKeyhole
                  aria-hidden="true"
                  className="mx-auto text-[#b6848e]"
                  size={27}
                />
                <h3 className="mt-4 font-semibold">Chưa có dữ liệu chu kỳ</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#806e70]">
                  Các ghi chép của bạn chỉ hiển thị trong tài khoản này.
                </p>
              </div>
            ) : (
              cycles.map((cycle) => (
                <article
                  className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 sm:p-6"
                  key={cycle.id}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a54763]">
                        Bắt đầu
                      </p>
                      <p className="mt-1 text-lg font-semibold text-[#49373d]">
                        {displayDate(cycle.periodStartDate)}
                      </p>
                      {cycle.periodEndDate ? (
                        <p className="mt-2 text-sm text-[#806e70]">
                          Kết thúc {displayDate(cycle.periodEndDate)}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-[#806e70]">
                          Chưa ghi ngày kết thúc
                        </p>
                      )}
                    </div>
                    <button
                      aria-label={`Xóa chu kỳ bắt đầu ${cycle.periodStartDate}`}
                      className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-full px-3 text-sm font-medium text-[#9c6267] hover:bg-[#fff2f0] disabled:opacity-60"
                      disabled={busyCycleId === cycle.id}
                      onClick={() => void handleDelete(cycle)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={16} /> Xóa
                    </button>
                  </div>
                  <form
                    className="mt-5 grid gap-3 border-t border-[#f1e8e4] pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void handleUpdateEndDate(cycle)
                    }}
                  >
                    <label
                      className="block text-sm font-medium text-[#57444a]"
                      htmlFor={`cycle-end-${cycle.id}`}
                    >
                      {cycle.periodEndDate
                        ? 'Cập nhật ngày kết thúc'
                        : 'Ghi ngày kết thúc'}
                      <input
                        className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                        id={`cycle-end-${cycle.id}`}
                        max={todayInputValue()}
                        min={cycle.periodStartDate}
                        onChange={(event) =>
                          setEndDateDrafts((items) => ({
                            ...items,
                            [cycle.id]: event.target.value,
                          }))
                        }
                        required
                        type="date"
                        value={
                          endDateDrafts[cycle.id] ?? cycle.periodEndDate ?? ''
                        }
                      />
                    </label>
                    <button
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#d9c4c4] bg-white px-4 py-3 text-sm font-semibold text-[#8e3d56] hover:bg-[#fffafa] disabled:cursor-wait disabled:opacity-60"
                      disabled={busyCycleId === cycle.id}
                      type="submit"
                    >
                      <Check aria-hidden="true" size={16} />
                      {busyCycleId === cycle.id
                        ? 'Đang lưu…'
                        : 'Lưu ngày kết thúc'}
                    </button>
                  </form>
                </article>
              ))
            )}
          </section>
        </div>
      )}
    </AppShell>
  )
}
