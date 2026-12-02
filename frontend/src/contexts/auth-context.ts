import { createContext } from 'react'
import type { UserProfile } from '../types/auth'

interface Credentials {
  email: string
  password: string
}

export interface RegistrationInput extends Credentials {
  displayName: string
  birthDate?: string
}

export interface AuthContextValue {
  user: UserProfile | null
  isLoading: boolean
  signIn: (input: Credentials) => Promise<void>
  register: (input: RegistrationInput) => Promise<void>
  signOut: () => Promise<void>
  updateUser: (user: UserProfile) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
