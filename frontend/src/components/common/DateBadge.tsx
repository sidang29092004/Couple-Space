interface DateBadgeProps {
  date: string | Date
  size?: 'sm' | 'md'
}

export function DateBadge({ date, size = 'sm' }: DateBadgeProps) {
  const value = date instanceof Date ? date : new Date(date)
  const monthLabel = `Thg ${value.getMonth() + 1}`
  const dayNumber = value.getDate()

  if (size === 'md') {
    return (
      <div className="flex size-14 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl bg-[#f8e8e7] px-1 text-center text-[#a54763]">
        <span className="whitespace-nowrap text-[11px] font-semibold uppercase leading-none">
          {monthLabel}
        </span>
        <span className="text-xl font-semibold leading-none tabular-nums">
          {dayNumber}
        </span>
      </div>
    )
  }

  return (
    <span className="flex h-11 min-w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#f8e8e7] px-1.5 text-center text-[#9b405d]">
      <span className="whitespace-nowrap text-[10px] font-semibold uppercase leading-none">
        {monthLabel}
      </span>
      <span className="text-sm font-semibold leading-none tabular-nums">
        {dayNumber}
      </span>
    </span>
  )
}
