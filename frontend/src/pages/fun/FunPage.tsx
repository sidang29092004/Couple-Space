import {
  Archive,
  Check,
  ChevronRight,
  CircleHelp,
  Heart,
  Lightbulb,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AppShell } from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import { createRequestKey } from '../../utils/request-key'
import type { FunChallenge, FunChallengeStatus, FunProfile } from '../../types/fun'
import {
  challengeIdeas,
  getCompatibility,
  getDailyReflection,
  getZodiacSign,
  questionThemes,
  quizQuestions,
  tarotCards,
  wheelActivities,
} from './fun-content'

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-xl border border-[#eadbd8] bg-white px-3.5 py-2.5 text-sm text-[#35252a] outline-none transition placeholder:text-[#aa999b] focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'
const buttonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#a54763] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#ead8d7] bg-white px-4 py-2 text-sm font-semibold text-[#8e3d56] transition hover:bg-[#fff4f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a54763] disabled:cursor-not-allowed disabled:opacity-50'
const cardClass = 'rounded-3xl border border-[#f0e5e0] bg-white p-5 shadow-sm sm:p-6'

type FunProfileResponse = { funProfile: FunProfile }
type ChallengeListResponse = { challenges: FunChallenge[] }
type ChallengeResponse = { challenge: FunChallenge }
type QuizPhase = 'idle' | 'owner' | 'handoff' | 'guesser' | 'result' | 'done'

function ChallengeCard({
  challenge,
  busy,
  onStatus,
}: {
  challenge: FunChallenge
  busy: boolean
  onStatus: (challenge: FunChallenge, status: FunChallengeStatus) => void
}) {
  const statusLabel =
    challenge.status === 'COMPLETED'
      ? 'Đã hoàn thành'
      : challenge.status === 'CANCELLED'
        ? 'Đã lưu trữ'
        : 'Đang thực hiện'
  const statusClass =
    challenge.status === 'COMPLETED'
      ? 'bg-emerald-50 text-emerald-700'
      : challenge.status === 'CANCELLED'
        ? 'bg-stone-100 text-stone-600'
        : 'bg-[#fff4e7] text-amber-800'

  return (
    <article className="rounded-2xl border border-[#f1e8e4] p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#fff3e9] text-[#a06b42]">
          <Heart aria-hidden="true" size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="break-words font-semibold">{challenge.title}</h3>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass}`}>
              {statusLabel}
            </span>
          </div>
          {challenge.description && (
            <p className="mt-1 text-sm leading-6 text-[#806e70]">{challenge.description}</p>
          )}
          <p className="mt-2 text-xs text-[#907c80]">
            Tạo bởi {challenge.createdBy.displayName}
            {challenge.completedBy ? ` · Hoàn thành bởi ${challenge.completedBy.displayName}` : ''}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {challenge.status === 'ACTIVE' && (
              <>
                <button
                  className={buttonClass}
                  disabled={busy}
                  onClick={() => onStatus(challenge, 'COMPLETED')}
                  type="button"
                >
                  <Check aria-hidden="true" size={15} />
                  Đánh dấu hoàn thành
                </button>
                <button
                  className={secondaryButtonClass}
                  disabled={busy}
                  onClick={() => onStatus(challenge, 'CANCELLED')}
                  type="button"
                >
                  <Archive aria-hidden="true" size={15} />
                  Lưu trữ
                </button>
              </>
            )}
            {challenge.status !== 'ACTIVE' && (
              <button
                className={secondaryButtonClass}
                disabled={busy}
                onClick={() => onStatus(challenge, 'ACTIVE')}
                type="button"
              >
                <RotateCcw aria-hidden="true" size={15} />
                Khôi phục
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export function FunPage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<FunProfile | null>(null)
  const [challenges, setChallenges] = useState<FunChallenge[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [challengeError, setChallengeError] = useState('')
  const [notice, setNotice] = useState('')
  const [challengeTitle, setChallengeTitle] = useState('')
  const [challengeDescription, setChallengeDescription] = useState('')
  const [busyChallengeId, setBusyChallengeId] = useState('')
  const [isCreatingChallenge, setIsCreatingChallenge] = useState(false)
  const [drawnCard, setDrawnCard] = useState<number | null>(null)
  const [themeIndex, setThemeIndex] = useState(0)
  const [questionIndex, setQuestionIndex] = useState<number | null>(null)
  const [wheelAngle, setWheelAngle] = useState(0)
  const [wheelResult, setWheelResult] = useState('')
  const [isSpinning, setIsSpinning] = useState(false)
  const [quizPhase, setQuizPhase] = useState<QuizPhase>('idle')
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizOwnerAnswer, setQuizOwnerAnswer] = useState<number | null>(null)
  const [quizGuesserAnswer, setQuizGuesserAnswer] = useState<number | null>(null)
  const [quizScore, setQuizScore] = useState(0)
  const [quizAnswered, setQuizAnswered] = useState(0)

  useEffect(() => {
    let active = true
    async function load() {
      setIsLoading(true)
      setError('')
      try {
        const { data } = await apiClient.get<FunProfileResponse>('/fun/profile')
        if (!active) return
        setProfile(data.funProfile)
        if (data.funProfile.hasCouple) {
          const challengeResponse = await apiClient.get<ChallengeListResponse>('/fun/challenges')
          if (active) setChallenges(challengeResponse.data.challenges)
        }
      } catch (loadError) {
        if (active) setError(apiErrorMessage(loadError, 'Không tải được thông tin giải trí.'))
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  const userSign = useMemo(
    () => getZodiacSign(profile?.user.birthDate ?? user?.birthDate ?? null),
    [profile?.user.birthDate, user?.birthDate],
  )
  const partnerSign = useMemo(
    () => getZodiacSign(profile?.partner?.birthDate ?? null),
    [profile?.partner?.birthDate],
  )
  const questionTheme = questionThemes[themeIndex] ?? questionThemes[0]!
  const quizQuestion = quizQuestions[quizIndex]!
  const quizOwnerName =
    quizIndex % 2 === 0
      ? profile?.user.displayName ?? 'Người thứ nhất'
      : profile?.partner?.displayName ?? 'Người thứ hai'
  const quizGuesserName =
    quizIndex % 2 === 0
      ? profile?.partner?.displayName ?? 'Người thứ hai'
      : profile?.user.displayName ?? 'Người thứ nhất'

  function chooseQuestion() {
    const currentQuestions = questionTheme.questions
    let next = Math.floor(Math.random() * currentQuestions.length)
    if (currentQuestions.length > 1 && next === questionIndex) next = (next + 1) % currentQuestions.length
    setQuestionIndex(next)
  }

  function spinWheel() {
    if (isSpinning) return
    setIsSpinning(true)
    setWheelResult('')
    const selectedIndex = Math.floor(Math.random() * wheelActivities.length)
    const nextAngle = wheelAngle + 360 * 5 + (360 - selectedIndex * (360 / wheelActivities.length))
    setWheelAngle(nextAngle)
    window.setTimeout(() => {
      setWheelResult(wheelActivities[selectedIndex] ?? '')
      setIsSpinning(false)
    }, 3200)
  }

  function drawCard() {
    let nextCard = Math.floor(Math.random() * tarotCards.length)
    if (tarotCards.length > 1 && nextCard === drawnCard) nextCard = (nextCard + 1) % tarotCards.length
    setDrawnCard(nextCard)
  }

  function startQuiz() {
    setQuizIndex(0)
    setQuizOwnerAnswer(null)
    setQuizGuesserAnswer(null)
    setQuizScore(0)
    setQuizAnswered(0)
    setQuizPhase('owner')
  }

  function submitOwnerAnswer(answer: number) {
    setQuizOwnerAnswer(answer)
    setQuizPhase('handoff')
  }

  function submitGuesserAnswer(answer: number) {
    setQuizGuesserAnswer(answer)
    if (answer === quizOwnerAnswer) setQuizScore((score) => score + 1)
    setQuizAnswered((count) => count + 1)
    setQuizPhase('result')
  }

  function nextQuizQuestion() {
    if (quizIndex + 1 >= quizQuestions.length) {
      setQuizPhase('done')
      return
    }
    setQuizIndex((index) => index + 1)
    setQuizOwnerAnswer(null)
    setQuizGuesserAnswer(null)
    setQuizPhase('owner')
  }

  async function createChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.hasCouple || !challengeTitle.trim()) return
    setIsCreatingChallenge(true)
    setChallengeError('')
    setNotice('')
    try {
      const { data } = await apiClient.post<ChallengeResponse>(
        '/fun/challenges',
        { title: challengeTitle, description: challengeDescription || null },
        { headers: { 'Idempotency-Key': createRequestKey() } },
      )
      setChallenges((current) => [data.challenge, ...current])
      setChallengeTitle('')
      setChallengeDescription('')
      setNotice('Đã thêm thử thách vui vào không gian chung.')
    } catch (createError) {
      setChallengeError(apiErrorMessage(createError, 'Chưa tạo được thử thách.'))
    } finally {
      setIsCreatingChallenge(false)
    }
  }

  async function updateChallenge(challenge: FunChallenge, status: FunChallengeStatus) {
    setBusyChallengeId(challenge.id)
    setChallengeError('')
    setNotice('')
    try {
      const { data } = await apiClient.patch<ChallengeResponse>(
        `/fun/challenges/${challenge.id}`,
        { status },
      )
      setChallenges((current) => current.map((item) => (item.id === data.challenge.id ? data.challenge : item)))
      setNotice(status === 'COMPLETED' ? 'Đã ghi nhận hai bạn cùng hoàn thành thử thách.' : 'Đã cập nhật thử thách.')
    } catch (updateError) {
      setChallengeError(apiErrorMessage(updateError, 'Chưa cập nhật được thử thách.'))
    } finally {
      setBusyChallengeId('')
    }
  }

  if (isLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl animate-pulse rounded-3xl border border-[#f0e5e0] bg-white p-8 text-center text-sm text-[#806e70]">
          Đang chuẩn bị trò vui cho hai bạn…
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6 pb-8">
        <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#60374d] via-[#8a4b67] to-[#be7580] px-5 py-7 text-white shadow-sm sm:px-8 sm:py-9">
          <Sparkles aria-hidden="true" className="absolute -right-3 -top-2 size-36 text-white/10" />
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
            <Star aria-hidden="true" size={14} /> Vui một chút, hiểu nhau hơn
          </span>
          <h1 className="relative mt-4 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Góc giải trí của hai bạn
          </h1>
          <p className="relative mt-2 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
            Cung hoàng đạo, câu hỏi và trò chơi nhỏ để cùng khám phá. Nội dung chiêm tinh và tarot chỉ mang tính giải trí, không phải dự đoán chắc chắn.
          </p>
        </header>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <section className={cardClass}>
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                <Moon aria-hidden="true" size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a06b75]">FUN01 · FUN03</p>
                <h2 className="mt-1 text-lg font-semibold">Cung hoàng đạo của hai bạn</h2>
              </div>
            </div>
            {userSign ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <article className="rounded-2xl bg-[#fff7f5] p-4">
                  <p className="text-xs text-[#806e70]">{profile?.user.displayName ?? user?.displayName ?? 'Bạn'}</p>
                  <h3 className="mt-1 text-xl font-semibold text-[#80384f]">
                    <span aria-hidden="true">{userSign.symbol}</span> {userSign.name}
                  </h3>
                  <p className="mt-1 text-sm text-[#806e70]">{userSign.element} · {userSign.trait}</p>
                  <p className="mt-3 text-sm leading-6 text-[#57444a]">{userSign.reflection}</p>
                </article>
                {profile?.partner && (
                  <article className="rounded-2xl bg-[#f8f5fb] p-4">
                    <p className="text-xs text-[#806e70]">{profile.partner.displayName}</p>
                    {partnerSign ? (
                      <>
                        <h3 className="mt-1 text-xl font-semibold text-[#734d82]">
                          <span aria-hidden="true">{partnerSign.symbol}</span> {partnerSign.name}
                        </h3>
                        <p className="mt-1 text-sm text-[#806e70]">{partnerSign.element} · {partnerSign.trait}</p>
                        <p className="mt-3 text-sm leading-6 text-[#57444a]">{partnerSign.reflection}</p>
                      </>
                    ) : (
                      <div className="mt-3 rounded-xl border border-dashed border-[#dec9c8] bg-white/70 p-3 text-sm leading-6 text-[#806e70]">
                        Ngày sinh của người ấy đang được giữ riêng tư. Chỉ hiển thị cung khi người ấy bật chia sẻ ngày sinh trong Hồ sơ.
                      </div>
                    )}
                  </article>
                )}
                {partnerSign && userSign && (
                  <div className="rounded-2xl border border-[#f0e5e0] bg-white p-4 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#a06b75]">Tương hợp mang tính giải trí</p>
                    <p className="mt-2 text-sm leading-6 text-[#57444a]">{getCompatibility(userSign, partnerSign)}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-[#dec9c8] bg-[#fffaf7] p-4 text-sm leading-6 text-[#806e70]">
                Thêm ngày sinh trong Hồ sơ để xem cung của bạn. Nếu chưa muốn cung cấp, hai bạn vẫn có thể dùng các trò chơi bên dưới.
              </div>
            )}
          </section>

          <section className={`${cardClass} bg-gradient-to-br from-[#fff8f0] to-white`}>
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                <Sun aria-hidden="true" size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">FUN02 · FUN04</p>
                <h2 className="mt-1 text-lg font-semibold">Gợi ý hôm nay</h2>
              </div>
            </div>
            {userSign ? (
              <div className="mt-5 space-y-3">
                <article className="rounded-2xl border border-amber-100 bg-white/80 p-4">
                  <p className="text-xs font-semibold text-[#a06b75]">Dành cho {profile?.user.displayName ?? user?.displayName ?? 'bạn'} · {userSign.name}</p>
                  <p className="mt-2 text-sm leading-6 text-[#57444a]">{getDailyReflection(userSign)}</p>
                </article>
                {partnerSign && profile?.partner && (
                  <article className="rounded-2xl border border-amber-100 bg-white/80 p-4">
                    <p className="text-xs font-semibold text-[#a06b75]">Dành cho {profile.partner.displayName} · {partnerSign.name}</p>
                    <p className="mt-2 text-sm leading-6 text-[#57444a]">{getDailyReflection(partnerSign)}</p>
                  </article>
                )}
                <p className="text-xs leading-5 text-[#907c80]">Lời nhắc được chọn từ bộ nội dung có sẵn theo ngày; hãy xem như gợi ý trò chuyện vui.</p>
              </div>
            ) : (
              <p className="mt-5 rounded-2xl border border-amber-100 bg-white/80 p-4 text-sm leading-6 text-[#806e70]">
                Thêm ngày sinh để xem gợi ý theo cung. Mỗi ngày được chọn một lời nhắc khác nhau.
              </p>
            )}
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700"><Star aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-violet-700">FUN05</p>
                  <h2 className="font-semibold">Rút một lá tarot</h2>
                </div>
              </div>
              <button className={buttonClass} onClick={drawCard} type="button">
                <Sparkles aria-hidden="true" size={16} /> {drawnCard === null ? 'Rút lá bài' : 'Rút lá khác'}
              </button>
            </div>
            {drawnCard === null ? (
              <p className="mt-5 rounded-2xl bg-[#faf7fc] p-4 text-sm leading-6 text-[#806e70]">Bộ bài gợi mở một câu hỏi suy ngẫm, không khẳng định tương lai.</p>
            ) : (
              <article aria-live="polite" className="mt-5 rounded-2xl border border-violet-100 bg-gradient-to-br from-[#fbf7ff] to-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-violet-700">Lá bài của hai bạn</p>
                <h3 className="mt-2 text-xl font-semibold text-[#664776]">{tarotCards[drawnCard]?.[0]}</h3>
                <p className="mt-2 text-sm leading-6 text-[#57444a]">{tarotCards[drawnCard]?.[1]}</p>
                <p className="mt-3 text-xs text-[#907c80]">Hãy dùng lá bài như một gợi ý trò chuyện, không phải lời tiên đoán.</p>
              </article>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700"><CircleHelp aria-hidden="true" size={20} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-sky-700">FUN06</p>
                <h2 className="font-semibold">Quiz hiểu nhau</h2>
              </div>
            </div>
            {quizPhase === 'idle' && (
              <div className="mt-5 rounded-2xl bg-sky-50/70 p-4">
                <p className="text-sm leading-6 text-[#57444a]">Sáu câu hỏi ngắn: một người chọn đáp án cho mình, người kia thử đoán. Câu trả lời chỉ nằm tạm trên thiết bị này.</p>
                <button className={`${buttonClass} mt-4`} onClick={startQuiz} type="button">Bắt đầu quiz</button>
              </div>
            )}
            {(quizPhase === 'owner' || quizPhase === 'handoff' || quizPhase === 'guesser' || quizPhase === 'result') && (
              <div className="mt-5 rounded-2xl bg-sky-50/70 p-4">
                <p className="text-xs font-semibold text-sky-800">Câu {quizIndex + 1}/{quizQuestions.length}</p>
                <h3 className="mt-2 font-semibold leading-6">{quizQuestion.prompt}</h3>
                {quizPhase === 'owner' && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm text-[#806e70]">{quizOwnerName}, chọn điều đúng với bạn:</p>
                    {quizQuestion.answers.map((answer, index) => (
                      <button className={`${secondaryButtonClass} w-full justify-start whitespace-normal text-left`} key={answer} onClick={() => submitOwnerAnswer(index)} type="button">{answer}</button>
                    ))}
                  </div>
                )}
                {quizPhase === 'handoff' && (
                  <div className="mt-4 rounded-xl border border-sky-100 bg-white p-4 text-sm leading-6 text-[#57444a]">
                    <p>Đã lưu câu trả lời riêng cho {quizOwnerName}.</p>
                    <p className="mt-1 text-xs text-[#806e70]">Chuyển thiết bị cho {quizGuesserName}; đáp án trước sẽ được ẩn.</p>
                    <button className={`${buttonClass} mt-3`} onClick={() => setQuizPhase('guesser')} type="button">Mời {quizGuesserName} đoán</button>
                  </div>
                )}
                {quizPhase === 'guesser' && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm text-[#806e70]">{quizGuesserName}, bạn nghĩ người kia chọn gì?</p>
                    {quizQuestion.answers.map((answer, index) => (
                      <button className={`${secondaryButtonClass} w-full justify-start whitespace-normal text-left`} key={answer} onClick={() => submitGuesserAnswer(index)} type="button">{answer}</button>
                    ))}
                  </div>
                )}
                {quizPhase === 'result' && (
                  <div aria-live="polite" className="mt-4 rounded-xl border border-sky-100 bg-white p-4 text-sm">
                    <p>{quizOwnerName} chọn: <strong>{quizQuestion.answers[quizOwnerAnswer ?? 0]}</strong></p>
                    <p className="mt-1">{quizGuesserName} đoán: <strong>{quizQuestion.answers[quizGuesserAnswer ?? 0]}</strong></p>
                    <p className="mt-3 font-semibold text-[#80384f]">{quizOwnerAnswer === quizGuesserAnswer ? 'Đoán trúng rồi! Hai bạn cùng ghi thêm một điểm.' : 'Khác đáp án rồi — kể nhau nghe lý do nhé.'}</p>
                    <button className={`${buttonClass} mt-3`} onClick={nextQuizQuestion} type="button">{quizIndex + 1 === quizQuestions.length ? 'Xem kết quả' : 'Câu tiếp theo'} <ChevronRight aria-hidden="true" size={16} /></button>
                  </div>
                )}
              </div>
            )}
            {quizPhase === 'done' && (
              <div aria-live="polite" className="mt-5 rounded-2xl bg-sky-50/70 p-4">
                <h3 className="font-semibold">Quiz kết thúc</h3>
                <p className="mt-2 text-sm leading-6 text-[#57444a]">{quizScore}/{quizAnswered} lượt đoán trúng. Dù điểm thế nào, điều thú vị nhất là những câu chuyện phía sau mỗi lựa chọn.</p>
                <button className={`${secondaryButtonClass} mt-4`} onClick={startQuiz} type="button"><RotateCcw aria-hidden="true" size={15} /> Chơi lại</button>
              </div>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-50 text-[#a54763]"><Heart aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a54763]">FUN07</p>
                  <h2 className="font-semibold">Câu hỏi để trò chuyện</h2>
                </div>
              </div>
              <button className={secondaryButtonClass} onClick={chooseQuestion} type="button"><Sparkles aria-hidden="true" size={15} /> Câu khác</button>
            </div>
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Chủ đề câu hỏi">
              {questionThemes.map((theme, index) => (
                <button
                  aria-pressed={themeIndex === index}
                  className={`min-h-10 rounded-full px-4 text-sm font-semibold ${themeIndex === index ? 'bg-[#f8e8e7] text-[#80384f]' : 'border border-[#ead8d7] bg-white text-[#806e70]'}`}
                  key={theme.name}
                  onClick={() => { setThemeIndex(index); setQuestionIndex(null) }}
                  type="button"
                >
                  {theme.name}
                </button>
              ))}
            </div>
            <blockquote aria-live="polite" className="mt-4 min-h-24 rounded-2xl bg-[#fff8f6] p-5 text-base font-medium leading-7 text-[#57444a]">
              {questionIndex === null ? 'Chọn “Câu khác” để lấy một câu hỏi ngẫu nhiên.' : `“${questionTheme.questions[questionIndex]}”`}
            </blockquote>
          </section>

          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"><Sparkles aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">FUN08</p>
                  <h2 className="font-semibold">Vòng quay may mắn</h2>
                </div>
              </div>
              <button className={buttonClass} disabled={isSpinning} onClick={spinWheel} type="button">
                {isSpinning ? 'Đang quay…' : 'Quay vòng'}
              </button>
            </div>
            <div className="mt-5 grid items-center gap-5 sm:grid-cols-[minmax(170px,220px)_1fr]">
              <div className="relative mx-auto size-48 sm:size-52">
                <div
                  aria-label="Vòng quay gồm tám hoạt động vui"
                  className="size-full rounded-full border-4 border-white shadow-[0_4px_24px_rgba(94,53,64,0.16)] transition-transform duration-[3200ms] ease-out"
                  role="img"
                  style={{
                    background: 'conic-gradient(#f7dce2 0deg 45deg,#fff5e6 45deg 90deg,#e9dff2 90deg 135deg,#ddedf2 135deg 180deg,#f7dce2 180deg 225deg,#fff5e6 225deg 270deg,#e9dff2 270deg 315deg,#ddedf2 315deg 360deg)',
                    transform: `rotate(${wheelAngle}deg)`,
                  }}
                />
                <span aria-hidden="true" className="absolute -top-2 left-1/2 -translate-x-1/2 border-x-[9px] border-t-[18px] border-x-transparent border-t-[#a54763]" />
                <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center"><span className="flex size-12 items-center justify-center rounded-full bg-white text-[#a54763] shadow"><Heart fill="currentColor" size={17} /></span></span>
              </div>
              <div aria-live="polite" className="min-h-24 rounded-2xl bg-amber-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-amber-800">Kết quả</p>
                <p className="mt-2 text-sm leading-6 text-[#57444a]">{wheelResult || 'Nhấn quay để chọn một hoạt động nhỏ cho hai bạn.'}</p>
              </div>
            </div>
          </section>
        </div>

        <section className={cardClass}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Lightbulb aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">FUN09</p>
                  <h2 className="font-semibold">Thử thách vui của hai bạn</h2>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#806e70]">Tạo một hoạt động hai người cùng muốn thử, rồi ghi nhận khi hoàn thành. Đây là trò vui tự nguyện, không có hình phạt hay điểm trừ.</p>
              {!profile?.hasCouple && (
                <div className="mt-4 rounded-2xl border border-dashed border-[#dec9c8] bg-[#fffaf7] p-4 text-sm leading-6 text-[#806e70]">
                  Thử thách được lưu trong không gian chung. Hãy ghép đôi để tạo và theo dõi cùng người ấy.
                </div>
              )}
              {profile?.hasCouple && (
                <form className="mt-5 space-y-3" onSubmit={(event) => void createChallenge(event)}>
                  <label className="block text-sm font-medium" htmlFor="challenge-title">Tên thử thách</label>
                  <input className={fieldClass} id="challenge-title" maxLength={120} onChange={(event) => setChallengeTitle(event.target.value)} placeholder="Ví dụ: Đi dạo sau bữa tối" required value={challengeTitle} />
                  <label className="block text-sm font-medium" htmlFor="challenge-description">Mô tả (không bắt buộc)</label>
                  <textarea className={`${fieldClass} min-h-24 resize-y`} id="challenge-description" maxLength={500} onChange={(event) => setChallengeDescription(event.target.value)} placeholder="Thêm một lời nhắc cho hai bạn" value={challengeDescription} />
                  <div className="flex flex-wrap gap-2">
                    <button className={buttonClass} disabled={isCreatingChallenge || !challengeTitle.trim()} type="submit"><Plus aria-hidden="true" size={16} />{isCreatingChallenge ? 'Đang lưu…' : 'Tạo thử thách'}</button>
                    <button
                      className={secondaryButtonClass}
                      onClick={() => {
                        const idea = challengeIdeas[Math.floor(Math.random() * challengeIdeas.length)]
                        if (idea) { setChallengeTitle(idea.title); setChallengeDescription(idea.description) }
                      }}
                      type="button"
                    >
                      <Sparkles aria-hidden="true" size={15} /> Gợi ý nội dung
                    </button>
                  </div>
                </form>
              )}
              {(challengeError || notice) && (
                <p aria-live="polite" className={`mt-4 rounded-xl px-4 py-3 text-sm ${challengeError ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`} role={challengeError ? 'alert' : 'status'}>
                  {challengeError || notice}
                </p>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Thử thách đã lưu</h3>
                  <p className="mt-1 text-sm text-[#806e70]">Chỉ thành viên không gian của hai bạn mới xem và cập nhật được.</p>
                </div>
                {profile?.hasCouple && <span className="shrink-0 whitespace-nowrap rounded-full bg-[#fff4f1] px-3 py-1 text-xs font-semibold text-[#8e3d56]">{challenges.filter((challenge) => challenge.status === 'ACTIVE').length} đang mở</span>}
              </div>
              {!profile?.hasCouple ? (
                <p className="mt-4 rounded-2xl border border-dashed border-[#dec9c8] px-4 py-8 text-center text-sm text-[#806e70]">Chưa có không gian chung để lưu thử thách.</p>
              ) : challenges.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-[#dec9c8] px-4 py-8 text-center text-sm text-[#806e70]">Chưa có thử thách nào. Tạo thử thách đầu tiên hoặc dùng gợi ý.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {challenges.map((challenge) => (
                    <ChallengeCard challenge={challenge} busy={busyChallengeId === challenge.id} key={challenge.id} onStatus={(item, status) => void updateChallenge(item, status)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  )
}
