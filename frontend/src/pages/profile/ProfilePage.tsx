import { ArrowLeft, Check, KeyRound, Save, UserRound } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import type { UserProfile } from '../../types/auth'

export function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [birthDate, setBirthDate] = useState(user?.birthDate ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [birthdayShared, setBirthdayShared] = useState(false)
  const [hasCouple, setHasCouple] = useState(false)
  const [isSavingPrivacy, setIsSavingPrivacy] = useState(false)
  const [privacyError, setPrivacyError] = useState('')
  const [privacySaved, setPrivacySaved] = useState(false)

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ privacy: { birthdayShared: boolean; hasCouple: boolean } }>(
        '/profile/me/privacy',
      )
      .then(({ data }) => {
        if (mounted) {
          setBirthdayShared(data.privacy.birthdayShared)
          setHasCouple(data.privacy.hasCouple)
        }
      })
      .catch((loadError: unknown) => {
        if (mounted)
          setPrivacyError(
            apiErrorMessage(loadError, 'Không tải được thiết lập riêng tư.'),
          )
      })
    return () => {
      mounted = false
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaved(false)
    setIsSaving(true)
    try {
      const { data } = await apiClient.patch<{ profile: UserProfile }>(
        '/profile/me',
        {
          displayName,
          birthDate: birthDate || null,
        },
      )
      updateUser(data.profile)
      setSaved(true)
    } catch (saveError) {
      setError(
        apiErrorMessage(saveError, 'Chưa lưu được hồ sơ. Vui lòng thử lại.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordError('')
    setPasswordSaved(false)
    if (newPassword !== confirmPassword) {
      setPasswordError('Hai lần nhập mật khẩu mới chưa khớp.')
      return
    }
    setIsChangingPassword(true)
    try {
      await apiClient.patch('/auth/password', { currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSaved(true)
    } catch (changeError) {
      setPasswordError(
        apiErrorMessage(
          changeError,
          'Chưa đổi được mật khẩu. Vui lòng thử lại.',
        ),
      )
    } finally {
      setIsChangingPassword(false)
    }
  }

  async function handleBirthdaySharingChange(nextValue: boolean) {
    setIsSavingPrivacy(true)
    setPrivacyError('')
    setPrivacySaved(false)
    try {
      const { data } = await apiClient.patch<{
        privacy: { birthdayShared: boolean }
      }>('/profile/me/privacy', {
        birthdayShared: nextValue,
      })
      setBirthdayShared(data.privacy.birthdayShared)
      setPrivacySaved(true)
    } catch (saveError) {
      setPrivacyError(
        apiErrorMessage(
          saveError,
          'Chưa cập nhật được quyền chia sẻ ngày sinh.',
        ),
      )
    } finally {
      setIsSavingPrivacy(false)
    }
  }

  return (
    <AppShell>
      <div className="mb-8">
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-[#8e3d56] hover:underline"
          to="/dashboard"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Về không gian
        </Link>
        <p className="mt-6 text-sm font-medium text-[#a54763]">
          Tài khoản cá nhân
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
          Hồ sơ của bạn
        </h1>
      </div>

      <section className="grid gap-6 rounded-[1.75rem] border border-[#f0e5e0] bg-white p-6 shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)] sm:p-9 lg:grid-cols-[0.75fr_1.25fr]">
        <div>
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
            <UserRound aria-hidden="true" size={21} />
          </span>
          <h2 className="mt-5 text-xl font-semibold">Thông tin cơ bản</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-[#806e70]">
            Tên của bạn được hiển thị cho người cùng không gian. Email dùng để
            đăng nhập và không hiển thị cho người kia.
          </p>
          <div className="mt-5 rounded-xl bg-[#fbf6f2] px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#a18d8f]">
              Email
            </p>
            <p className="mt-1 break-all text-sm font-medium text-[#5b464c]">
              {user?.email}
            </p>
          </div>
        </div>

        <form
          className="space-y-5"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <label
            className="block text-sm font-medium text-[#57444a]"
            htmlFor="profile-display-name"
          >
            Tên hiển thị
            <input
              autoComplete="name"
              className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
              id="profile-display-name"
              maxLength={80}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              value={displayName}
            />
          </label>
          <label
            className="block text-sm font-medium text-[#57444a]"
            htmlFor="profile-birth-date"
          >
            Ngày sinh{' '}
            <span className="font-normal text-[#9d898d]">(không bắt buộc)</span>
            <input
              autoComplete="bday"
              className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
              id="profile-birth-date"
              max={new Date().toISOString().slice(0, 10)}
              onChange={(event) => setBirthDate(event.target.value)}
              type="date"
              value={birthDate}
            />
          </label>

          {(error || saved) && (
            <p
              aria-live="polite"
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${error ? 'bg-[#fff2f0] text-[#943f44]' : 'bg-[#f2faf2] text-[#3e704b]'}`}
              role={error ? 'alert' : 'status'}
            >
              {saved && <Check aria-hidden="true" size={16} />}
              {error || 'Hồ sơ đã được cập nhật.'}
            </p>
          )}

          <button
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#a54763] px-5 py-3 font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
            disabled={isSaving}
            type="submit"
          >
            <Save aria-hidden="true" size={17} />
            {isSaving ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        </form>
      </section>

      <section className="mt-5 grid gap-6 rounded-[1.75rem] border border-[#f0e5e0] bg-white p-6 sm:p-9 lg:grid-cols-[0.75fr_1.25fr]">
        <div>
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
            <KeyRound aria-hidden="true" size={20} />
          </span>
          <h2 className="mt-5 text-xl font-semibold">Đổi mật khẩu</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-[#806e70]">
            Nhập mật khẩu hiện tại để đặt mật khẩu mới. Các phiên đăng nhập khác
            sẽ bị kết thúc.
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => void handlePasswordSubmit(event)}
        >
          <label
            className="block text-sm font-medium text-[#57444a]"
            htmlFor="current-password"
          >
            Mật khẩu hiện tại
            <input
              autoComplete="current-password"
              className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
              id="current-password"
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              type="password"
              value={currentPassword}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label
              className="block text-sm font-medium text-[#57444a]"
              htmlFor="new-password"
            >
              Mật khẩu mới
              <input
                autoComplete="new-password"
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                id="new-password"
                minLength={8}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                type="password"
                value={newPassword}
              />
            </label>
            <label
              className="block text-sm font-medium text-[#57444a]"
              htmlFor="confirm-password"
            >
              Nhập lại mật khẩu mới
              <input
                autoComplete="new-password"
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                id="confirm-password"
                minLength={8}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                type="password"
                value={confirmPassword}
              />
            </label>
          </div>

          {(passwordError || passwordSaved) && (
            <p
              aria-live="polite"
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${passwordError ? 'bg-[#fff2f0] text-[#943f44]' : 'bg-[#f2faf2] text-[#3e704b]'}`}
              role={passwordError ? 'alert' : 'status'}
            >
              {passwordSaved && <Check aria-hidden="true" size={16} />}
              {passwordError || 'Mật khẩu đã được đổi.'}
            </p>
          )}

          <button
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#d9c4c4] bg-[#fffdfb] px-5 py-3 font-semibold text-[#8e3d56] transition hover:bg-[#fff5f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-wait disabled:opacity-60"
            disabled={isChangingPassword}
            type="submit"
          >
            <KeyRound aria-hidden="true" size={17} />
            {isChangingPassword ? 'Đang đổi…' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </section>

      <section className="mt-5 grid gap-6 rounded-[1.75rem] border border-[#f0e5e0] bg-white p-6 sm:p-9 lg:grid-cols-[0.75fr_1.25fr]">
        <div>
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
            <UserRound aria-hidden="true" size={20} />
          </span>
          <h2 className="mt-5 text-xl font-semibold">Quyền riêng tư</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-[#806e70]">
            Bạn quyết định thông tin nào người ấy có thể xem. Ghi nhớ, sự kiện
            và album riêng tư cho đến khi bạn bật chia sẻ ở từng mục.
          </p>
        </div>
        <div className="space-y-4">
          <label
            className={`flex items-start gap-3 rounded-2xl border border-[#f0e5e0] bg-[#fffdfb] p-4 ${hasCouple ? 'cursor-pointer' : 'opacity-65'}`}
          >
            <input
              checked={birthdayShared}
              className="mt-1 size-4 shrink-0 accent-[#a54763]"
              disabled={!hasCouple || !user?.birthDate || isSavingPrivacy}
              onChange={(event) =>
                void handleBirthdaySharingChange(event.target.checked)
              }
              type="checkbox"
            />
            <span>
              <span className="block text-sm font-semibold text-[#57444a]">
                Chia sẻ ngày sinh của tôi
              </span>
              <span className="mt-1 block text-sm leading-5 text-[#806e70]">
                Khi bật, ngày sinh sẽ xuất hiện trong lịch và dashboard của
                không gian chung. Bạn có thể tắt lại bất cứ lúc nào.
              </span>
            </span>
          </label>
          {!hasCouple && (
            <p className="text-xs leading-5 text-[#907c80]">
              Bạn có thể bật chia sẻ sau khi tạo hoặc tham gia một không gian
              cặp đôi.
            </p>
          )}
          {hasCouple && !user?.birthDate && (
            <p className="text-xs leading-5 text-[#907c80]">
              Thêm ngày sinh trong phần thông tin cơ bản trước khi bật chia sẻ.
            </p>
          )}
          {(privacyError || privacySaved) && (
            <p
              aria-live="polite"
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${privacyError ? 'bg-[#fff2f0] text-[#943f44]' : 'bg-[#f2faf2] text-[#3e704b]'}`}
              role={privacyError ? 'alert' : 'status'}
            >
              {privacySaved && <Check aria-hidden="true" size={16} />}
              {privacyError || 'Thiết lập riêng tư đã được cập nhật.'}
            </p>
          )}
          {isSavingPrivacy && (
            <p className="text-xs text-[#907c80]">
              Đang cập nhật quyền chia sẻ…
            </p>
          )}
        </div>
      </section>
    </AppShell>
  )
}
