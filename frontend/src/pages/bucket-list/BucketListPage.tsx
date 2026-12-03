import {
  Archive,
  Award,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  ImagePlus,
  ListChecks,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AppShell } from '../../components/layout/AppShell'
import { CoupleRequiredState } from '../../components/common/CoupleRequiredState'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import { createRequestKey } from '../../utils/request-key'
import type {
  BucketCategory,
  BucketChallenge,
  BucketChallengeStatus,
  BucketItem,
  BucketListResponse,
} from '../../types/bucket-list'

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-xl border border-[#eadbd8] bg-white px-3.5 py-2.5 text-sm text-[#35252a] outline-none transition placeholder:text-[#aa999b] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'
const buttonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#a54763] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#ead8d7] bg-white px-4 py-2 text-sm font-semibold text-[#8e3d56] transition hover:bg-[#fff4f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'

const categories: Array<{ value: BucketCategory; label: string }> = [
  { value: 'TRAVEL', label: 'Du lịch' },
  { value: 'FOOD', label: 'Ăn uống' },
  { value: 'LEARNING', label: 'Học hỏi' },
  { value: 'EXPERIENCE', label: 'Trải nghiệm' },
  { value: 'OTHER', label: 'Khác' },
]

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

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'))
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Không đọc được tệp ảnh.'))
        return
      }
      resolve(reader.result.split(',')[1] ?? '')
    }
    reader.readAsDataURL(file)
  })
}

function ChallengeCard({
  challenge,
  onStatus,
  isBusy,
}: {
  challenge: BucketChallenge
  onStatus: (challenge: BucketChallenge, status: BucketChallengeStatus) => void
  isBusy: boolean
}) {
  const challengeEnded = new Date(`${challenge.endsOn}T23:59:59`) < new Date()
  return (
    <article className="rounded-2xl border border-[#f1e8e4] bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <Flame aria-hidden="true" size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold">{challenge.title}</h3>
              <p className="mt-1 text-xs text-[#806e70]">
                {challenge.durationDays} ngày · {formatDate(challenge.startsOn)}{' '}
                – {formatDate(challenge.endsOn)}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${challenge.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : challenge.status === 'CANCELLED' ? 'bg-stone-100 text-stone-600' : 'bg-[#fff4e7] text-amber-800'}`}
            >
              {challenge.status === 'COMPLETED'
                ? 'Đã hoàn tất'
                : challenge.status === 'CANCELLED'
                  ? 'Đã dừng'
                  : challenge.goalReached
                    ? 'Đã đạt mục tiêu'
                    : challengeEnded
                      ? 'Đã hết thời gian'
                      : `Còn ${challenge.daysRemaining} ngày`}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#806e70]">
            <span>
              {challenge.completedCount}/{challenge.targetCompletions} mục tiêu
              đã xong
            </span>
            <span>{challenge.progressPercent}%</span>
          </div>
          <div
            aria-label={`Tiến độ ${challenge.progressPercent}%`}
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#f3e9e5]"
            role="img"
          >
            <div
              className="h-full rounded-full bg-[#b45570] transition-all"
              style={{ width: `${challenge.progressPercent}%` }}
            />
          </div>
          {challenge.status === 'ACTIVE' && (
            <div className="mt-3 flex flex-wrap gap-2">
              {challenge.goalReached && (
                <button
                  className={buttonClass}
                  disabled={isBusy}
                  onClick={() => onStatus(challenge, 'COMPLETED')}
                  type="button"
                >
                  <Check aria-hidden="true" size={15} />
                  Ghi nhận hoàn tất
                </button>
              )}
              <button
                className={secondaryButtonClass}
                disabled={isBusy}
                onClick={() => onStatus(challenge, 'CANCELLED')}
                type="button"
              >
                Dừng thử thách
              </button>
            </div>
          )}
          {challenge.status !== 'ACTIVE' && (
            <button
              className={`${secondaryButtonClass} mt-3`}
              disabled={isBusy}
              onClick={() => onStatus(challenge, 'ACTIVE')}
              type="button"
            >
              Mở lại
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export function BucketListPage() {
  const [data, setData] = useState<BucketListResponse | null>(null)
  const [hasCouple, setHasCouple] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [busyAction, setBusyAction] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [listKey, setListKey] = useState(createRequestKey)
  const [itemKey, setItemKey] = useState(createRequestKey)
  const [challengeKey, setChallengeKey] = useState(createRequestKey)
  const [evidenceKeys, setEvidenceKeys] = useState<Record<string, string>>({})
  const [filters, setFilters] = useState({
    search: '',
    category: '' as BucketCategory | '',
    status: '' as 'ACTIVE' | 'COMPLETED' | 'ARCHIVED' | '',
  })
  const [listDraft, setListDraft] = useState({
    name: 'Điều hai bạn muốn cùng làm',
    description: '',
  })
  const [itemDraft, setItemDraft] = useState({
    title: '',
    description: '',
    category: 'EXPERIENCE' as BucketCategory,
  })
  const [challengeDraft, setChallengeDraft] = useState({
    title: '',
    durationDays: '7' as '7' | '30',
    targetCompletions: '3',
    startsOn: dateInputValue(new Date()),
  })
  const [editItemId, setEditItemId] = useState('')
  const [editDraft, setEditDraft] = useState({
    title: '',
    description: '',
    category: 'EXPERIENCE' as BucketCategory,
  })

  async function fetchBucketList(currentFilters = filters) {
    const query = new URLSearchParams()
    if (currentFilters.search.trim())
      query.set('search', currentFilters.search.trim())
    if (currentFilters.category) query.set('category', currentFilters.category)
    if (currentFilters.status) query.set('status', currentFilters.status)
    const suffix = query.size ? `?${query.toString()}` : ''
    const { data: result } = await apiClient.get<BucketListResponse>(
      `/bucket-list${suffix}`,
    )
    setData(result)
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
        const { data: listData } =
          await apiClient.get<BucketListResponse>('/bucket-list')
        if (mounted) setData(listData)
      })
      .catch((loadError: unknown) => {
        if (mounted)
          setError(
            apiErrorMessage(loadError, 'Không tải được danh sách mục tiêu.'),
          )
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const stats = data?.statistics ?? null
  const maxCategory = useMemo(
    () => Math.max(1, ...(stats?.categories.map((item) => item.count) ?? [1])),
    [stats?.categories],
  )

  async function refresh() {
    await fetchBucketList()
  }

  async function handleFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      await fetchBucketList(filters)
    } catch (loadError) {
      setError(apiErrorMessage(loadError, 'Không lọc được danh sách.'))
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreateList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusyAction('list')
    setError('')
    try {
      await apiClient.post('/bucket-list', listDraft, {
        headers: { 'Idempotency-Key': listKey },
      })
      setListKey(createRequestKey())
      await refresh()
      setNotice('Đã tạo danh sách chung cho hai bạn.')
    } catch (createError) {
      setError(apiErrorMessage(createError, 'Chưa tạo được danh sách.'))
    } finally {
      setBusyAction('')
    }
  }

  async function handleCreateItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusyAction('item')
    setError('')
    setNotice('')
    try {
      await apiClient.post('/bucket-list/items', itemDraft, {
        headers: { 'Idempotency-Key': itemKey },
      })
      setItemKey(createRequestKey())
      setItemDraft({ title: '', description: '', category: 'EXPERIENCE' })
      await refresh()
      setNotice('Đã thêm mục tiêu vào danh sách.')
    } catch (createError) {
      setError(apiErrorMessage(createError, 'Chưa thêm được mục tiêu.'))
    } finally {
      setBusyAction('')
    }
  }

  async function updateItem(item: BucketItem, body: Record<string, unknown>) {
    setBusyAction(item.id)
    setError('')
    setNotice('')
    try {
      await apiClient.patch(`/bucket-list/items/${item.id}`, body)
      setEditItemId('')
      await refresh()
      setNotice(
        body.status === 'COMPLETED'
          ? 'Đã lưu mục tiêu hoàn thành và cập nhật tiến độ.'
          : 'Đã cập nhật mục tiêu.',
      )
    } catch (updateError) {
      setError(apiErrorMessage(updateError, 'Chưa cập nhật được mục tiêu.'))
    } finally {
      setBusyAction('')
    }
  }

  async function archiveItem(item: BucketItem) {
    setBusyAction(item.id)
    setError('')
    setNotice('')
    try {
      await apiClient.delete(`/bucket-list/items/${item.id}`)
      await refresh()
      setNotice(
        'Đã lưu trữ mục tiêu. Dùng bộ lọc “Đã lưu trữ” để xem hoặc khôi phục lại.',
      )
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, 'Chưa lưu trữ được mục tiêu.'))
    } finally {
      setBusyAction('')
    }
  }

  async function addEvidence(item: BucketItem, file: File, caption: string) {
    if (file.size > 5 * 1024 * 1024) {
      setError('Ảnh cần có dung lượng tối đa 5 MB.')
      return
    }
    const key = evidenceKeys[item.id] ?? createRequestKey()
    setEvidenceKeys((current) => ({ ...current, [item.id]: key }))
    setBusyAction(item.id)
    setError('')
    try {
      const contentBase64 = await readFileAsBase64(file)
      await apiClient.post(
        `/bucket-list/items/${item.id}/evidence`,
        { filename: file.name, mimeType: file.type, contentBase64, caption },
        { headers: { 'Idempotency-Key': key } },
      )
      setEvidenceKeys((current) => ({
        ...current,
        [item.id]: createRequestKey(),
      }))
      await refresh()
      setNotice('Đã lưu ảnh minh chứng riêng tư trong không gian của hai bạn.')
    } catch (uploadError) {
      setError(
        apiErrorMessage(
          uploadError,
          uploadError instanceof Error
            ? uploadError.message
            : 'Chưa tải được ảnh.',
        ),
      )
    } finally {
      setBusyAction('')
    }
  }

  async function removeEvidence(item: BucketItem, evidenceId: string) {
    setBusyAction(item.id)
    setError('')
    try {
      await apiClient.delete(
        `/bucket-list/items/${item.id}/evidence/${evidenceId}`,
      )
      await refresh()
      setNotice('Đã xóa ảnh do tài khoản của bạn tải lên.')
    } catch (removeError) {
      setError(apiErrorMessage(removeError, 'Chưa xóa được ảnh.'))
    } finally {
      setBusyAction('')
    }
  }

  async function handleCreateChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusyAction('challenge')
    setError('')
    setNotice('')
    try {
      await apiClient.post(
        '/bucket-list/challenges',
        {
          ...challengeDraft,
          durationDays: Number(challengeDraft.durationDays),
          targetCompletions: Number(challengeDraft.targetCompletions),
        },
        { headers: { 'Idempotency-Key': challengeKey } },
      )
      setChallengeKey(createRequestKey())
      await refresh()
      setNotice(`Đã tạo thử thách ${challengeDraft.durationDays} ngày.`)
    } catch (createError) {
      setError(apiErrorMessage(createError, 'Chưa tạo được thử thách.'))
    } finally {
      setBusyAction('')
    }
  }

  async function updateChallenge(
    challenge: BucketChallenge,
    status: BucketChallengeStatus,
  ) {
    setBusyAction(challenge.id)
    setError('')
    setNotice('')
    try {
      await apiClient.patch(`/bucket-list/challenges/${challenge.id}`, {
        status,
      })
      await refresh()
      setNotice(
        status === 'COMPLETED'
          ? 'Đã ghi nhận thử thách hoàn tất.'
          : status === 'CANCELLED'
            ? 'Đã dừng thử thách.'
            : 'Đã mở lại thử thách.',
      )
    } catch (updateError) {
      setError(apiErrorMessage(updateError, 'Chưa cập nhật được thử thách.'))
    } finally {
      setBusyAction('')
    }
  }

  if (isLoading && hasCouple === null) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl animate-pulse rounded-3xl border border-[#f0e5e0] bg-white p-8 text-center text-sm text-[#806e70]">
          Đang tải danh sách của hai bạn…
        </div>
      </AppShell>
    )
  }
  if (hasCouple === false)
    return (
      <AppShell>
        <CoupleRequiredState feature="Bucket List" />
      </AppShell>
    )

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#574064] via-[#876184] to-[#d08888] px-5 py-7 text-white shadow-sm sm:px-8 sm:py-9">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
              <Compass aria-hidden="true" size={15} />
              Bucket List của hai bạn
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
              Những điều mình muốn cùng nhau làm
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/85 sm:text-base">
              Lưu ý tưởng, biến chúng thành kỷ niệm và nhìn lại hành trình đã đi
              qua.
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

        {!data?.bucketList ? (
          <section className="mx-auto max-w-2xl rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f4e9f5] text-[#805485]">
                <ListChecks aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold">Tạo danh sách chung</h2>
                <p className="text-sm text-[#806e70]">
                  Hai bạn cùng thêm và hoàn thành mục tiêu.
                </p>
              </div>
            </div>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => void handleCreateList(event)}
            >
              <label className="block text-sm font-medium">
                Tên danh sách
                <input
                  className={fieldClass}
                  maxLength={100}
                  onChange={(event) =>
                    setListDraft({ ...listDraft, name: event.target.value })
                  }
                  required
                  value={listDraft.name}
                />
              </label>
              <label className="block text-sm font-medium">
                Mô tả
                <textarea
                  className={fieldClass}
                  maxLength={500}
                  onChange={(event) =>
                    setListDraft({
                      ...listDraft,
                      description: event.target.value,
                    })
                  }
                  placeholder="Những chuyến đi, món ăn, kỹ năng và trải nghiệm muốn thử"
                  rows={3}
                  value={listDraft.description}
                />
              </label>
              <button
                className={`${buttonClass} w-full`}
                disabled={busyAction === 'list'}
                type="submit"
              >
                <Plus aria-hidden="true" size={16} />
                Tạo danh sách
              </button>
            </form>
          </section>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Tổng mục tiêu</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums">
                  {stats?.totalCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#927e80]">
                  {data.bucketList.name}
                </p>
              </div>
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Đang chờ</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[#805485]">
                  {stats?.activeCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#927e80]">
                  Những điều còn muốn thử
                </p>
              </div>
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Đã cùng hoàn thành</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-emerald-700">
                  {stats?.completedCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#927e80]">
                  {stats?.completionPercent ?? 0}% danh sách
                </p>
              </div>
              <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm">
                <p className="text-sm text-[#806e70]">Tiến độ</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums">
                  {stats?.completionPercent ?? 0}%
                </p>
                <div
                  aria-label={`Hoàn thành ${stats?.completionPercent ?? 0}%`}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3e9e5]"
                  role="img"
                >
                  <div
                    className="h-full rounded-full bg-[#9a6da1] transition-all"
                    style={{ width: `${stats?.completionPercent ?? 0}%` }}
                  />
                </div>
              </div>
            </section>

            {stats && (
              <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,.7fr)]">
                <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      aria-hidden="true"
                      className="text-[#97649f]"
                      size={18}
                    />
                    <h2 className="text-lg font-semibold">
                      Huy hiệu và cột mốc
                    </h2>
                  </div>
                  {stats.badges.length === 0 ? (
                    <p className="mt-3 text-sm text-[#806e70]">
                      Hoàn thành thêm mục tiêu để mở huy hiệu đầu tiên.
                    </p>
                  ) : (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {stats.badges.map((badge) => (
                        <article
                          className="rounded-2xl border border-[#eee2ef] bg-[#fffaff] p-4"
                          key={badge.code}
                        >
                          <div className="flex items-center gap-2 text-[#805485]">
                            <Award aria-hidden="true" size={18} />
                            <h3 className="font-semibold">{badge.title}</h3>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-[#806e70]">
                            {badge.description}
                          </p>
                          <p className="mt-2 text-[11px] text-[#927e80]">
                            Mở khóa {formatDate(badge.awardedAt)}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                  {stats.nextBadge && (
                    <p className="mt-4 rounded-2xl bg-[#f8eff9] px-4 py-3 text-sm text-[#704c76]">
                      Bước tiếp theo: <strong>{stats.nextBadge.title}</strong> —
                      còn{' '}
                      {Math.max(
                        0,
                        stats.nextBadge.milestone - stats.completedCount,
                      )}{' '}
                      mục tiêu.
                    </p>
                  )}
                </div>
                <div className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="text-lg font-semibold">Theo danh mục</h2>
                  {stats.categories.length === 0 ? (
                    <p className="mt-3 text-sm text-[#806e70]">
                      Chưa có mục tiêu để thống kê.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {stats.categories.map((entry) => (
                        <div key={entry.category}>
                          <div className="flex justify-between text-sm">
                            <span>
                              {categories.find(
                                (category) => category.value === entry.category,
                              )?.label ?? entry.category}
                            </span>
                            <strong>{entry.count}</strong>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#f3e9e5]">
                            <div
                              className="h-full rounded-full bg-[#9a6da1]"
                              style={{
                                width: `${(entry.count / maxCategory) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
              <div className="space-y-6">
                <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">Mục tiêu chung</h2>
                      <p className="mt-1 text-sm text-[#806e70]">
                        Tìm, phân loại và đánh dấu từng trải nghiệm.
                      </p>
                    </div>
                    <span className="w-fit rounded-full bg-[#f8eff9] px-3 py-1 text-xs font-semibold text-[#805485]">
                      {data.items.length} mục đang xem
                    </span>
                  </div>
                  <form
                    className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                    onSubmit={(event) => void handleFilter(event)}
                  >
                    <label className="relative">
                      <span className="sr-only">Tìm mục tiêu</span>
                      <Search
                        aria-hidden="true"
                        className="absolute left-3 top-4 text-[#9b888b]"
                        size={16}
                      />
                      <input
                        className={`${fieldClass} pl-9`}
                        onChange={(event) =>
                          setFilters({ ...filters, search: event.target.value })
                        }
                        placeholder="Tìm theo tên hoặc mô tả"
                        value={filters.search}
                      />
                    </label>
                    <label>
                      <span className="sr-only">Lọc danh mục</span>
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setFilters({
                            ...filters,
                            category: event.target.value as BucketCategory | '',
                          })
                        }
                        value={filters.category}
                      >
                        <option value="">Mọi danh mục</option>
                        {categories.map((category) => (
                          <option key={category.value} value={category.value}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="sr-only">Lọc trạng thái</span>
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setFilters({
                            ...filters,
                            status: event.target.value as
                              'ACTIVE' | 'COMPLETED' | 'ARCHIVED' | '',
                          })
                        }
                        value={filters.status}
                      >
                        <option value="">Mọi trạng thái</option>
                        <option value="ACTIVE">Chưa xong</option>
                        <option value="COMPLETED">Đã xong</option>
                        <option value="ARCHIVED">Đã lưu trữ</option>
                      </select>
                    </label>
                    <button
                      className={`${buttonClass} sm:col-span-3`}
                      disabled={isLoading}
                      type="submit"
                    >
                      Lọc danh sách
                    </button>
                  </form>
                  <div className="mt-4 space-y-3">
                    {data.items.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#dec9c8] px-4 py-9 text-center">
                        <ListChecks
                          aria-hidden="true"
                          className="mx-auto text-[#9a6da1]"
                          size={27}
                        />
                        <h3 className="mt-3 font-semibold">
                          Chưa có mục tiêu ở đây
                        </h3>
                        <p className="mt-1 text-sm text-[#806e70]">
                          Thêm ý tưởng mới hoặc đổi bộ lọc.
                        </p>
                      </div>
                    ) : (
                      data.items.map((item) => (
                        <article
                          className={`rounded-2xl border p-4 sm:p-5 ${item.status === 'COMPLETED' ? 'border-emerald-100 bg-emerald-50/40' : 'border-[#f1e8e4] bg-white'}`}
                          key={item.id}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl ${item.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-[#f4e9f5] text-[#805485]'}`}
                            >
                              {item.status === 'COMPLETED' ? (
                                <CheckCircle2 aria-hidden="true" size={19} />
                              ) : (
                                <Compass aria-hidden="true" size={19} />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="break-words font-semibold">
                                      {item.title}
                                    </h3>
                                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#805485]">
                                      {
                                        categories.find(
                                          (category) =>
                                            category.value === item.category,
                                        )?.label
                                      }
                                    </span>
                                  </div>
                                  {item.description && (
                                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#806e70]">
                                      {item.description}
                                    </p>
                                  )}
                                  <p className="mt-2 text-xs text-[#927e80]">
                                    Thêm bởi {item.createdBy.displayName}
                                    {item.completedAt
                                      ? ` · Hoàn thành ${formatDate(item.completedAt)}${item.completedBy ? ` bởi ${item.completedBy.displayName}` : ''}`
                                      : ''}
                                  </p>
                                </div>
                                <div className="flex shrink-0 flex-wrap gap-2">
                                  {item.status === 'ARCHIVED' ? (
                                    <button
                                      className={secondaryButtonClass}
                                      disabled={busyAction === item.id}
                                      onClick={() =>
                                        void updateItem(item, {
                                          status: 'ACTIVE',
                                        })
                                      }
                                      type="button"
                                    >
                                      Khôi phục
                                    </button>
                                  ) : item.status === 'ACTIVE' ? (
                                    <button
                                      className={buttonClass}
                                      disabled={busyAction === item.id}
                                      onClick={() =>
                                        void updateItem(item, {
                                          status: 'COMPLETED',
                                        })
                                      }
                                      type="button"
                                    >
                                      <Check aria-hidden="true" size={15} />
                                      Hoàn thành
                                    </button>
                                  ) : (
                                    <button
                                      className={secondaryButtonClass}
                                      disabled={busyAction === item.id}
                                      onClick={() =>
                                        void updateItem(item, {
                                          status: 'ACTIVE',
                                        })
                                      }
                                      type="button"
                                    >
                                      Mở lại
                                    </button>
                                  )}
                                  {item.status !== 'ARCHIVED' && (
                                    <button
                                      aria-label={`Sửa ${item.title}`}
                                      className={secondaryButtonClass}
                                      disabled={busyAction === item.id}
                                      onClick={() => {
                                        setEditItemId(
                                          editItemId === item.id ? '' : item.id,
                                        )
                                        setEditDraft({
                                          title: item.title,
                                          description: item.description ?? '',
                                          category: item.category,
                                        })
                                      }}
                                      type="button"
                                    >
                                      Sửa
                                    </button>
                                  )}
                                  {item.status === 'ACTIVE' && (
                                    <button
                                      aria-label={`Lưu trữ ${item.title}`}
                                      className={secondaryButtonClass}
                                      disabled={busyAction === item.id}
                                      onClick={() => void archiveItem(item)}
                                      type="button"
                                    >
                                      <Archive aria-hidden="true" size={15} />
                                      Lưu trữ
                                    </button>
                                  )}
                                </div>
                              </div>
                              {editItemId === item.id && (
                                <form
                                  className="mt-4 grid gap-3 rounded-2xl bg-[#fff8f5] p-3 sm:grid-cols-2"
                                  onSubmit={(event) => {
                                    event.preventDefault()
                                    void updateItem(item, editDraft)
                                  }}
                                >
                                  <label className="text-xs font-semibold">
                                    Tên
                                    <input
                                      className={fieldClass}
                                      maxLength={120}
                                      onChange={(event) =>
                                        setEditDraft({
                                          ...editDraft,
                                          title: event.target.value,
                                        })
                                      }
                                      required
                                      value={editDraft.title}
                                    />
                                  </label>
                                  <label className="text-xs font-semibold">
                                    Danh mục
                                    <select
                                      className={fieldClass}
                                      onChange={(event) =>
                                        setEditDraft({
                                          ...editDraft,
                                          category: event.target
                                            .value as BucketCategory,
                                        })
                                      }
                                      value={editDraft.category}
                                    >
                                      {categories.map((category) => (
                                        <option
                                          key={category.value}
                                          value={category.value}
                                        >
                                          {category.label}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <label className="text-xs font-semibold sm:col-span-2">
                                    Mô tả
                                    <textarea
                                      className={fieldClass}
                                      maxLength={1000}
                                      onChange={(event) =>
                                        setEditDraft({
                                          ...editDraft,
                                          description: event.target.value,
                                        })
                                      }
                                      rows={2}
                                      value={editDraft.description}
                                    />
                                  </label>
                                  <button
                                    className={`${buttonClass} sm:col-span-2`}
                                    disabled={busyAction === item.id}
                                    type="submit"
                                  >
                                    Lưu thay đổi
                                  </button>
                                </form>
                              )}
                              {item.status === 'COMPLETED' && (
                                <div className="mt-4 border-t border-[#e6f1e8] pt-4">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h4 className="text-sm font-semibold">
                                      Ảnh kỷ niệm
                                    </h4>
                                    <span className="text-xs text-[#806e70]">
                                      JPEG, PNG hoặc WebP · tối đa 5 MB/ảnh
                                    </span>
                                  </div>
                                  {item.evidence.length > 0 && (
                                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                                      {item.evidence.map((evidence) => (
                                        <figure
                                          className="group relative overflow-hidden rounded-2xl bg-[#f6eeea]"
                                          key={evidence.id}
                                        >
                                          <img
                                            alt={
                                              evidence.caption ||
                                              `Ảnh minh chứng: ${item.title}`
                                            }
                                            className="aspect-square w-full object-cover"
                                            loading="lazy"
                                            src={evidence.imageUrl}
                                          />
                                          <figcaption className="p-2 text-xs text-[#806e70]">
                                            {evidence.caption ||
                                              `Thêm bởi ${evidence.uploadedBy.displayName}`}{' '}
                                            {evidence.uploadedBy.id ===
                                              data.currentUserId && (
                                              <button
                                                aria-label="Xóa ảnh của tôi"
                                                className="ml-2 inline-flex items-center text-[#a54763]"
                                                disabled={
                                                  busyAction === item.id
                                                }
                                                onClick={() =>
                                                  void removeEvidence(
                                                    item,
                                                    evidence.id,
                                                  )
                                                }
                                                type="button"
                                              >
                                                <Trash2
                                                  aria-hidden="true"
                                                  size={13}
                                                />
                                              </button>
                                            )}
                                          </figcaption>
                                        </figure>
                                      ))}
                                    </div>
                                  )}
                                  <EvidenceForm
                                    disabled={busyAction === item.id}
                                    onSubmit={(file, caption) =>
                                      void addEvidence(item, file, caption)
                                    }
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              </div>

              <aside className="space-y-6">
                <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-2xl bg-[#f4e9f5] text-[#805485]">
                      <Plus aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <h2 className="font-semibold">Thêm mục tiêu</h2>
                      <p className="text-xs text-[#806e70]">
                        Một trải nghiệm nhỏ cũng đáng ghi lại.
                      </p>
                    </div>
                  </div>
                  <form
                    className="mt-4 space-y-3"
                    onSubmit={(event) => void handleCreateItem(event)}
                  >
                    <label className="block text-sm font-medium">
                      Tên mục tiêu
                      <input
                        className={fieldClass}
                        maxLength={120}
                        onChange={(event) =>
                          setItemDraft({
                            ...itemDraft,
                            title: event.target.value,
                          })
                        }
                        placeholder="Ví dụ: Cùng ngắm bình minh"
                        required
                        value={itemDraft.title}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      Danh mục
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setItemDraft({
                            ...itemDraft,
                            category: event.target.value as BucketCategory,
                          })
                        }
                        value={itemDraft.category}
                      >
                        {categories.map((category) => (
                          <option key={category.value} value={category.value}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm font-medium">
                      Mô tả
                      <textarea
                        className={fieldClass}
                        maxLength={1000}
                        onChange={(event) =>
                          setItemDraft({
                            ...itemDraft,
                            description: event.target.value,
                          })
                        }
                        placeholder="Ghi chú ý tưởng hoặc kế hoạch"
                        rows={2}
                        value={itemDraft.description}
                      />
                    </label>
                    <button
                      className={`${buttonClass} w-full`}
                      disabled={busyAction === 'item'}
                      type="submit"
                    >
                      <Plus aria-hidden="true" size={16} />
                      Thêm vào danh sách
                    </button>
                  </form>
                </section>

                <section className="rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                      <Flame aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <h2 className="font-semibold">Thử thách cùng nhau</h2>
                      <p className="text-xs text-[#806e70]">
                        Theo dõi mục tiêu hoàn thành trong 7 hoặc 30 ngày.
                      </p>
                    </div>
                  </div>
                  <form
                    className="mt-4 space-y-3"
                    onSubmit={(event) => void handleCreateChallenge(event)}
                  >
                    <label className="block text-sm font-medium">
                      Tên thử thách
                      <input
                        className={fieldClass}
                        maxLength={120}
                        onChange={(event) =>
                          setChallengeDraft({
                            ...challengeDraft,
                            title: event.target.value,
                          })
                        }
                        placeholder={`Thử thách ${challengeDraft.durationDays} ngày`}
                        required
                        value={challengeDraft.title}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-sm font-medium">
                        Thời lượng
                        <select
                          className={fieldClass}
                          onChange={(event) =>
                            setChallengeDraft({
                              ...challengeDraft,
                              durationDays: event.target.value as '7' | '30',
                            })
                          }
                          value={challengeDraft.durationDays}
                        >
                          <option value="7">7 ngày</option>
                          <option value="30">30 ngày</option>
                        </select>
                      </label>
                      <label className="block text-sm font-medium">
                        Số mục tiêu
                        <input
                          className={fieldClass}
                          min="1"
                          max="30"
                          onChange={(event) =>
                            setChallengeDraft({
                              ...challengeDraft,
                              targetCompletions: event.target.value,
                            })
                          }
                          required
                          type="number"
                          value={challengeDraft.targetCompletions}
                        />
                      </label>
                    </div>
                    <label className="block text-sm font-medium">
                      Bắt đầu
                      <input
                        className={fieldClass}
                        onChange={(event) =>
                          setChallengeDraft({
                            ...challengeDraft,
                            startsOn: event.target.value,
                          })
                        }
                        required
                        type="date"
                        value={challengeDraft.startsOn}
                      />
                    </label>
                    <button
                      className={`${secondaryButtonClass} w-full`}
                      disabled={busyAction === 'challenge'}
                      type="submit"
                    >
                      <Flame aria-hidden="true" size={16} />
                      Tạo thử thách
                    </button>
                  </form>
                  <div className="mt-5 space-y-3 border-t border-[#f1e8e4] pt-4">
                    {data.challenges.length === 0 ? (
                      <p className="text-sm text-[#806e70]">
                        Chưa có thử thách nào. Hai bạn có thể bắt đầu từ 7 ngày.
                      </p>
                    ) : (
                      data.challenges.map((challenge) => (
                        <ChallengeCard
                          challenge={challenge}
                          isBusy={busyAction === challenge.id}
                          key={challenge.id}
                          onStatus={(current, status) =>
                            void updateChallenge(current, status)
                          }
                        />
                      ))
                    )}
                  </div>
                </section>
                <p className="rounded-3xl border border-[#f0e5e0] bg-[#fff8f5] p-4 text-xs leading-5 text-[#806e70]">
                  Huy hiệu được trao tự động ở các mốc 5, 10, 25 và 50 mục tiêu
                  hoàn thành. Ảnh minh chứng chỉ mở qua phiên đăng nhập của
                  thành viên cặp đôi.
                </p>
              </aside>
            </div>
          </>
        )}
      </div>
    </AppShell>
  )
}

function EvidenceForm({
  disabled,
  onSubmit,
}: {
  disabled: boolean
  onSubmit: (file: File, caption: string) => void
}) {
  const [caption, setCaption] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [localError, setLocalError] = useState('')
  return (
    <form
      className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
      onSubmit={(event) => {
        event.preventDefault()
        if (!selectedFile) {
          setLocalError('Chọn ảnh trước khi tải lên.')
          return
        }
        if (
          !['image/jpeg', 'image/png', 'image/webp'].includes(selectedFile.type)
        ) {
          setLocalError('Chỉ hỗ trợ JPEG, PNG hoặc WebP.')
          return
        }
        setLocalError('')
        onSubmit(selectedFile, caption)
        setSelectedFile(null)
        setCaption('')
      }}
    >
      <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#d7c2d9] bg-[#fffaff] px-3 text-xs font-medium text-[#805485]">
        <ImagePlus aria-hidden="true" size={16} />
        <span className="truncate">
          {selectedFile?.name ?? 'Chọn ảnh kỷ niệm'}
        </span>
        <input
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
          type="file"
        />
      </label>
      <input
        aria-label="Chú thích ảnh"
        className={`${fieldClass} mt-0`}
        maxLength={300}
        onChange={(event) => setCaption(event.target.value)}
        placeholder="Chú thích (tùy chọn)"
        value={caption}
      />
      <button
        className={secondaryButtonClass}
        disabled={disabled || !selectedFile}
        type="submit"
      >
        <ImagePlus aria-hidden="true" size={15} />
        Lưu ảnh
      </button>
      {localError && (
        <p className="text-xs text-rose-700 sm:col-span-3" role="alert">
          {localError}
        </p>
      )}
    </form>
  )
}
