import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { apiClient } from '../services/api-client'
import type { UserProfile } from '../types/auth'
import { AuthContext } from './auth-context'
import type { AuthContextValue } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ user: UserProfile }>('/auth/me')
      .then(({ data }) => {
        if (mounted) setUser(data.user)
      })
      .catch((error: unknown) => {
        if (mounted && axios.isAxiosError(error) && error.response?.status === 401) {
          setUser(null)
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      signIn: async ({ email, password }) => {
        const { data } = await apiClient.post<{ user: UserProfile }>('/auth/login', {
          email,
          password,
        })
        setUser(data.user)
      },
      register: async (input) => {
        const { data } = await apiClient.post<{ user: UserProfile }>('/auth/register', input)
        setUser(data.user)
      },
      signOut: async () => {
        try {
          await apiClient.post('/auth/logout')
        } catch {
          // Clear local UI state even if the session has already expired.
        } finally {
          setUser(null)
        }
      },
      updateUser: setUser,
    }),
    [isLoading, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
