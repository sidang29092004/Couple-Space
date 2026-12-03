export type ContentVisibility = 'PRIVATE' | 'SHARED'
export type MemoryKind = 'PREFERENCE' | 'NOTE' | 'JOURNAL' | 'WISHLIST'
export type CalendarEventKind =
  | 'ANNIVERSARY'
  | 'MONTHLY_ANNIVERSARY'
  | 'BIRTHDAY'
  | 'HOLIDAY'
  | 'PERSONAL'
  | 'SHARED'

export interface LoveCareCycle {
  id: string
  periodStartDate: string
  periodEndDate: string | null
  createdAt: string
  updatedAt: string
}

export interface MemoryEntry {
  id: string
  kind: MemoryKind
  title: string
  category: string | null
  content: string
  visibility: ContentVisibility
  createdAt: string
  updatedAt: string
  createdBy: { id: string; displayName: string }
}

export interface CalendarEvent {
  id: string
  kind: CalendarEventKind
  title: string
  description: string | null
  location: string | null
  startsAt: string
  endsAt: string | null
  reminderMinutes: number | null
  visibility: ContentVisibility
  createdAt: string
  updatedAt: string
  createdBy: { id: string; displayName: string } | null
  generated?: boolean
}

export interface PhotoSummary {
  id: string
  albumId: string
  uploadedById: string
  filename: string
  mimeType: string
  byteSize: number
  caption: string | null
  takenAt: string | null
  isFavorite: boolean
  createdAt: string
  imageUrl: string
}

export interface AlbumSummary {
  id: string
  name: string
  description: string | null
  visibility: ContentVisibility
  photoCount: number
  createdAt: string
  updatedAt: string
  createdBy: { id: string; displayName: string }
  coverPhoto: PhotoSummary | null
}

export interface DashboardData {
  couple: {
    id: string
    name: string
    relationshipStartDate: string | null
    members: Array<{ id: string; displayName: string }>
  } | null
  daysTogether: number | null
  nextAnniversary: {
    id: string
    title: string
    kind: string
    startsAt: string
    daysUntil: number
    generated: boolean
  } | null
  generatedDates: Array<{
    id: string
    title: string
    kind: string
    startsAt: string
    daysUntil: number
    generated: boolean
  }>
  upcomingEvents: Array<{
    id: string
    title: string
    kind: string
    startsAt: string
    daysUntil: number
    generated: boolean
    reminderDue?: boolean
  }>
  featuredPhotos: Array<{
    id: string
    albumId: string
    caption: string | null
    createdAt: string
    imageUrl: string
  }>
}
