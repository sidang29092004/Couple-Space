import {
  BookHeart,
  Check,
  LockKeyhole,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { CoupleRequiredState } from '../../components/common/CoupleRequiredState'
import { AppShell } from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import type {
  ContentVisibility,
  MemoryEntry,
  MemoryKind,
} from '../../types/shared-space'
import { createRequestKey } from '../../utils/request-key'

const kindLabels: Record<MemoryKind, string> = {
  PREFERENCE: 'Sở thích',
  NOTE: 'Ghi chú',
  JOURNAL: 'Nhật ký',
  WISHLIST: 'Wishlist',
}

const fieldClass =
  'mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'

export function MemoriesPage() {
  const { user } = useAuth()
  const [memories, setMemories] = useState<MemoryEntry[]>([])
  const [kindFilter, setKindFilter] = useState<MemoryKind | 'ALL'>('ALL')
  const [searchTerm, setSearchTerm] = useState('')
  const [authorFilter, setAuthorFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [kind, setKind] = useState<MemoryKind>('NOTE')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [content, setContent] = useState('')
  const [visibility, setVisibility] = useState<ContentVisibility>('PRIVATE')
  const [editing, setEditing] = useState<MemoryEntry | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState(createRequestKey)
  const [isLoading, setIsLoading] = useState(true)
  const [hasCouple, setHasCouple] = useState<boolean | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadMemories() {
    setError('')
    setIsLoading(true)
    try {
      const { data: coupleData } = await apiClient.get<{
        couple: { id: string } | null
      }>('/couples/me')
      if (!coupleData.couple) {
        setHasCouple(false)
        setMemories([])
        return
      }
      setHasCouple(true)
      const { data } = await apiClient.get<{ memories: MemoryEntry[] }>(
        '/memories',
      )
      setMemories(data.memories)
    } catch (loadError) {
      setError(
        apiErrorMessage(loadError, 'Không tải được ghi nhớ. Vui lòng thử lại.'),
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ couple: { id: string } | null }>('/couples/me')
      .then(async ({ data: coupleData }) => {
        if (!mounted) return
        if (!coupleData.couple) {
          setHasCouple(false)
          setMemories([])
          return
        }
        setHasCouple(true)
        const { data } = await apiClient.get<{ memories: MemoryEntry[] }>(
          '/memories',
        )
        if (mounted) setMemories(data.memories)
      })
      .catch((loadError: unknown) => {
        if (mounted)
          setError(
            apiErrorMessage(
              loadError,
              'Không tải được ghi nhớ. Vui lòng thử lại.',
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
    setKind('NOTE')
    setTitle('')
    setCategory('')
    setContent('')
    setVisibility('PRIVATE')
  }

  function startEditing(entry: MemoryEntry) {
    setEditing(entry)
    setKind(entry.kind)
    setTitle(entry.title)
    setCategory(entry.category ?? '')
    setContent(entry.content)
    setVisibility(entry.visibility)
    setNotice('')
    setError('')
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
      category: category || null,
      content,
      visibility,
    }
    try {
      if (editing) {
        await apiClient.patch(`/memories/${editing.id}`, body)
        setNotice('Ghi nhớ đã được cập nhật.')
      } else {
        await apiClient.post('/memories', body, {
          headers: { 'Idempotency-Key': idempotencyKey },
        })
        setIdempotencyKey(createRequestKey())
        setNotice('Đã lưu ghi nhớ mới.')
      }
      resetForm()
      await loadMemories()
    } catch (saveError) {
      setError(
        apiErrorMessage(saveError, 'Chưa lưu được ghi nhớ. Vui lòng thử lại.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(entry: MemoryEntry) {
    if (
      !window.confirm(`Xóa “${entry.title}”? Thao tác này không thể hoàn tác.`)
    )
      return
    setError('')
    setNotice('')
    try {
      await apiClient.delete(`/memories/${entry.id}`)
      setMemories((items) => items.filter((item) => item.id !== entry.id))
      if (editing?.id === entry.id) resetForm()
      setNotice('Đã xóa ghi nhớ.')
    } catch (deleteError) {
      setError(
        apiErrorMessage(
          deleteError,
          'Chưa xóa được ghi nhớ. Vui lòng thử lại.',
        ),
      )
    }
  }

  const visibleMemories = memories.filter((item) => {
    const matchesKind = kindFilter === 'ALL' || item.kind === kindFilter
    const query = searchTerm.trim().toLocaleLowerCase()
    const matchesSearch =
      !query ||
      item.title.toLocaleLowerCase().includes(query) ||
      item.content.toLocaleLowerCase().includes(query)
    const matchesAuthor = !authorFilter || item.createdBy.id === authorFilter
    const matchesCategory = !categoryFilter || item.category === categoryFilter
    return matchesKind && matchesSearch && matchesAuthor && matchesCategory
  })
  const availableAuthors = [...new Map(memories.map((item) => [item.createdBy.id, item.createdBy])).values()]
  const availableCategories = [...new Set(memories.flatMap((item) => item.category ? [item.category] : []))].sort((a, b) => a.localeCompare(b, 'vi'))

  return (
    <AppShell>
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-medium text-[#a54763]">Điều mình muốn nhớ</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
          Ghi nhớ, wishlist & nhật ký
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#806e70] sm:text-base">
          Lưu sở thích, những điều quan trọng và câu chuyện của riêng bạn. Mỗi
          mục bắt đầu ở chế độ riêng tư; bạn có thể chủ động chia sẻ với người
          ấy.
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

      {hasCouple === false ? (
        <CoupleRequiredState feature="Ghi nhớ và nhật ký" />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-white p-5 shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)] sm:p-7">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                <BookHeart aria-hidden="true" size={20} />
              </span>
              <div>
                <h2 className="font-semibold">
                  {editing ? 'Chỉnh sửa ghi nhớ' : 'Lưu điều mới'}
                </h2>
                <p className="mt-1 text-xs text-[#907c80]">
                  Bạn có thể đổi quyền chia sẻ bất cứ lúc nào.
                </p>
              </div>
            </div>
            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => void handleSubmit(event)}
            >
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="memory-kind"
              >
                Loại ghi nhớ
                <select
                  className={fieldClass}
                  id="memory-kind"
                  onChange={(event) =>
                    setKind(event.target.value as MemoryKind)
                  }
                  value={kind}
                >
                  {Object.entries(kindLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="memory-title"
              >
                Tiêu đề
                <input
                  className={fieldClass}
                  id="memory-title"
                  maxLength={120}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  value={title}
                />
              </label>
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="memory-category"
              >
                Danh mục{' '}
                <span className="font-normal text-[#9d898d]">
                  (không bắt buộc)
                </span>
                <input
                  className={fieldClass}
                  id="memory-category"
                  maxLength={40}
                  onChange={(event) => setCategory(event.target.value)}
                  placeholder="Ví dụ: món ăn, âm nhạc, dị ứng"
                  value={category}
                />
              </label>
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="memory-content"
              >
                Nội dung
                <textarea
                  className="mt-2 min-h-32 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 py-3 text-base leading-6 outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                  id="memory-content"
                  maxLength={5000}
                  onChange={(event) => setContent(event.target.value)}
                  required
                  value={content}
                />
              </label>
              {!editing || editing.createdBy.id === user?.id ? (
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="memory-visibility"
                >
                  Quyền xem
                  <select
                    className={fieldClass}
                    id="memory-visibility"
                    onChange={(event) =>
                      setVisibility(event.target.value as ContentVisibility)
                    }
                    value={visibility}
                  >
                    <option value="PRIVATE">Riêng tư — chỉ mình tôi</option>
                    <option value="SHARED">Chia sẻ với người ấy</option>
                  </select>
                </label>
              ) : (
                <p className="rounded-xl bg-[#f8f5f2] px-4 py-3 text-sm text-[#806e70]">
                  Mục này đang được chia sẻ. Chỉ người tạo có thể đổi quyền
                  riêng tư.
                </p>
              )}
              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <button
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#a54763] px-5 py-3 font-semibold text-white transition hover:bg-[#8e3d56] disabled:cursor-wait disabled:opacity-60"
                  disabled={isSaving}
                  type="submit"
                >
                  {isSaving ? (
                    <RefreshCw
                      aria-hidden="true"
                      className="animate-spin"
                      size={17}
                    />
                  ) : (
                    <Plus aria-hidden="true" size={17} />
                  )}
                  {isSaving
                    ? 'Đang lưu…'
                    : editing
                      ? 'Lưu thay đổi'
                      : 'Lưu ghi nhớ'}
                </button>
                {editing && (
                  <button
                    className="min-h-12 rounded-xl border border-[#eadbd8] px-5 py-3 text-sm font-medium text-[#806e70] hover:bg-[#fffaf7]"
                    onClick={resetForm}
                    type="button"
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="min-w-0">
            <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-xs font-semibold text-[#806e70]" htmlFor="memory-search">
                Từ khóa
                <input className={`${fieldClass} text-sm`} id="memory-search" onChange={(event) => setSearchTerm(event.target.value)} placeholder="Tìm trong tiêu đề, nội dung" type="search" value={searchTerm} />
              </label>
              <label className="block text-xs font-semibold text-[#806e70]" htmlFor="memory-author-filter">
                Người tạo
                <select className={`${fieldClass} text-sm`} id="memory-author-filter" onChange={(event) => setAuthorFilter(event.target.value)} value={authorFilter}>
                  <option value="">Tất cả người tạo</option>
                  {availableAuthors.map((author) => <option key={author.id} value={author.id}>{author.id === user?.id ? 'Tôi' : author.displayName}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-[#806e70] sm:col-span-2 lg:col-span-1" htmlFor="memory-category-filter">
                Danh mục
                <select className={`${fieldClass} text-sm`} id="memory-category-filter" onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}>
                  <option value="">Tất cả danh mục</option>
                  {availableCategories.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
            </div>
            <div
              className="mb-4 flex gap-2 overflow-x-auto pb-1"
              aria-label="Lọc ghi nhớ"
            >
              {(['ALL', 'PREFERENCE', 'NOTE', 'JOURNAL', 'WISHLIST'] as const).map(
                (value) => {
                  const label = value === 'ALL' ? 'Tất cả' : kindLabels[value]
                  return (
                    <button
                      aria-pressed={kindFilter === value}
                      className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-medium transition ${kindFilter === value ? 'bg-[#a54763] text-white' : 'border border-[#ecdeda] bg-white text-[#806e70] hover:bg-[#fff4f1]'}`}
                      key={value}
                      onClick={() => setKindFilter(value)}
                      type="button"
                    >
                      {label}
                    </button>
                  )
                },
              )}
            </div>
            {isLoading ? (
              <div className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-8 text-sm text-[#806e70]">
                <span className="inline-flex items-center gap-3">
                  <RefreshCw
                    aria-hidden="true"
                    className="animate-spin"
                    size={16}
                  />
                  Đang tải ghi nhớ…
                </span>
              </div>
            ) : error && memories.length === 0 ? (
              <div className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-6">
                <p className="text-sm text-[#806e70]">{error}</p>
                <button
                  className="mt-4 rounded-full bg-[#a54763] px-4 py-2 text-sm font-semibold text-white"
                  onClick={() => void loadMemories()}
                  type="button"
                >
                  Thử lại
                </button>
              </div>
            ) : visibleMemories.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-[#e7d6d3] bg-white/70 px-6 py-12 text-center">
                <BookHeart
                  aria-hidden="true"
                  className="mx-auto text-[#c58a99]"
                  size={26}
                />
                <h2 className="mt-4 font-semibold">Chưa có ghi nhớ nào</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#806e70]">
                  Những mục được chia sẻ sẽ hiện ở đây với nhãn rõ ràng. Mục
                  riêng tư chỉ bạn nhìn thấy.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleMemories.map((entry) => (
                  <article
                    className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 sm:p-6"
                    key={entry.id}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#a54763]">
                          <span className="rounded-full bg-[#f8e8e7] px-3 py-1">
                            {kindLabels[entry.kind]}
                          </span>
                          {entry.category && (
                            <span className="rounded-full bg-[#f6f3ee] px-3 py-1 text-[#806e70]">
                              {entry.category}
                            </span>
                          )}
                          {entry.visibility === 'SHARED' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#eef6ee] px-3 py-1 text-[#4f7a57]">
                              <Share2 aria-hidden="true" size={12} />
                              Đã chia sẻ
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f2f1] px-3 py-1 text-[#806e70]">
                              <LockKeyhole aria-hidden="true" size={12} />
                              Riêng tư
                            </span>
                          )}
                        </div>
                        <h2 className="mt-3 break-words text-lg font-semibold">
                          {entry.title}
                        </h2>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          aria-label={`Sửa ${entry.title}`}
                          className="flex size-10 items-center justify-center rounded-full text-[#8e3d56] hover:bg-[#fff0ed]"
                          onClick={() => startEditing(entry)}
                          type="button"
                        >
                          <Pencil aria-hidden="true" size={16} />
                        </button>
                        {entry.createdBy.id === user?.id && (
                          <button
                            aria-label={`Xóa ${entry.title}`}
                            className="flex size-10 items-center justify-center rounded-full text-[#9c6267] hover:bg-[#fff2f0]"
                            onClick={() => void handleDelete(entry)}
                            type="button"
                          >
                            <Trash2 aria-hidden="true" size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[#725f63]">
                      {entry.content}
                    </p>
                    <p className="mt-4 text-xs text-[#9d898d]">
                      {entry.visibility === 'SHARED'
                        ? `Tạo bởi ${entry.createdBy.displayName}`
                        : 'Chỉ bạn nhìn thấy'}{' '}
                      · {new Date(entry.updatedAt).toLocaleDateString('vi-VN')}
                    </p>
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
