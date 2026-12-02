export interface UserProfile {
  id: string
  email: string
  displayName: string
  birthDate: string | null
  createdAt: string
}

export interface CoupleMember {
  id: string
  displayName: string
  role: 'OWNER' | 'MEMBER'
  joinedAt: string
}

export interface CoupleOverview {
  id: string
  name: string
  status: 'ACTIVE' | 'ENDED'
  createdAt: string
  relationshipStartDate: string | null
  currentUserRole: 'OWNER' | 'MEMBER'
  members: CoupleMember[]
  pendingInvitation: {
    id: string
    createdAt: string
    expiresAt: string
  } | null
}
