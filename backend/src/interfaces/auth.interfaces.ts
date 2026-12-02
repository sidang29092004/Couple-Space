export interface SafeUser {
  id: string
  email: string
  displayName: string
  birthDate: string | null
  createdAt: string
}

export interface AuthSessionClaims {
  userId: string
  sessionId: string
}
