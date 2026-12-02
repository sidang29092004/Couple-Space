import {
  ArrowRight,
  CalendarDays,
  Heart,
  Images,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

const ideas = [
  {
    icon: Images,
    title: 'Lưu giữ kỷ niệm',
    description:
      'Một nơi riêng cho những bức ảnh, video và câu chuyện chỉ hai bạn hiểu.',
  },
  {
    icon: CalendarDays,
    title: 'Cùng nhau lên kế hoạch',
    description:
      'Gom lịch hẹn, ngày đặc biệt và những điều hai bạn muốn làm cùng nhau.',
  },
  {
    icon: Heart,
    title: 'Quan tâm từ điều nhỏ',
    description:
      'Ghi nhớ sở thích, thói quen và những điều quan trọng với người ấy.',
  },
]

function App() {
  const [showPhoto, setShowPhoto] = useState(true)

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf7] text-[#35252a]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-10 sm:py-5">
        <Link
          aria-label="Couple Space - Trang chủ"
          className="group flex shrink-0 items-center gap-2 sm:gap-3"
          to="/"
        >
          <span className="flex size-9 items-center justify-center rounded-2xl bg-[#f7dce2] text-[#a54763] transition group-hover:rotate-[-8deg] sm:size-10">
            <Heart aria-hidden="true" fill="currentColor" size={20} />
          </span>
          <span className="hidden text-base font-semibold tracking-tight min-[375px]:inline sm:text-lg">
            Couple Space
          </span>
        </Link>
        <nav aria-label="Tài khoản" className="flex shrink-0 items-center gap-1 sm:gap-3">
          <Link className="rounded-full px-1.5 py-2 text-xs font-medium text-[#8e3d56] hover:bg-[#fff0ed] sm:px-4 sm:text-sm" to="/login">
            Đăng nhập
          </Link>
          <Link className="inline-flex min-h-10 items-center gap-1 rounded-full bg-[#a54763] px-2.5 py-2 text-xs font-medium text-white transition hover:bg-[#8e3d56] sm:gap-2 sm:px-5 sm:text-sm" to="/register">
            Tạo tài khoản
            <ArrowRight aria-hidden="true" className="hidden sm:block" size={15} />
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pb-16 pt-10 sm:px-10 sm:pb-24 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="relative z-10">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#f8e8e7] px-4 py-2 text-sm font-medium text-[#a54763]">
            <Sparkles aria-hidden="true" size={16} />
            Một không gian được tạo nên từ những điều nhỏ bé
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.12] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
            Một góc nhỏ,
            <br />
            dành riêng cho <span className="text-[#b45570]">hai bạn.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-[#725f63] sm:text-lg">
            Nơi hai người có thể lưu giữ kỷ niệm, nhớ những ngày đặc biệt và
            cùng lên kế hoạch cho những điều còn ở phía trước.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#a54763] px-6 py-3 font-medium text-white shadow-[0_10px_24px_-12px_rgba(165,71,99,0.65)] transition hover:-translate-y-0.5 hover:bg-[#8e3d56] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a54763]"
              to="/register"
            >
              Bắt đầu không gian riêng
              <ArrowRight aria-hidden="true" size={17} />
            </Link>
            <span className="text-sm text-[#8d777b]">
              Mời người ấy tham gia sau
            </span>
          </div>
        </div>

        <div
          aria-label="Minh họa một không gian riêng dành cho hai người"
          className="relative mx-auto w-full max-w-md py-8"
        >
          <div className="absolute inset-7 rounded-[2.5rem] bg-[#f5dfdd] rotate-[-7deg]" />
          <div className="relative rounded-[2.5rem] border border-white/80 bg-[#f7ebe4] p-5 shadow-[0_24px_70px_-38px_rgba(94,53,64,0.4)] sm:p-7">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#8c626b]">
                Không gian của hai bạn
              </span>
              <span className="flex size-9 items-center justify-center rounded-full bg-white/80 text-[#b45570]">
                <Heart aria-hidden="true" fill="currentColor" size={17} />
              </span>
            </div>
            <div className="relative my-7 aspect-[2/1] overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#f2d7d8] via-[#f8e9dd] to-[#e9dce8]">
              {showPhoto ? (
                <img
                  alt="Hai bạn chụp ảnh cùng nhau"
                  className="absolute inset-0 size-full object-cover object-[center_38%]"
                  onError={() => setShowPhoto(false)}
                  src="/images/couple-photo.jpg"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex size-28 items-center justify-center rounded-full border border-white/70 bg-white/35 text-[#a54763] shadow-inner">
                    <Heart
                      aria-hidden="true"
                      fill="currentColor"
                      size={43}
                      strokeWidth={1.4}
                    />
                  </div>
                </div>
              )}
            </div>
            <p className="font-serif text-2xl text-[#563b43]">
              Chuyện của chúng mình
            </p>
            <p className="mt-2 text-sm leading-6 text-[#846d70]">
              Kỷ niệm, dự định và những điều giản dị làm nên câu chuyện riêng.
            </p>
            <div className="mt-6 flex gap-2" aria-hidden="true">
              <span className="h-1.5 w-10 rounded-full bg-[#b45570]" />
              <span className="h-1.5 w-5 rounded-full bg-[#e7c7c7]" />
              <span className="h-1.5 w-5 rounded-full bg-[#e7c7c7]" />
            </div>
          </div>
          <span className="absolute -right-2 top-2 flex size-14 items-center justify-center rounded-2xl bg-white text-[#b45570] shadow-lg shadow-[#704957]/10 sm:-right-5">
            <Sparkles aria-hidden="true" size={22} />
          </span>
        </div>
      </section>

      <section className="border-y border-[#f0e5e0] bg-white/70">
        <div className="mx-auto w-full max-w-6xl px-6 py-14 sm:px-10 sm:py-16">
          <div className="mb-8 max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a54763]">
              Dành cho hai người
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Những điều mình muốn cùng nhau gìn giữ
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {ideas.map(({ icon: Icon, title, description }) => (
              <article
                className="rounded-3xl border border-[#f0e5e0] bg-[#fffdfb] p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#704957]/5"
                key={title}
              >
                <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                  <Icon aria-hidden="true" size={21} />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#806e70]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-7 text-sm text-[#8d777b] sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <span>Couple Space · Một góc nhỏ của riêng hai bạn</span>
        <span>Đang xây dựng từng bước, cùng sự tôn trọng và riêng tư.</span>
      </footer>
    </main>
  )
}

export default App
