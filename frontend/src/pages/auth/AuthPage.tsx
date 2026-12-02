import { ArrowRight, Eye, EyeOff, Heart, LockKeyhole, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/use-auth'
import { apiErrorMessage } from '../../services/api-client'

type AuthMode = 'login' | 'register'

function safeReturnTo(value: string | null): string {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/dashboard'
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isRegister = mode === 'register'
  const { isLoading, user, signIn, register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const returnTo = safeReturnTo(new URLSearchParams(location.search).get('returnTo'))
  const [displayName, setDisplayName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!isLoading && user) return <Navigate replace to={returnTo} />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      if (isRegister) {
        await register({
          displayName,
          birthDate: birthDate || undefined,
          email,
          password,
        })
      } else {
        await signIn({ email, password })
      }
      navigate(returnTo, { replace: true })
    } catch (submitError) {
      setError(apiErrorMessage(submitError, 'Chưa thể hoàn tất. Vui lòng thử lại.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fbf5f0] text-[#35252a]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-32 size-[26rem] rounded-full bg-[#f5dfe0]/75 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-32 size-[30rem] rounded-full bg-[#efe5ed]/75 blur-3xl" />

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link className="flex items-center gap-3" to="/">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-[#f7dce2] text-[#a54763]">
            <Heart aria-hidden="true" fill="currentColor" size={19} />
          </span>
          <span className="font-semibold tracking-tight">Couple Space</span>
        </Link>
        <Link className="rounded-full px-4 py-2 text-sm font-medium text-[#8e3d56] hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763]" to={isRegister ? `/login${location.search}` : `/register${location.search}`}>
          {isRegister ? 'Đã có tài khoản?' : 'Tạo tài khoản'}
        </Link>
      </header>

      <section className="relative mx-auto grid min-h-[calc(100svh-80px)] w-full max-w-6xl items-center gap-10 px-5 pb-12 pt-4 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20 lg:pb-20">
        <div className="order-2 max-w-xl pb-4 lg:order-1 lg:pb-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#a54763] sm:text-sm">
            <Sparkles aria-hidden="true" size={15} />
            Góc riêng của hai bạn
          </p>
          <h1 className="mt-6 max-w-lg text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-[3.6rem]">
            Những điều nhỏ bé,
            <br />
            <span className="font-serif font-normal italic text-[#a54763]">mình giữ cùng nhau.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-[#765f65] sm:text-lg sm:leading-8">
            Bắt đầu bằng một không gian riêng. Người ấy có thể tham gia sau bằng lời mời của bạn.
          </p>
          <div className="mt-8 flex items-start gap-3 text-sm leading-6 text-[#765f65]">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#a54763]">
              <LockKeyhole aria-hidden="true" size={16} />
            </span>
            <p>Tài khoản riêng cho mỗi người. Không gian chung chỉ dành cho thành viên được mời.</p>
          </div>
        </div>

        <div className="order-1 mx-auto w-full max-w-[480px] lg:order-2">
          <div className="rounded-[1.75rem] border border-white/90 bg-white/90 p-6 shadow-[0_28px_90px_-45px_rgba(93,53,65,0.35)] backdrop-blur sm:rounded-[2rem] sm:p-9">
            <div className="flex items-start justify-between gap-5">
              <div>
                <p className="text-sm font-medium text-[#a54763]">{isRegister ? 'Bắt đầu từ đây' : 'Chào mừng bạn trở lại'}</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[1.8rem]">
                  {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
                </h2>
              </div>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#fff1f1] text-[#a54763]">
                <Heart aria-hidden="true" fill="currentColor" size={20} />
              </span>
            </div>

            <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
              {isRegister && (
                <>
                  <label className="block text-sm font-medium text-[#57444a]" htmlFor="displayName">
                    Tên hiển thị
                    <input
                      autoComplete="name"
                      className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition placeholder:text-[#b19fa0] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                      id="displayName"
                      maxLength={80}
                      onChange={(event) => setDisplayName(event.target.value)}
                      placeholder="Tên bạn muốn người ấy nhìn thấy"
                      required
                      value={displayName}
                    />
                  </label>
                  <label className="block text-sm font-medium text-[#57444a]" htmlFor="birthDate">
                    Ngày sinh <span className="font-normal text-[#9d898d]">(không bắt buộc)</span>
                    <input
                      autoComplete="bday"
                      className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                      id="birthDate"
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={(event) => setBirthDate(event.target.value)}
                      type="date"
                      value={birthDate}
                    />
                  </label>
                </>
              )}

              <label className="block text-sm font-medium text-[#57444a]" htmlFor="email">
                Email
                <input
                  autoComplete="email"
                  className="mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition placeholder:text-[#b19fa0] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                  id="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ban@example.com"
                  required
                  type="email"
                  value={email}
                />
              </label>

              <label className="block text-sm font-medium text-[#57444a]" htmlFor="password">
                Mật khẩu
                <span className="relative mt-2 block">
                  <input
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    className="min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 pr-12 text-base outline-none transition placeholder:text-[#b19fa0] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                    id="password"
                    minLength={isRegister ? 8 : undefined}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isRegister ? 'Ít nhất 8 ký tự' : 'Nhập mật khẩu'}
                    required
                    type={passwordVisible ? 'text' : 'password'}
                    value={password}
                  />
                  <button
                    aria-label={passwordVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#8a7479] hover:text-[#9b405d] focus-visible:outline-2 focus-visible:outline-[#a54763]"
                    onClick={() => setPasswordVisible((visible) => !visible)}
                    type="button"
                  >
                    {passwordVisible ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                  </button>
                </span>
              </label>

              {error && (
                <p aria-live="polite" className="rounded-xl border border-[#f0cccc] bg-[#fff2f0] px-4 py-3 text-sm leading-6 text-[#9a3c43]" role="alert">
                  {error}
                </p>
              )}

              <button
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#a54763] px-5 py-3 font-semibold text-white shadow-[0_12px_24px_-13px_rgba(165,71,99,0.8)] transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a54763] disabled:cursor-wait disabled:opacity-65"
                disabled={isSubmitting || isLoading}
                type="submit"
              >
                {isSubmitting ? 'Đang xử lý…' : isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
                {!isSubmitting && <ArrowRight aria-hidden="true" size={17} />}
              </button>
            </form>

            <p className="mt-5 text-center text-xs leading-5 text-[#9a8789]">
              {isRegister ? 'Tạo tài khoản đồng nghĩa bạn có thể bắt đầu một không gian riêng tư.' : 'Đăng nhập để tiếp tục vào không gian của bạn.'}
            </p>
          </div>
          <p className="mt-5 text-center text-sm text-[#8f7d80]">
            {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
            <Link className="font-semibold text-[#9b405d] underline-offset-4 hover:underline" to={isRegister ? `/login${location.search}` : `/register${location.search}`}>
              {isRegister ? 'Đăng nhập' : 'Tạo tài khoản'}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
