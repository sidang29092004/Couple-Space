export type FunChallengeStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED'

export interface FunMember {
  id: string
  displayName: string
}

export interface FunProfile {
  user: FunMember & { birthDate: string | null }
  hasCouple: boolean
  partner: (FunMember & { birthdayShared: boolean; birthDate: string | null }) | null
}

export interface FunChallenge {
  id: string
  title: string
  description: string | null
  status: FunChallengeStatus
  createdAt: string
  completedAt: string | null
  createdBy: FunMember
  completedBy: FunMember | null
}
