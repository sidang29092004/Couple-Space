import {
  ArrowRight,
  Check,
  Clipboard,
  Heart,
  Link2,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  UsersRound,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AppShell } from '../../components/layout/AppShell'
import { DashboardOverview } from './DashboardOverview'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import type { CoupleOverview } from '../../types/auth'

function readInviteToken(input: string): string | null {
  const value = input.trim()
  if (!value) return null

  try {
    const url = new URL(value)
    const match = /^\/invite\/([A-Za-z0-9_-]+)\/?$/.exec(url.pathname)
    return match?.[1] ?? null
  } catch {
    return /^[A-Za-z0-9_-]{32,100}$/.test(value) ? value : null
  }
}

function initials(name: string): string {
  return name.trim().slice(0, 1).toLocaleUpperCase()
}

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [couple, setCouple] = useState<CoupleOverview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadFailed, setIsLoadFailed] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [isInviting, setIsInviting] = useState(false)
  const [isUnlinking, setIsUnlinking] = useState(false)
  const [coupleName, setCoupleName] = useState('')
  const [inviteInput, setInviteInput] = useState('')
  const [inviteUrl, setInviteUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [showUnlinkDialog, setShowUnlinkDialog] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadCouple() {
    setError('')
    setIsLoadFailed(false)
    setIsLoading(true)
    try {
      const { data } = await apiClient.get<{ couple: CoupleOverview | null }>(
        '/couples/me',
      )
      setCouple(data.couple)
    } catch (loadError) {
      setError(
        apiErrorMessage(
          loadError,
          'Không tải được không gian. Vui lòng thử lại.',
        ),
      )
      setIsLoadFailed(true)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ couple: CoupleOverview | null }>('/couples/me')
      .then(({ data }) => {
        if (mounted) {
          setCouple(data.couple)
          setIsLoadFailed(false)
        }
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setError(
            apiErrorMessage(
              loadError,
              'Không tải được không gian. Vui lòng thử lại.',
            ),
          )
          setIsLoadFailed(true)
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  async function handleCreateCouple(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsCreating(true)
    try {
      const { data } = await apiClient.post<{ couple: CoupleOverview }>(
        '/couples',
        {
          name: coupleName.trim() || undefined,
        },
      )
      setCouple(data.couple)
      setCoupleName('')
      setNotice('Không gian của hai bạn đã được tạo.')
    } catch (createError) {
      setError(
        apiErrorMessage(
          createError,
          'Chưa thể tạo không gian. Vui lòng thử lại.',
        ),
      )
    } finally {
      setIsCreating(false)
    }
  }

  async function handleCreateInvitation() {
    setError('')
    setNotice('')
    setIsInviting(true)
    setInviteUrl('')
    setCopied(false)
    try {
      const { data } = await apiClient.post<{
        invitation: {
          id: string
          token: string
          createdAt: string
          expiresAt: string
        }
      }>('/couples/invitations')
      const url = new URL(
        `/invite/${data.invitation.token}`,
        window.location.origin,
      ).toString()
      setInviteUrl(url)
      if (couple) {
        setCouple({
          ...couple,
          pendingInvitation: {
            id: data.invitation.id,
            createdAt: data.invitation.createdAt,
            expiresAt: data.invitation.expiresAt,
          },
        })
      }
      setNotice(
        'Liên kết mời chỉ hiển thị lần này. Hãy sao chép và gửi cho người ấy.',
      )
    } catch (inviteError) {
      setError(
        apiErrorMessage(
          inviteError,
          'Chưa thể tạo liên kết mời. Vui lòng thử lại.',
        ),
      )
    } finally {
      setIsInviting(false)
    }
  }

  async function handleCopyInvite() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setNotice('Đã sao chép liên kết mời.')
    } catch {
      setError(
        'Trình duyệt chưa cho phép sao chép. Hãy chọn và sao chép liên kết bên dưới.',
      )
    }
  }

  async function handleRevokeInvitation() {
    if (!couple?.pendingInvitation) return
    setError('')
    try {
      await apiClient.post(
        `/couples/invitations/${couple.pendingInvitation.id}/revoke`,
      )
      setInviteUrl('')
      await loadCouple()
      setNotice('Liên kết cũ đã bị thu hồi. Bạn có thể tạo liên kết mới.')
    } catch (revokeError) {
      setError(apiErrorMessage(revokeError, 'Chưa thể thu hồi liên kết mời.'))
    }
  }

  async function handleUnlink() {
    setIsUnlinking(true)
    setError('')
    try {
      await apiClient.post('/couples/me/unlink')
      setCouple(null)
      setInviteUrl('')
      setShowUnlinkDialog(false)
      setNotice(
        'Không gian cũ đã kết thúc. Dữ liệu cũ được giữ lại nhưng không còn chia sẻ.',
      )
    } catch (unlinkError) {
      setError(
        apiErrorMessage(
          unlinkError,
          'Chưa thể hủy liên kết. Vui lòng thử lại.',
        ),
      )
    } finally {
      setIsUnlinking(false)
    }
  }

  function handleJoinByLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = readInviteToken(inviteInput)
    if (!token) {
      setError('Dán liên kết mời hợp lệ hoặc nhập mã mời.')
      return
    }
    navigate(`/invite/${token}`)
  }

  const firstName = user?.displayName.trim().split(/\s+/).at(-1) ?? 'bạn'

  return (
    <AppShell>
      <div className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#a54763]">
            Không gian của bạn
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            Chào {firstName} <span aria-hidden="true">♡</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#806e70] sm:text-base">
            Tạo một góc riêng cho hai bạn, hoặc tham gia bằng lời mời đã nhận.
          </p>
        </div>
        <Link
          className="inline-flex min-h-10 items-center gap-2 self-start rounded-full px-3 text-sm font-medium text-[#8e3d56] hover:bg-[#fff0ed] sm:self-auto"
          to="/profile"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-white text-[#a54763]">
            {initials(user?.displayName ?? '')}
          </span>
          {user?.displayName}
        </Link>
      </div>

      {!isLoadFailed && (error || notice) && (
        <div
          aria-live="polite"
          className={`mb-6 flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm leading-6 ${error ? 'border-[#f0cccc] bg-[#fff2f0] text-[#943f44]' : 'border-[#d9e9da] bg-[#f2faf2] text-[#3e704b]'}`}
          role={error ? 'alert' : 'status'}
        >
          {error ? (
            <X aria-hidden="true" className="mt-1 shrink-0" size={16} />
          ) : (
            <Check aria-hidden="true" className="mt-1 shrink-0" size={16} />
          )}
          <span>{error || notice}</span>
        </div>
      )}

      {couple && !isLoading && !isLoadFailed && <DashboardOverview />}

      {isLoading ? (
        <div className="rounded-[1.75rem] border border-[#f0e5e0] bg-white p-8 text-sm text-[#806e70]">
          <span className="inline-flex items-center gap-3">
            <RefreshCw aria-hidden="true" className="animate-spin" size={16} />
            Đang tải trạng thái không gian…
          </span>
        </div>
      ) : isLoadFailed ? (
        <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-white p-6 sm:p-8">
          <p className="text-sm leading-6 text-[#806e70]" role="alert">
            {error || 'Không tải được trạng thái không gian.'}
          </p>
          <button
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#a54763] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
            onClick={() => void loadCouple()}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={16} /> Thử tải lại
          </button>
        </section>
      ) : couple ? (
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="relative overflow-hidden rounded-[1.75rem] border border-[#f0e5e0] bg-white p-6 shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)] sm:p-8">
            <div
              aria-hidden="true"
              className="absolute -right-8 -top-12 size-44 rounded-full bg-[#f8e8e7]"
            />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#a54763]">
                  <Heart aria-hidden="true" fill="currentColor" size={14} />
                  Không gian riêng
                </p>
                <span className="rounded-full bg-[#f6f4ef] px-3 py-1.5 text-xs font-medium text-[#7e6c5c]">
                  {couple.members.length === 2
                    ? 'Đã ghép đôi'
                    : 'Đang chờ người ấy'}
                </span>
              </div>
              <h2 className="mt-4 max-w-xl break-words text-2xl font-semibold tracking-tight sm:text-3xl">
                {couple.name}
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-[#806e70]">
                {couple.members.length === 2
                  ? 'Không gian đã có đủ hai thành viên. Cùng lưu ghi nhớ, lên lịch và giữ lại những khoảnh khắc của hai bạn.'
                  : 'Không gian đã sẵn sàng. Gửi lời mời để người ấy có thể tham gia.'}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {couple.members.map((member, index) => (
                  <div
                    className="flex items-center gap-3 rounded-full border border-[#f0e5e0] bg-[#fffdfb] py-2 pl-2 pr-4"
                    key={member.id}
                  >
                    <span
                      className={`flex size-10 items-center justify-center rounded-full text-sm font-semibold ${index === 0 ? 'bg-[#f7dce2] text-[#9b405d]' : 'bg-[#e8e5ef] text-[#66567b]'}`}
                    >
                      {initials(member.displayName)}
                    </span>
                    <span className="max-w-[11rem] truncate text-sm font-medium text-[#55434a]">
                      {member.displayName}
                      {member.id === user?.id ? ' · Bạn' : ''}
                    </span>
                  </div>
                ))}
                {couple.members.length < 2 && (
                  <div className="flex items-center gap-3 rounded-full border border-dashed border-[#d9c8c9] py-2 pl-2 pr-4 text-sm text-[#9b878b]">
                    <span className="flex size-10 items-center justify-center rounded-full bg-[#fbf4f1]">
                      <UserPlus aria-hidden="true" size={17} />
                    </span>
                    Chờ người ấy
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-[#fffdfb] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                <Link2 aria-hidden="true" size={18} />
              </span>
              <div>
                <h2 className="text-lg font-semibold">Lời mời tham gia</h2>
                <p className="mt-1 text-sm leading-6 text-[#806e70]">
                  Liên kết chỉ dùng một lần, hết hạn sau 7 ngày.
                </p>
              </div>
            </div>

            {inviteUrl ? (
              <div className="mt-6 space-y-3">
                <label className="sr-only" htmlFor="invite-url">
                  Liên kết mời
                </label>
                <input
                  className="min-h-12 w-full rounded-xl border border-[#eadbd8] bg-white px-3 text-sm text-[#634f54] outline-none focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                  id="invite-url"
                  onFocus={(event) => event.currentTarget.select()}
                  readOnly
                  value={inviteUrl}
                />
                <button
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#a54763] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
                  onClick={() => void handleCopyInvite()}
                  type="button"
                >
                  {copied ? (
                    <Check aria-hidden="true" size={17} />
                  ) : (
                    <Clipboard aria-hidden="true" size={17} />
                  )}
                  {copied ? 'Đã sao chép liên kết' : 'Sao chép liên kết'}
                </button>
                {couple.pendingInvitation && (
                  <p className="text-xs leading-5 text-[#8d777b]">
                    Hết hạn{' '}
                    {new Date(
                      couple.pendingInvitation.expiresAt,
                    ).toLocaleDateString('vi-VN')}
                    .
                  </p>
                )}
              </div>
            ) : couple.members.length < 2 ? (
              <div className="mt-6 space-y-3">
                {couple.pendingInvitation && (
                  <p className="rounded-xl bg-[#fff5ed] px-4 py-3 text-sm leading-6 text-[#866443]">
                    Bạn đã tạo một liên kết mời trước đó. Vì mã bí mật chỉ được
                    lưu dạng băm, hãy tạo liên kết mới nếu không còn bản đã sao
                    chép.
                  </p>
                )}
                <button
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#a54763] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-wait disabled:opacity-60"
                  disabled={isInviting}
                  onClick={() => void handleCreateInvitation()}
                  type="button"
                >
                  <UserPlus aria-hidden="true" size={17} />
                  {isInviting
                    ? 'Đang tạo liên kết…'
                    : couple.pendingInvitation
                      ? 'Tạo liên kết mới'
                      : 'Tạo liên kết mời'}
                </button>
              </div>
            ) : (
              <p className="mt-6 rounded-xl bg-white px-4 py-3 text-sm leading-6 text-[#806e70]">
                Không gian đã đủ hai thành viên nên không thể tạo thêm lời mời.
              </p>
            )}

            {couple.pendingInvitation &&
              !inviteUrl &&
              couple.members.length < 2 && (
                <button
                  className="mt-3 inline-flex min-h-10 items-center gap-2 px-1 text-sm font-medium text-[#8e3d56] hover:underline focus-visible:outline-2 focus-visible:outline-[#a54763]"
                  onClick={() => void handleRevokeInvitation()}
                  type="button"
                >
                  <X aria-hidden="true" size={15} /> Thu hồi liên kết cũ
                </button>
              )}
          </section>

          <section className="flex flex-col justify-between gap-6 rounded-[1.75rem] border border-[#f0e5e0] bg-[#f8f1ed] p-6 sm:flex-row sm:items-center sm:p-8 lg:col-span-2">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#a54763]">
                <ShieldCheck aria-hidden="true" size={19} />
              </span>
              <div>
                <h2 className="font-semibold">Quyền riêng tư trước tiên</h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-[#806e70]">
                  Mỗi người có tài khoản riêng. Hủy liên kết sẽ kết thúc không
                  gian và thu hồi lời mời đang chờ.
                </p>
              </div>
            </div>
            <button
              className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-full border border-[#e3ceca] bg-white/70 px-4 py-2 text-sm font-medium text-[#876b70] transition hover:border-[#d3b7b6] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] sm:self-auto"
              onClick={() => setShowUnlinkDialog(true)}
              type="button"
            >
              Hủy liên kết
              <ArrowRight aria-hidden="true" className="rotate-180" size={15} />
            </button>
          </section>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-white p-6 shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)] sm:p-8">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
              <Heart aria-hidden="true" fill="currentColor" size={19} />
            </span>
            <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
              Tạo không gian của hai bạn
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-[#806e70]">
              Bạn sẽ là thành viên đầu tiên. Sau đó, tạo một liên kết riêng để
              mời người ấy tham gia.
            </p>
            <form
              className="mt-6 space-y-3"
              onSubmit={(event) => void handleCreateCouple(event)}
            >
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="couple-name"
              >
                Tên không gian{' '}
                <span className="font-normal text-[#9d898d]">
                  (không bắt buộc)
                </span>
              </label>
              <input
                className="min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition placeholder:text-[#b19fa0] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                id="couple-name"
                maxLength={80}
                onChange={(event) => setCoupleName(event.target.value)}
                placeholder="Ví dụ: Chuyện của chúng mình"
                value={coupleName}
              />
              <button
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#a54763] px-5 py-3 font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-wait disabled:opacity-60"
                disabled={isCreating}
                type="submit"
              >
                {isCreating ? 'Đang tạo…' : 'Tạo không gian'}
                <ArrowRight aria-hidden="true" size={17} />
              </button>
            </form>
          </section>

          <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-[#f8f1ed] p-6 sm:p-8">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-[#a54763]">
              <UsersRound aria-hidden="true" size={19} />
            </span>
            <h2 className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">
              Đã nhận lời mời?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#806e70]">
              Dán liên kết mời hoặc mã mời. Bạn sẽ xem thông tin và tự quyết
              định có tham gia hay không.
            </p>
            <form className="mt-6 space-y-3" onSubmit={handleJoinByLink}>
              <label
                className="block text-sm font-medium text-[#57444a]"
                htmlFor="invite-link"
              >
                Liên kết hoặc mã mời
              </label>
              <input
                className="min-h-12 w-full rounded-xl border border-[#eadbd8] bg-white px-4 text-base outline-none transition placeholder:text-[#b19fa0] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                id="invite-link"
                onChange={(event) => setInviteInput(event.target.value)}
                placeholder="Dán liên kết mời vào đây"
                value={inviteInput}
              />
              <button
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#d9c4c4] bg-white px-5 py-3 font-semibold text-[#8e3d56] transition hover:bg-[#fffafa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]"
                type="submit"
              >
                Xem lời mời
                <ArrowRight aria-hidden="true" size={17} />
              </button>
            </form>
            <p className="mt-5 inline-flex items-center gap-2 text-xs leading-5 text-[#8d777b]">
              <LockKeyhole aria-hidden="true" size={14} /> Chỉ thành viên đã
              đăng nhập mới xem được lời mời.
            </p>
          </section>
        </div>
      )}

      <Link
        className="mt-5 flex flex-col gap-4 rounded-[1.5rem] border border-[#eadbd8] bg-white p-5 transition hover:border-[#d9b6bc] hover:bg-[#fffdfb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] sm:flex-row sm:items-center sm:justify-between sm:p-6"
        to="/love-care"
      >
        <span className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
            <LockKeyhole aria-hidden="true" size={18} />
          </span>
          <span>
            <span className="block font-semibold">Love Care</span>
            <span className="mt-1 block text-sm leading-6 text-[#806e70]">
              Ghi ngày chu kỳ và xem lịch sử riêng tư của bạn.
            </span>
          </span>
        </span>
        <span className="inline-flex min-h-10 items-center gap-2 self-start rounded-full bg-[#f8e8e7] px-4 py-2 text-sm font-semibold text-[#8e3d56] sm:self-auto">
          Mở Love Care <ArrowRight aria-hidden="true" size={16} />
        </span>
      </Link>

      {showUnlinkDialog && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#302126]/35 p-3 backdrop-blur-[2px] sm:items-center sm:p-6">
          <section
            aria-labelledby="unlink-title"
            aria-modal="true"
            className="w-full max-w-md rounded-[1.75rem] border border-white/80 bg-white p-6 shadow-2xl sm:p-7"
            role="dialog"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-[#fff0ed] text-[#a54763]">
              <X aria-hidden="true" size={19} />
            </span>
            <h2 className="mt-4 text-xl font-semibold" id="unlink-title">
              Kết thúc không gian này?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#806e70]">
              Cả hai thành viên sẽ được ngắt liên kết và lời mời đang chờ sẽ bị
              thu hồi. Dữ liệu cũ được giữ lại nhưng không còn chia sẻ.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                className="min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold text-[#806e70] hover:bg-[#f8f3f1]"
                onClick={() => setShowUnlinkDialog(false)}
                type="button"
              >
                Giữ không gian
              </button>
              <button
                className="min-h-11 rounded-full bg-[#9a4258] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#80374b] disabled:opacity-60"
                disabled={isUnlinking}
                onClick={() => void handleUnlink()}
                type="button"
              >
                {isUnlinking ? 'Đang kết thúc…' : 'Xác nhận hủy liên kết'}
              </button>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  )
}
