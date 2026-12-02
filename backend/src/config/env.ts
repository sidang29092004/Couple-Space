import 'dotenv/config'
import { randomBytes } from 'node:crypto'

const nodeEnv = process.env.NODE_ENV ?? 'development'
const configuredJwtSecret = process.env.JWT_SECRET?.trim()
const configuredCycleEncryptionKey = process.env.CYCLE_DATA_ENCRYPTION_KEY?.trim()
const hasUsableJwtSecret = Boolean(
  configuredJwtSecret &&
  configuredJwtSecret.length >= 32 &&
  !/^replace[-_]/i.test(configuredJwtSecret),
)

function parseCycleEncryptionKey(value: string | undefined): Buffer {
  if (!value) {
    throw new Error('Set CYCLE_DATA_ENCRYPTION_KEY to a base64-encoded 32-byte key.')
  }

  const key = Buffer.from(value, 'base64')
  if (key.byteLength !== 32 || key.toString('base64') !== value) {
    throw new Error('CYCLE_DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key.')
  }
  return key
}

if (nodeEnv === 'production' && !hasUsableJwtSecret) {
  throw new Error('Set a unique JWT_SECRET with at least 32 characters in production.')
}

function parseDurationSeconds(value: string): number {
  const match = /^(\d+)(s|m|h|d)?$/i.exec(value.trim())
  if (!match)
    throw new Error('JWT_EXPIRES_IN must be a number with optional s, m, h, or d unit.')

  const amount = Number(match[1])
  const multiplier = { s: 1, m: 60, h: 3600, d: 86400 }[
    (match[2] ?? 's').toLowerCase() as 's' | 'm' | 'h' | 'd'
  ]
  const seconds = amount * multiplier
  if (!Number.isSafeInteger(seconds) || seconds < 60 || seconds > 30 * 86400) {
    throw new Error('JWT_EXPIRES_IN must be between one minute and thirty days.')
  }
  return seconds
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? '1d'

export const env = {
  nodeEnv,
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: hasUsableJwtSecret
    ? configuredJwtSecret!
    : randomBytes(32).toString('base64url'),
  jwtExpiresInSeconds: parseDurationSeconds(jwtExpiresIn),
  sessionCookieName: 'couple_space_session',
  cycleDataEncryptionKey: parseCycleEncryptionKey(configuredCycleEncryptionKey),
}
