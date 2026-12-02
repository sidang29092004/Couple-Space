import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'

export function CoupleRequiredState({ feature }: { feature: string }) {
  return (
    <section className="rounded-[1.75rem] border border-[#f0e5e0] bg-white p-7 sm:p-10">
      <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
        <Heart aria-hidden="true" size={19} />
      </span>
      <h2 className="mt-4 text-xl font-semibold">Tạo không gian trước nhé</h2>
      <p className="mt-2 max-w-lg text-sm leading-6 text-[#806e70]">
        {feature} cần một không gian cặp đôi để kiểm soát người có thể xem từng
        mục.
      </p>
      <Link
        className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#a54763] px-5 py-2.5 text-sm font-semibold text-white"
        to="/dashboard"
      >
        Mở không gian
      </Link>
    </section>
  )
}
