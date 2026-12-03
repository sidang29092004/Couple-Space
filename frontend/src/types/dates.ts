export type DatePlaceCategory =
  'CAFE' | 'RESTAURANT' | 'ENTERTAINMENT' | 'CINEMA' | 'TRAVEL' | 'OTHER'

export type DatePlanStatus = 'PLANNED' | 'COMPLETED' | 'CANCELLED'

export interface DatePlaceReview {
  id: string
  rating: number
  comment: string | null
  updatedAt: string
  createdBy: { id: string; displayName: string }
}

export interface DatePlace {
  id: string
  name: string
  category: DatePlaceCategory
  area: string
  address: string | null
  description: string | null
  minBudgetVnd: number | null
  maxBudgetVnd: number | null
  latitude: number | null
  longitude: number | null
  mapUrl: string | null
  distanceKm: number | null
  savedByMe: boolean
  savedCount: number
  completedDateCount: number
  ratingAverage: number | null
  reviewCount: number
  myRating: number | null
  reviews: DatePlaceReview[]
  createdAt: string
  updatedAt: string
  createdBy: { id: string; displayName: string }
  score?: number
  reason?: string
}

export interface DatePlan {
  id: string
  title: string
  scheduledAt: string
  budgetVnd: number | null
  notes: string | null
  status: DatePlanStatus
  completedAt: string | null
  createdAt: string
  updatedAt: string
  createdBy: { id: string; displayName: string }
  place: {
    id: string
    name: string
    category: DatePlaceCategory
    area: string
    latitude: number | null
    longitude: number | null
    mapUrl: string | null
  } | null
}
