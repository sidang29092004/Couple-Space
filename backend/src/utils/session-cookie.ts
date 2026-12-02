import type { Request, Response } from 'express'
import { env } from '../config/env.js'

const cookieName = env.sessionCookieName

function cookieAttributes(maxAgeSeconds: number): string {
  const attributes = [
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ]

  if (env.nodeEnv === 'production') attributes.push('Secure')
  return attributes.join('; ')
}

export function readSessionCookie(request: Request): string | null {
  const cookies = request.headers.cookie?.split(';') ?? []
  const entry = cookies.find((cookie) => cookie.trim().startsWith(`${cookieName}=`))
  if (!entry) return null

  const value = entry.trim().slice(cookieName.length + 1)
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

export function setSessionCookie(response: Response, token: string): void {
  response.setHeader(
    'Set-Cookie',
    `${cookieName}=${encodeURIComponent(token)}; ${cookieAttributes(env.jwtExpiresInSeconds)}`,
  )
}

export function clearSessionCookie(response: Response): void {
  response.setHeader('Set-Cookie', `${cookieName}=; ${cookieAttributes(0)}`)
}
