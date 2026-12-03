export type BucketCategory =
  'TRAVEL' | 'FOOD' | 'LEARNING' | 'EXPERIENCE' | 'OTHER'
export type BucketItemStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED'
export type BucketChallengeStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED'

export interface BucketMember {
  id: string
  displayName: string
}

export interface BucketEvidence {
  id: string
  filename: string
  mimeType: string
  byteSize: number
  caption: string | null
  createdAt: string
  uploadedBy: BucketMember
  imageUrl: string
}

export interface BucketItem {
  id: string
  title: string
  description: string | null
  category: BucketCategory
  status: BucketItemStatus
  completedAt: string | null
  createdAt: string
  updatedAt: string
  createdBy: BucketMember
  completedBy: BucketMember | null
  evidence: BucketEvidence[]
}

export interface BucketChallenge {
  id: string
  title: string
  durationDays: 7 | 30
  targetCompletions: number
  startsOn: string
  endsOn: string
  status: BucketChallengeStatus
  completedCount: number
  progressPercent: number
  goalReached: boolean
  daysRemaining: number
  createdAt: string
  createdBy: BucketMember
}

export interface BucketListResponse {
  bucketList: {
    id: string
    name: string
    description: string | null
    createdAt: string
    updatedAt: string
    createdBy: BucketMember
  } | null
  items: BucketItem[]
  statistics: null | {
    totalCount: number
    activeCount: number
    completedCount: number
    completionPercent: number
    categories: Array<{ category: BucketCategory; count: number }>
    badges: Array<{
      code: string
      milestone: number
      title: string
      description: string
      awardedAt: string
    }>
    nextBadge: {
      code: string
      milestone: number
      title: string
      description: string
    } | null
  }
  challenges: BucketChallenge[]
  currentUserId: string
}
