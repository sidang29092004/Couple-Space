import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  Coins,
  Plus,
  RotateCcw,
  Sparkles,
  WalletCards,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AppShell } from '../../components/layout/AppShell'
import { CoupleRequiredState } from '../../components/common/CoupleRequiredState'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import { createRequestKey } from '../../utils/request-key'
import type {
  FundDetailResponse,
  FundReminderFrequency,
  FundSummary,
  FundTransaction,
  FundTransactionType,
} from '../../types/fund'

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-xl border border-[#eadbd8] bg-white px-3.5 py-2.5 text-sm text-[#35252a] outline-none transition placeholder:text-[#aa999b] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'
const buttonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#a54763] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#ead8d7] bg-white px-4 py-2 text-sm font-semibold text-[#8e3d56] transition hover:bg-[#fff4f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'

const categoryLabels: Record<string, string> = {
  DINING: 'Ăn uống',
  TRAVEL: 'Du lịch',
  DATE: 'Hẹn hò',
  BILLS: 'Hóa đơn',
  OTHER: 'Khác',
}

function formatMoney(value: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(value)} đ`
}

function formatDate(value: string): string {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
    'vi-VN',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    },
  )
}

function dateInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function dateTimeInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function initialPeriod() {
  const now = new Date()
  return {
    from: dateInputValue(new Date(now.getFullYear(), now.getMonth() - 5, 1)),
    to: dateInputValue(now),
  }
}

function getErrorMessage(error: unknown, fallback: string) {
  return apiErrorMessage(error, fallback)
}

function TransactionCard({
  transaction,
  members,
  onReverse,
  isBusy,
}: {
  transaction: FundTransaction
  members: FundDetailResponse['members']
  onReverse: (transaction: FundTransaction, reason: string) => Promise<void>
  isBusy: boolean
}) {
  const [reason, setReason] = useState('')
  const signed = transaction.effectVnd
  const positive = signed >= 0
  return (
    <article className="rounded-2xl border border-[#f1e8e4] bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl ${positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-[#a54763]'}`}
        >
          {positive ? (
            <ArrowDownLeft aria-hidden="true" size={18} />
          ) : (
            <ArrowUpRight aria-hidden="true" size={18} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="break-words font-semibold">
                {transaction.description ||
                  categoryLabels[transaction.category ?? 'OTHER']}
              </h3>
              <p className="mt-1 text-xs text-[#806e70]">
                {formatDate(transaction.occurredAt)} ·{' '}
                {transaction.createdBy.displayName}
              </p>
            </div>
            <p
              className={`shrink-0 font-semibold tabular-nums ${positive ? 'text-emerald-700' : 'text-[#a54763]'}`}
            >
              {positive ? '+' : '−'}
              {formatMoney(Math.abs(signed))}
            </p>
          </div>
          {transaction.shares && (
            <p className="mt-2 text-xs leading-5 text-[#806e70]">
              Chia chi phí: {members[0]?.displayName}{' '}
              {formatMoney(transaction.shares.memberOneVnd ?? 0)} ·{' '}
              {members[1]?.displayName}{' '}
              {formatMoney(transaction.shares.memberTwoVnd ?? 0)}
            </p>
          )}
          {transaction.isReversal && transaction.reversalReason && (
            <p className="mt-2 rounded-xl bg-[#fff7f3] px-3 py-2 text-xs text-[#806e70]">
              Đã hoàn tác giao dịch gốc · {transaction.reversalReason}
            </p>
          )}
          {!transaction.isReversal && transaction.hasReversal && (
            <p className="mt-3 w-fit rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
              Đã có bút toán hoàn tác
            </p>
          )}
          {!transaction.isReversal && !transaction.hasReversal && (
            <details className="mt-3">
              <summary className="w-fit cursor-pointer text-xs font-semibold text-[#9b405d]">
                Hoàn tác giao dịch
              </summary>
              <form
                className="mt-3 flex flex-col gap-2 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (reason.trim()) void onReverse(transaction, reason.trim())
                }}
              >
                <input
                  aria-label="Lý do hoàn tác"
                  className={`${fieldClass} mt-0 min-w-0 flex-1`}
                  maxLength={300}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Nhập lý do để lưu dấu vết"
                  required
                  value={reason}
                />
                <button
                  className={secondaryButtonClass}
                  disabled={isBusy || !reason.trim()}
                  type="submit"
                >
                  <RotateCcw aria-hidden="true" size={15} />
                  Đảo bút toán
                </button>
              </form>
            </details>
          )}
        </div>
      </div>
    </article>
  )
}

export function FundPage() {
  const { user } = useAuth()
  const [funds, setFunds] = useState<FundSummary[]>([])
  const [selectedFundId, setSelectedFundId] = useState('')
  const [detail, setDetail] = useState<FundDetailResponse | null>(null)
  const [hasCouple, setHasCouple] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [busyAction, setBusyAction] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [period, setPeriod] = useState(initialPeriod)
  const [fundKey, setFundKey] = useState(createRequestKey)
  const [transactionKey, setTransactionKey] = useState(createRequestKey)
  const [reminderKey, setReminderKey] = useState(createRequestKey)
  const [fundDraft, setFundDraft] = useState({
    name: '',
    description: '',
    targetVnd: '',
    deadline: '',
  })
  const [transactionDraft, setTransactionDraft] = useState({
    type: 'CONTRIBUTION' as FundTransactionType,
    amountVnd: '',
    category: 'DINING',
    description: '',
    occurredAt: dateTimeInputValue(new Date()),
    myShareVnd: '',
    partnerShareVnd: '',
  })
  const [reminderDraft, setReminderDraft] = useState({
    amountVnd: '',
    frequency: 'MONTHLY' as FundReminderFrequency,
    weekday: '5',
    dayOfMonth: '1',
    startsOn: dateInputValue(new Date()),
    time: '09:00',
  })

  async function loadFunds(preferredFundId = selectedFundId) {
    const { data } = await apiClient.get<{ funds: FundSummary[] }>('/funds')
    setFunds(data.funds)
    const nextId = data.funds.some((fund) => fund.id === preferredFundId)
      ? preferredFundId
      : (data.funds[0]?.id ?? '')
    setSelectedFundId(nextId)
    if (!nextId) {
      setDetail(null)
      return
    }
    const query = new URLSearchParams(period)
    const response = await apiClient.get<FundDetailResponse>(
      `/funds/${nextId}?${query.toString()}`,
    )
    setDetail(response.data)
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ couple: { id: string } | null }>('/couples/me')
      .then(async ({ data }) => {
        if (!mounted) return
        if (!data.couple) {
          setHasCouple(false)
          setIsLoading(false)
          return
        }
        setHasCouple(true)
        const { data: fundData } = await apiClient.get<{
          funds: FundSummary[]
        }>('/funds')
        if (!mounted) return
        setFunds(fundData.funds)
        const firstFund = fundData.funds[0]
        if (firstFund) {
          setSelectedFundId(firstFund.id)
          const query = new URLSearchParams(initialPeriod())
          const response = await apiClient.get<FundDetailResponse>(
            `/funds/${firstFund.id}?${query.toString()}`,
          )
          if (mounted) setDetail(response.data)
        }
      })
      .catch((loadError: unknown) => {
        if (mounted)
          setError(getErrorMessage(loadError, 'Không tải được quỹ chung.'))
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const maxTrend = useMemo(
    () =>
      Math.max(
        1,
        ...(detail?.statistics.monthlyTrend.flatMap((item) => [
          item.contributionsVnd,
          item.expensesVnd,
        ]) ?? [1]),
      ),
    [detail?.statistics.monthlyTrend],
  )
  const maxCategory = Math.max(
    1,
    ...(detail?.statistics.categories.map((item) => item.amountVnd) ?? [1]),
  )
  const myMember = detail?.members.find((member) => member.id === user?.id)
  const partner = detail?.members.find((member) => member.id !== user?.id)
  const splitTotal =
    Number(transactionDraft.myShareVnd || 0) +
    Number(transactionDraft.partnerShareVnd || 0)
  const amount = Number(transactionDraft.amountVnd || 0)

  async function refresh(selected = selectedFundId) {
    setError('')
    await loadFunds(selected)
  }

  async function selectFund(fundId: string) {
    setSelectedFundId(fundId)
    setError('')
    setIsLoading(true)
    try {
      const query = new URLSearchParams(period)
      const { data } = await apiClient.get<FundDetailResponse>(
        `/funds/${fundId}?${query.toString()}`,
      )
      setDetail(data)
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Không tải được thông tin quỹ.'))
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreateFund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusyAction('fund')
    setError('')
    setNotice('')
    try {
      const { data } = await apiClient.post<{ fund: { id: string } }>(
        '/funds',
        {
          ...fundDraft,
          targetVnd: fundDraft.targetVnd ? Number(fundDraft.targetVnd) : null,
          deadline: fundDraft.deadline || null,
        },
        { headers: { 'Idempotency-Key': fundKey } },
      )
      setFundKey(createRequestKey())
      setFundDraft({ name: '', description: '', targetVnd: '', deadline: '' })
      await refresh(data.fund.id)
      setNotice('Đã tạo quỹ chung và mục tiêu tiết kiệm.')
    } catch (createError) {
      setError(getErrorMessage(createError, 'Chưa tạo được quỹ.'))
    } finally {
      setBusyAction('')
    }
  }

  async function handleCreateTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedFundId) return
    if (transactionDraft.type === 'EXPENSE' && splitTotal !== amount) {
      setError('Hai phần chia phải cộng đúng bằng tổng khoản chi.')
      return
    }
    setBusyAction('transaction')
    setError('')
    setNotice('')
    try {
      await apiClient.post(
        `/funds/${selectedFundId}/transactions`,
        {
          ...transactionDraft,
          amountVnd: amount,
          occurredAt: new Date(transactionDraft.occurredAt).toISOString(),
          myShareVnd:
            transactionDraft.type === 'EXPENSE'
              ? Number(transactionDraft.myShareVnd)
              : undefined,
          partnerShareVnd:
            transactionDraft.type === 'EXPENSE'
              ? Number(transactionDraft.partnerShareVnd)
              : undefined,
        },
        { headers: { 'Idempotency-Key': transactionKey } },
      )
      setTransactionKey(createRequestKey())
      setTransactionDraft({
        type: 'CONTRIBUTION',
        amountVnd: '',
        category: 'DINING',
        description: '',
        occurredAt: dateTimeInputValue(new Date()),
        myShareVnd: '',
        partnerShareVnd: '',
      })
      await refresh()
      setNotice('Đã ghi giao dịch vào sổ quỹ.')
    } catch (createError) {
      setError(getErrorMessage(createError, 'Chưa ghi được giao dịch.'))
    } finally {
      setBusyAction('')
    }
  }

  async function handleCreateReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedFundId) return
    setBusyAction('reminder')
    setError('')
    setNotice('')
    try {
      const [hours, minutes] = reminderDraft.time.split(':').map(Number)
      await apiClient.post(
        `/funds/${selectedFundId}/reminder-schedules`,
        {
          amountVnd: Number(reminderDraft.amountVnd),
          frequency: reminderDraft.frequency,
          weekday:
            reminderDraft.frequency === 'WEEKLY'
              ? Number(reminderDraft.weekday)
              : undefined,
          dayOfMonth:
            reminderDraft.frequency === 'MONTHLY'
              ? Number(reminderDraft.dayOfMonth)
              : undefined,
          startsOn: reminderDraft.startsOn,
          minutesAfterMidnight: hours * 60 + minutes,
        },
        { headers: { 'Idempotency-Key': reminderKey } },
      )
      setReminderKey(createRequestKey())
      await refresh()
      setNotice('Đã lưu lịch nhắc. Người còn lại cần đồng ý để bật nhắc chung.')
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Chưa lưu được lịch nhắc.'))
    } finally {
      setBusyAction('')
    }
  }

  async function handleAgreement() {
    if (!selectedFundId || !detail?.schedule) return
    setBusyAction('agreement')
    setError('')
    setNotice('')
    try {
      await apiClient.put(
        `/funds/${selectedFundId}/reminder-schedules/${detail.schedule.id}/agreement`,
      )
      await refresh()
      setNotice('Đã ghi nhận đồng ý lịch nhắc phiên bản hiện tại.')
    } catch (agreeError) {
      setError(getErrorMessage(agreeError, 'Chưa xác nhận được lịch nhắc.'))
    } finally {
      setBusyAction('')
    }
  }

  async function handleReverse(transaction: FundTransaction, reason: string) {
    setBusyAction(transaction.id)
    setError('')
    setNotice('')
    try {
      await apiClient.post(`/funds/transactions/${transaction.id}/reversal`, {
        reason,
      })
      await refresh()
      setNotice(
        'Đã thêm bút toán hoàn tác. Giao dịch gốc vẫn được giữ trong lịch sử.',
      )
    } catch (reverseError) {
      setError(getErrorMessage(reverseError, 'Chưa hoàn tác được giao dịch.'))
    } finally {
      setBusyAction('')
    }
  }

  async function handlePeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedFundId) return
    setIsLoading(true)
    setError('')
    try {
      const query = new URLSearchParams(period)
      const { data } = await apiClient.get<FundDetailResponse>(
        `/funds/${selectedFundId}?${query.toString()}`,
      )
      setDetail(data)
    } catch (periodError) {
      setError(
        getErrorMessage(
          periodError,
          'Không tải được thống kê theo khoảng ngày.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading && hasCouple === null) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl animate-pulse rounded-3xl border border-[#f0e5e0] bg-white p-8 text-center text-sm text-[#806e70]">
          Đang tải quỹ chung…
        </div>
      </AppShell>
    )
  }

  if (hasCouple === false) {
    return (
      <AppShell>
        <CoupleRequiredState feature="Quỹ chung" />
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#693848] via-[#8d4960] to-[#bf7b78] px-5 py-7 text-white shadow-sm sm:px-8 sm:py-9">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
              <Coins aria-hidden="true" size={15} /> Quỹ chung của hai bạn
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
              Cùng dành dụm cho điều mình mong
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/85 sm:text-base">
              Ghi thu, chi và cách chia sẻ chi phí. Đây là sổ theo dõi nội bộ;
              ứng dụng không giữ hay chuyển tiền thật.
            </p>
          </div>
          <Sparkles
            aria-hidden="true"
            className="absolute -right-4 -top-6 size-36 text-white/10 sm:right-6 sm:top-4 sm:size-48"
          />
        </header>

        {error && (
          <div
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            {error}
          </div>
        )}
        {notice && (
          <div
            className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            role="status"
          >
            {notice}
          </div>
        )}

        {funds.length > 0 && (
          <div
            aria-label="Các quỹ"
            className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap"
            role="list"
          >
            {funds.map((fund) => (
              <button
                aria-pressed={selectedFundId === fund.id}
                className={`min-w-0 rounded-2xl border px-4 py-3 text-left transition sm:min-w-48 ${selectedFundId === fund.id ? 'border-[#a54763] bg-[#f8e8e7] text-[#80384f]' : 'border-[#f0e5e0] bg-white hover:bg-[#fff4f1]'}`}
                key={fund.id}
                onClick={() => void selectFund(fund.id)}
                type="button"
              >
                <span className="block break-words text-sm font-semibold">
                  {fund.name}
                </span>
                <span className="mt-1 block text-xs tabular-nums">
                  {formatMoney(fund.balanceVnd)}
                </span>
              </button>
            ))}
          </div>
        )}

        {!detail ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,.9fr)]">
            <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                  <WalletCards aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold">Tạo quỹ đầu tiên</h2>
                  <p className="text-sm text-[#806e70]">
                    Chọn một mục tiêu để hai bạn cùng theo dõi.
                  </p>
                </div>
              </div>
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => void handleCreateFund(event)}
              >
                <label className="block text-sm font-medium">
                  Tên quỹ
                  <input
                    className={fieldClass}
                    maxLength={100}
                    onChange={(event) =>
                      setFundDraft({ ...fundDraft, name: event.target.value })
                    }
                    placeholder="Ví dụ: Chuyến đi Đà Lạt"
                    required
                    value={fundDraft.name}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Mô tả
                  <textarea
                    className={fieldClass}
                    maxLength={500}
                    onChange={(event) =>
                      setFundDraft({
                        ...fundDraft,
                        description: event.target.value,
                      })
                    }
                    placeholder="Điều hai bạn muốn dành dụm"
                    rows={2}
                    value={fundDraft.description}
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Mục tiêu (VND)
                    <input
                      className={fieldClass}
                      min="1"
                      onChange={(event) =>
                        setFundDraft({
                          ...fundDraft,
                          targetVnd: event.target.value,
                        })
                      }
                      placeholder="Tùy chọn"
                      type="number"
                      value={fundDraft.targetVnd}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Thời hạn
                    <input
                      className={fieldClass}
                      onChange={(event) =>
                        setFundDraft({
                          ...fundDraft,
                          deadline: event.target.value,
                        })
                      }
                      type="date"
                      value={fundDraft.deadline}
                    />
                  </label>
                </div>
                <button
                  className={`${buttonClass} w-full`}
                  disabled={busyAction === 'fund'}
                  type="submit"
                >
                  <Plus aria-hidden="true" size={16} />
                  Tạo quỹ chung
                </button>
              </form>
            </section>
            <aside className="rounded-3xl border border-dashed border-[#dec9c8] bg-white/70 p-6 sm:p-8">
              <h2 className="text-lg font-semibold">Một nơi để cùng nhìn rõ</h2>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-[#806e70]">
                <li>• Mỗi người tự ghi khoản đóng góp của mình.</li>
                <li>• Khoản chi có thể ghi rõ phần của từng người.</li>
                <li>
                  • Bút toán đã ghi chỉ được đảo bằng giao dịch mới, không bị
                  xóa khỏi lịch sử.
                </li>
                <li>
                  • Nhắc đóng góp chỉ bật sau khi cả hai cùng đồng ý lịch.
                </li>
              </ul>
            </aside>
          </div>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Số dư quỹ</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums">
                  {formatMoney(detail.fund.balanceVnd)}
                </p>
                <p className="mt-1 text-xs text-[#927e80]">
                  Tổng thu sau hoàn tác trừ tổng chi sau hoàn tác
                </p>
              </div>
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Tổng đóng góp</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-emerald-700">
                  {formatMoney(detail.fund.contributionsVnd)}
                </p>
                <p className="mt-1 text-xs text-[#927e80]">
                  {detail.members
                    .map((member) => member.displayName)
                    .join(' · ')}
                </p>
              </div>
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Tổng chi</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[#a54763]">
                  {formatMoney(detail.fund.expensesVnd)}
                </p>
                <p className="mt-1 text-xs text-[#927e80]">
                  {detail.transactions.length} giao dịch trong khoảng đang xem
                </p>
              </div>
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Tiến độ mục tiêu</p>
                {detail.fund.targetVnd ? (
                  <>
                    <p className="mt-2 text-2xl font-semibold tabular-nums">
                      {detail.fund.progressPercent ?? 0}%
                    </p>
                    <div
                      aria-label={`Đạt ${detail.fund.progressPercent ?? 0}% mục tiêu`}
                      className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3e9e5]"
                      role="img"
                    >
                      <div
                        className="h-full rounded-full bg-[#b45570] transition-all"
                        style={{
                          width: `${detail.fund.progressPercent ?? 0}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-[#927e80]">
                      Mục tiêu {formatMoney(detail.fund.targetVnd)}
                      {detail.fund.deadline
                        ? ` · đến ${formatDate(detail.fund.deadline)}`
                        : ''}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-[#806e70]">
                    Chưa đặt mục tiêu tiết kiệm.
                  </p>
                )}
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
              <div className="space-y-6">
                <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">
                        Thu chi theo thời gian
                      </h2>
                      <p className="mt-1 text-sm text-[#806e70]">
                        Lọc lịch sử, thống kê và biểu đồ theo khoảng ngày.
                      </p>
                    </div>
                    <form
                      className="grid grid-cols-2 gap-2 sm:flex"
                      onSubmit={(event) => void handlePeriod(event)}
                    >
                      <label className="text-xs font-medium text-[#806e70]">
                        Từ
                        <input
                          aria-label="Thống kê từ ngày"
                          className={`${fieldClass} mt-1 min-h-10`}
                          onChange={(event) =>
                            setPeriod({ ...period, from: event.target.value })
                          }
                          required
                          type="date"
                          value={period.from}
                        />
                      </label>
                      <label className="text-xs font-medium text-[#806e70]">
                        Đến
                        <input
                          aria-label="Thống kê đến ngày"
                          className={`${fieldClass} mt-1 min-h-10`}
                          onChange={(event) =>
                            setPeriod({ ...period, to: event.target.value })
                          }
                          required
                          type="date"
                          value={period.to}
                        />
                      </label>
                      <button
                        aria-label="Áp dụng khoảng ngày"
                        className={`${buttonClass} col-span-2 self-end sm:col-span-1`}
                        disabled={isLoading}
                        type="submit"
                      >
                        Xem
                      </button>
                    </form>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-emerald-50 px-4 py-3">
                      <p className="text-xs text-emerald-800">Thu trong kỳ</p>
                      <p className="mt-1 font-semibold tabular-nums text-emerald-800">
                        {formatMoney(detail.statistics.contributionsVnd)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-rose-50 px-4 py-3">
                      <p className="text-xs text-rose-800">Chi trong kỳ</p>
                      <p className="mt-1 font-semibold tabular-nums text-rose-800">
                        {formatMoney(detail.statistics.expensesVnd)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#fff7f3] px-4 py-3">
                      <p className="text-xs text-[#805a62]">Thay đổi số dư</p>
                      <p className="mt-1 font-semibold tabular-nums text-[#805a62]">
                        {formatMoney(detail.statistics.balanceChangeVnd)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {detail.statistics.contributors.map((member) => (
                      <div
                        className="rounded-2xl border border-[#f1e8e4] px-4 py-3"
                        key={member.id}
                      >
                        <p className="text-xs text-[#806e70]">
                          Đóng góp của {member.displayName} trong kỳ
                        </p>
                        <p className="mt-1 font-semibold tabular-nums">
                          {formatMoney(member.amountVnd)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div
                    aria-label="Biểu đồ thu chi theo tháng; mỗi thanh được so với giá trị lớn nhất trong khoảng"
                    className="mt-6 space-y-3"
                    role="img"
                  >
                    {detail.statistics.monthlyTrend.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-[#dec9c8] px-4 py-6 text-center text-sm text-[#806e70]">
                        Chưa có giao dịch trong khoảng ngày này.
                      </p>
                    ) : (
                      detail.statistics.monthlyTrend.map((month) => (
                        <div
                          className="grid grid-cols-[42px_minmax(0,1fr)] gap-3 sm:grid-cols-[72px_minmax(0,1fr)]"
                          key={month.month}
                        >
                          <span className="pt-1 text-xs font-medium text-[#806e70]">
                            {month.month}
                          </span>
                          <div className="space-y-1.5">
                            <div className="flex h-3 overflow-hidden rounded-full bg-[#f3e9e5]">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{
                                  width: `${(month.contributionsVnd / maxTrend) * 100}%`,
                                }}
                              />
                            </div>
                            <div className="flex h-3 overflow-hidden rounded-full bg-[#f3e9e5]">
                              <div
                                className="h-full rounded-full bg-[#bd6376]"
                                style={{
                                  width: `${(month.expensesVnd / maxTrend) * 100}%`,
                                }}
                              />
                            </div>
                            <div className="flex flex-wrap gap-x-4 text-[11px] text-[#806e70]">
                              <span>
                                Thu {formatMoney(month.contributionsVnd)}
                              </span>
                              <span>Chi {formatMoney(month.expensesVnd)}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                    {detail.statistics.monthlyTrend.length > 0 && (
                      <div className="flex gap-4 border-t border-[#f1e8e4] pt-3 text-xs text-[#806e70]">
                        <span className="inline-flex items-center gap-1.5">
                          <i className="size-2.5 rounded-full bg-emerald-500" />{' '}
                          Thu
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <i className="size-2.5 rounded-full bg-[#bd6376]" />{' '}
                          Chi
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="mt-6 border-t border-[#f1e8e4] pt-5">
                    <h3 className="font-semibold">Cơ cấu khoản chi</h3>
                    {detail.statistics.categories.length === 0 ? (
                      <p className="mt-2 text-sm text-[#806e70]">
                        Chưa có khoản chi trong kỳ.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {detail.statistics.categories.map((item) => (
                          <div key={item.category}>
                            <div className="flex justify-between gap-3 text-sm">
                              <span>
                                {categoryLabels[item.category] ?? item.category}
                              </span>
                              <span className="font-medium tabular-nums">
                                {formatMoney(item.amountVnd)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#f3e9e5]">
                              <div
                                className="h-full rounded-full bg-[#b45570]"
                                style={{
                                  width: `${Math.max(0, (item.amountVnd / maxCategory) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">
                        Lịch sử giao dịch
                      </h2>
                      <p className="mt-1 text-sm text-[#806e70]">
                        Bản gốc và bút toán hoàn tác cùng được lưu.
                      </p>
                    </div>
                    <span className="rounded-full bg-[#fff4f1] px-3 py-1 text-xs font-semibold text-[#8e3d56]">
                      {detail.transactions.length}
                    </span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {detail.transactions.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#dec9c8] px-4 py-8 text-center text-sm text-[#806e70]">
                        Chưa có khoản thu hoặc chi trong khoảng này.
                      </div>
                    ) : (
                      detail.transactions.map((transaction) => (
                        <TransactionCard
                          isBusy={busyAction === transaction.id}
                          key={transaction.id}
                          members={detail.members}
                          onReverse={handleReverse}
                          transaction={transaction}
                        />
                      ))
                    )}
                  </div>
                </section>
              </div>

              <aside className="space-y-6">
                <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <ArrowLeftRight aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <h2 className="font-semibold">Ghi sổ quỹ</h2>
                      <p className="text-xs text-[#806e70]">
                        Mỗi người ghi khoản đóng góp do mình tự báo.
                      </p>
                    </div>
                  </div>
                  <form
                    className="mt-4 space-y-3"
                    onSubmit={(event) => void handleCreateTransaction(event)}
                  >
                    <label className="block text-sm font-medium">
                      Loại giao dịch
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setTransactionDraft({
                            ...transactionDraft,
                            type: event.target.value as FundTransactionType,
                          })
                        }
                        value={transactionDraft.type}
                      >
                        <option value="CONTRIBUTION">Tôi đã đóng góp</option>
                        <option value="EXPENSE">Khoản chi chung</option>
                      </select>
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-medium">
                        Số tiền (VND)
                        <input
                          className={fieldClass}
                          min="1"
                          max="1000000000"
                          onChange={(event) =>
                            setTransactionDraft({
                              ...transactionDraft,
                              amountVnd: event.target.value,
                            })
                          }
                          required
                          type="number"
                          value={transactionDraft.amountVnd}
                        />
                      </label>
                      <label className="block text-sm font-medium">
                        Danh mục
                        <select
                          className={fieldClass}
                          onChange={(event) =>
                            setTransactionDraft({
                              ...transactionDraft,
                              category: event.target.value,
                            })
                          }
                          value={transactionDraft.category}
                        >
                          <option value="DINING">Ăn uống</option>
                          <option value="TRAVEL">Du lịch</option>
                          <option value="DATE">Hẹn hò</option>
                          <option value="BILLS">Hóa đơn</option>
                          <option value="OTHER">Khác</option>
                        </select>
                      </label>
                    </div>
                    {transactionDraft.type === 'EXPENSE' && (
                      <fieldset className="rounded-2xl bg-[#fff8f5] p-3">
                        <legend className="px-1 text-sm font-semibold">
                          Chia sẻ khoản chi
                        </legend>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block text-xs font-medium">
                            {myMember?.displayName ?? 'Phần của tôi'} (VND)
                            <input
                              className={fieldClass}
                              min="0"
                              onChange={(event) =>
                                setTransactionDraft({
                                  ...transactionDraft,
                                  myShareVnd: event.target.value,
                                })
                              }
                              required
                              type="number"
                              value={transactionDraft.myShareVnd}
                            />
                          </label>
                          <label className="block text-xs font-medium">
                            {partner?.displayName ?? 'Người còn lại'} (VND)
                            <input
                              className={fieldClass}
                              min="0"
                              onChange={(event) =>
                                setTransactionDraft({
                                  ...transactionDraft,
                                  partnerShareVnd: event.target.value,
                                })
                              }
                              required
                              type="number"
                              value={transactionDraft.partnerShareVnd}
                            />
                          </label>
                        </div>
                        <p
                          className={`mt-2 text-xs ${splitTotal === amount ? 'text-emerald-700' : 'text-[#8e3d56]'}`}
                        >
                          Tổng chia {formatMoney(splitTotal)} / khoản chi{' '}
                          {formatMoney(amount)}
                        </p>
                      </fieldset>
                    )}
                    <label className="block text-sm font-medium">
                      Thời điểm
                      <input
                        className={fieldClass}
                        onChange={(event) =>
                          setTransactionDraft({
                            ...transactionDraft,
                            occurredAt: event.target.value,
                          })
                        }
                        required
                        type="datetime-local"
                        value={transactionDraft.occurredAt}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      Ghi chú
                      <input
                        className={fieldClass}
                        maxLength={300}
                        onChange={(event) =>
                          setTransactionDraft({
                            ...transactionDraft,
                            description: event.target.value,
                          })
                        }
                        placeholder={
                          transactionDraft.type === 'CONTRIBUTION'
                            ? 'Ví dụ: Tiền tiết kiệm tháng này'
                            : 'Ví dụ: Vé tàu cho chuyến đi'
                        }
                        value={transactionDraft.description}
                      />
                    </label>
                    <button
                      className={`${buttonClass} w-full`}
                      disabled={
                        busyAction === 'transaction' ||
                        (transactionDraft.type === 'EXPENSE' &&
                          splitTotal !== amount)
                      }
                      type="submit"
                    >
                      <Plus aria-hidden="true" size={16} />
                      Ghi giao dịch
                    </button>
                  </form>
                </section>

                <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-2xl bg-[#fff4e7] text-amber-700">
                      <CalendarClock aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <h2 className="font-semibold">Nhắc đóng góp</h2>
                      <p className="text-xs text-[#806e70]">
                        Lịch chỉ hoạt động khi cả hai đồng ý.
                      </p>
                    </div>
                  </div>
                  {detail.schedule && (
                    <div className="mt-4 rounded-2xl bg-[#fff8f5] p-4 text-sm">
                      <p className="font-semibold">
                        {formatMoney(detail.schedule.amountVnd)} ·{' '}
                        {detail.schedule.frequency === 'WEEKLY'
                          ? `mỗi ${['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'][detail.schedule.weekday ?? 0]}`
                          : `ngày ${detail.schedule.dayOfMonth} hằng tháng`}
                      </p>
                      {detail.schedule.reminderActive &&
                      detail.schedule.nextReminderAt ? (
                        <p className="mt-1 text-xs text-emerald-800">
                          Đã đồng ý · lần tới{' '}
                          {new Date(
                            detail.schedule.nextReminderAt,
                          ).toLocaleString('vi-VN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </p>
                      ) : (
                        <>
                          <p className="mt-1 text-xs text-[#806e70]">
                            Đang chờ:{' '}
                            {detail.schedule.pendingMembers
                              .map((member) => member.displayName)
                              .join(', ')}
                          </p>
                          {detail.schedule.pendingMembers.some(
                            (member) => member.id === user?.id,
                          ) && (
                            <button
                              className={`${secondaryButtonClass} mt-3 w-full`}
                              disabled={busyAction === 'agreement'}
                              onClick={() => void handleAgreement()}
                              type="button"
                            >
                              <Check aria-hidden="true" size={15} />
                              Tôi đồng ý lịch này
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                  <form
                    className="mt-4 space-y-3 border-t border-[#f1e8e4] pt-4"
                    onSubmit={(event) => void handleCreateReminder(event)}
                  >
                    <p className="text-sm font-semibold">Đề xuất lịch mới</p>
                    <label className="block text-sm font-medium">
                      Mức đóng góp mỗi kỳ (VND)
                      <input
                        className={fieldClass}
                        min="1"
                        onChange={(event) =>
                          setReminderDraft({
                            ...reminderDraft,
                            amountVnd: event.target.value,
                          })
                        }
                        required
                        type="number"
                        value={reminderDraft.amountVnd}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-sm font-medium">
                        Chu kỳ
                        <select
                          className={fieldClass}
                          onChange={(event) =>
                            setReminderDraft({
                              ...reminderDraft,
                              frequency: event.target
                                .value as FundReminderFrequency,
                            })
                          }
                          value={reminderDraft.frequency}
                        >
                          <option value="MONTHLY">Hằng tháng</option>
                          <option value="WEEKLY">Hằng tuần</option>
                        </select>
                      </label>
                      {reminderDraft.frequency === 'MONTHLY' ? (
                        <label className="block text-sm font-medium">
                          Ngày trong tháng
                          <select
                            className={fieldClass}
                            onChange={(event) =>
                              setReminderDraft({
                                ...reminderDraft,
                                dayOfMonth: event.target.value,
                              })
                            }
                            value={reminderDraft.dayOfMonth}
                          >
                            {Array.from({ length: 28 }, (_, index) => (
                              <option key={index + 1} value={index + 1}>
                                {index + 1}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <label className="block text-sm font-medium">
                          Thứ
                          <select
                            className={fieldClass}
                            onChange={(event) =>
                              setReminderDraft({
                                ...reminderDraft,
                                weekday: event.target.value,
                              })
                            }
                            value={reminderDraft.weekday}
                          >
                            {[
                              'Chủ nhật',
                              'Thứ hai',
                              'Thứ ba',
                              'Thứ tư',
                              'Thứ năm',
                              'Thứ sáu',
                              'Thứ bảy',
                            ].map((day, index) => (
                              <option key={day} value={index}>
                                {day}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-sm font-medium">
                        Bắt đầu
                        <input
                          className={fieldClass}
                          onChange={(event) =>
                            setReminderDraft({
                              ...reminderDraft,
                              startsOn: event.target.value,
                            })
                          }
                          required
                          type="date"
                          value={reminderDraft.startsOn}
                        />
                      </label>
                      <label className="block text-sm font-medium">
                        Giờ nhắc
                        <input
                          className={fieldClass}
                          onChange={(event) =>
                            setReminderDraft({
                              ...reminderDraft,
                              time: event.target.value,
                            })
                          }
                          required
                          type="time"
                          value={reminderDraft.time}
                        />
                      </label>
                    </div>
                    <button
                      className={`${secondaryButtonClass} w-full`}
                      disabled={busyAction === 'reminder'}
                      type="submit"
                    >
                      <CalendarClock aria-hidden="true" size={16} />
                      Lưu và xin đồng ý
                    </button>
                  </form>
                </section>

                <div className="rounded-3xl border border-[#f0e5e0] bg-[#fff8f5] p-5 text-sm leading-6 text-[#806e70]">
                  <p className="flex items-center gap-2 font-semibold text-[#704653]">
                    <Sparkles aria-hidden="true" size={16} />
                    Sổ quỹ có thể sửa sai an toàn
                  </p>
                  <p className="mt-2">
                    Nếu nhập nhầm, hãy thêm bút toán hoàn tác có lý do rồi ghi
                    giao dịch đúng. Lịch sử gốc được giữ nguyên để hai bạn cùng
                    đối chiếu.
                  </p>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </AppShell>
  )
}
