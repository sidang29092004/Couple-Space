import {
  BarChart3,
  BookHeart,
  CalendarDays,
  Coins,
  HeartHandshake,
  Home,
  Images,
  ListChecks,
  MapPin,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  shortLabel?: string
  ariaLabel?: string
  icon: LucideIcon
  keywords: string[]
}

export interface NavGroup {
  id: string
  title: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'daily',
    title: 'Hằng ngày',
    items: [
      {
        to: '/dashboard',
        label: 'Không gian',
        shortLabel: 'Nhà',
        ariaLabel: 'Không gian',
        icon: Home,
        keywords: ['trang chu', 'tong quan', 'dashboard', 'home', 'nha'],
      },
      {
        to: '/calendar',
        label: 'Lịch chung',
        shortLabel: 'Lịch',
        ariaLabel: 'Lịch chung',
        icon: CalendarDays,
        keywords: ['lich', 'su kien', 'ky niem', 'nhac lich', 'calendar'],
      },
      {
        to: '/memories',
        label: 'Ghi nhớ',
        shortLabel: 'Ghi nhớ',
        ariaLabel: 'Ghi nhớ',
        icon: BookHeart,
        keywords: ['nhat ky', 'so thich', 'wishlist', 'yeu thich', 'memory'],
      },
    ],
  },
  {
    id: 'moments',
    title: 'Kỷ niệm & Hẹn hò',
    items: [
      {
        to: '/albums',
        label: 'Album',
        shortLabel: 'Album',
        ariaLabel: 'Album ảnh',
        icon: Images,
        keywords: ['anh', 'hinh anh', 'kho anh', 'photo', 'album'],
      },
      {
        to: '/dates',
        label: 'Hẹn hò',
        ariaLabel: 'Hẹn hò',
        icon: MapPin,
        keywords: ['dia diem', 'di choi', 'quan an', 'hen ho', 'date'],
      },
      {
        to: '/bucket-list',
        label: 'Mục tiêu',
        ariaLabel: 'Mục tiêu chung',
        icon: ListChecks,
        keywords: ['bucket list', 'uoc mo', 'thu thach', 'muc tieu'],
      },
    ],
  },
  {
    id: 'care',
    title: 'Tài chính & Chăm sóc',
    items: [
      {
        to: '/funds',
        label: 'Quỹ chung',
        ariaLabel: 'Quỹ chung',
        icon: Coins,
        keywords: ['tai chinh', 'thu chi', 'quy', 'tien', 'fund'],
      },
      {
        to: '/love-care',
        label: 'Love Care',
        ariaLabel: 'Love Care',
        icon: HeartHandshake,
        keywords: ['chu ky', 'suc khoe', 'cham soc', 'love care'],
      },
      {
        to: '/fun',
        label: 'Vui chơi',
        ariaLabel: 'Góc giải trí',
        icon: Sparkles,
        keywords: ['cung hoang dao', 'tarot', 'quiz', 'giai tri', 'fun'],
      },
      {
        to: '/statistics',
        label: 'Thống kê',
        ariaLabel: 'Thống kê',
        icon: BarChart3,
        keywords: ['bao cao', 'hanh trinh', 'thong ke', 'statistics'],
      },
    ],
  },
]

const PRIMARY_MOBILE_PATHS = ['/dashboard', '/calendar', '/memories', '/albums']

export const MOBILE_PRIMARY_ITEMS: NavItem[] = PRIMARY_MOBILE_PATHS.map(
  (path) => {
    const found = NAV_GROUPS.flatMap((group) => group.items).find(
      (item) => item.to === path,
    )
    if (!found) {
      throw new Error(`Missing navigation item for ${path}`)
    }
    return found
  },
)

export function isSecondaryRoute(pathname: string): boolean {
  const secondaryPaths = NAV_GROUPS.flatMap((group) => group.items)
    .map((item) => item.to)
    .filter((path) => !PRIMARY_MOBILE_PATHS.includes(path))
  return (
    secondaryPaths.some((path) => pathname.startsWith(path)) ||
    pathname.startsWith('/profile')
  )
}

export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export function filterNavGroups(groups: NavGroup[], query: string): NavGroup[] {
  const normalizedQuery = normalizeSearchText(query)
  if (!normalizedQuery) return groups

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const label = normalizeSearchText(item.label)
        if (label.includes(normalizedQuery)) return true
        return item.keywords.some((keyword) =>
          normalizeSearchText(keyword).includes(normalizedQuery),
        )
      }),
    }))
    .filter((group) => group.items.length > 0)
}
