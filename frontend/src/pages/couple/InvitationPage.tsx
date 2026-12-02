import { ArrowRight, Check, Heart, LoaderCircle, ShieldCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AppShell } from '../../components/layout/AppShell'
import { apiClient, apiErrorMessage } from '../../services/api-client'

interface InvitationPreview {
  couple: { id: string; name: string }
  invitedBy: string
  expiresAt: string
  canAccept: boolean
  reason: string | null
}

export function InvitationPage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const [loadResult, setLoadResult] = useState<{
    token: string
    invitation: InvitationPreview | null
    error: string
  } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [responseError, setResponseError] = useState<{ token: string; message: string } | null>(null)
  const invitation = loadResult?.token === token ? loadResult.invitation : null
  const loadError = loadResult?.token === token ? loadResult.error : ''
  const error = responseError?.token === token ? responseError.message : loadError
  const isLoading = loadResult?.token !== token

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ invitation: InvitationPreview }>(`/couples/invitations/${encodeURIComponent(token)}`)
      .then(({ data }) => {
        if (mounted) setLoadResult({ token, invitation: data.invitation, error: '' })
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setLoadResult({ token, invitation: null, error: apiErrorMessage(loadError, 'Không tải được lời mời này.') })
        }
      })
    return () => {
      mounted = false
    }
  }, [token])

  async function respond(action: 'accept' | 'decline') {
    setIsSubmitting(true)
    setResponseError({ token, message: '' })
    try {
      await apiClient.post(`/couples/invitations/${encodeURIComponent(token)}/${action}`)
      if (action === 'accept') {
        navigate('/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true, state: { invitationDeclined: true } })
      }
    } catch (responseError) {
      setResponseError({ token, message: apiErrorMessage(responseError, 'Chưa thể xử lý lời mời. Vui lòng thử lại.') })
      setIsSubmitting(false)
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <Link className="inline-flex items-center gap-2 text-sm font-medium text-[#8e3d56] hover:underline" to="/dashboard">
          <ArrowRight aria-hidden="true" className="rotate-180" size={16} />
          Về không gian
        </Link>
        <section className="mt-6 overflow-hidden rounded-[1.75rem] border border-[#f0e5e0] bg-white shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)]">
          <div className="relative overflow-hidden bg-[#f8e8e7] px-6 py-8 sm:px-9 sm:py-10">
            <div aria-hidden="true" className="absolute -right-8 -top-16 size-48 rounded-full bg-white/35" />
            <span className="relative flex size-12 items-center justify-center rounded-2xl bg-white text-[#a54763]"><Heart aria-hidden="true" fill="currentColor" size={21} /></span>
            <p className="relative mt-5 text-sm font-medium text-[#9b405d]">Lời mời riêng tư</p>
            <h1 className="relative mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Tham gia không gian cùng người ấy</h1>
          </div>
          <div className="p-6 sm:p-9">
            {isLoading ? (
              <p className="inline-flex items-center gap-3 text-sm text-[#806e70]"><LoaderCircle aria-hidden="true" className="animate-spin" size={17} />Đang kiểm tra lời mời…</p>
            ) : error && !invitation ? (
              <div className="rounded-xl bg-[#fff2f0] px-4 py-3 text-sm leading-6 text-[#943f44]" role="alert">{error}</div>
            ) : invitation ? (
              <>
                <p className="text-sm leading-6 text-[#806e70]">{invitation.invitedBy} đã mời bạn tham gia không gian:</p>
                <p className="mt-2 break-words text-xl font-semibold text-[#4b363e]">{invitation.couple.name}</p>
                <p className="mt-3 text-sm text-[#8d777b]">Liên kết hết hạn {new Date(invitation.expiresAt).toLocaleDateString('vi-VN')}.</p>
                <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[#fbf6f2] p-4 text-sm leading-6 text-[#755f65]">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#a54763]" size={18} />
                  <p>Chỉ chấp nhận nếu bạn nhận ra người mời. Lời mời chỉ dùng một lần và hai người có thể hủy liên kết sau này.</p>
                </div>
                {error && <p className="mt-4 rounded-xl bg-[#fff2f0] px-4 py-3 text-sm text-[#943f44]" role="alert">{error}</p>}
                {invitation.canAccept ? (
                  <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-[#806e70] hover:bg-[#f8f3f1] disabled:opacity-60" disabled={isSubmitting} onClick={() => void respond('decline')} type="button"><X aria-hidden="true" size={16} />Từ chối</button>
                    <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#a54763] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8e3d56] disabled:opacity-60" disabled={isSubmitting} onClick={() => void respond('accept')} type="button">{isSubmitting ? 'Đang xử lý…' : 'Chấp nhận lời mời'}{!isSubmitting && <Check aria-hidden="true" size={17} />}</button>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-[#f0dfcf] bg-[#fff8ef] px-4 py-3 text-sm leading-6 text-[#866443]">{invitation.reason}</div>
                )}
              </>
            ) : null}
          </div>
        </section>
      </div>
    </AppShell>
  )
}
