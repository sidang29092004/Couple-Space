import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto'
import { env } from '../config/env.js'
import { AppError } from './app-error.js'

const version = 1
const ivLength = 12
const authTagLength = 16

export function encryptCycleData(value: string): Uint8Array<ArrayBuffer> {
  const iv = randomBytes(ivLength)
  const cipher = createCipheriv('aes-256-gcm', env.cycleDataEncryptionKey, iv)
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return Uint8Array.from(
    Buffer.concat([Buffer.from([version]), iv, cipher.getAuthTag(), encrypted]),
  )
}

export function encryptCycleDate(value: string): Uint8Array<ArrayBuffer> {
  return encryptCycleData(value)
}

export function cycleIdempotencyHmacKey(): Buffer {
  return createHmac('sha256', env.cycleDataEncryptionKey)
    .update('couple-space:love-care:idempotency:v1')
    .digest()
}

export function cycleDataLookupHash(scope: 'date' | 'month', value: string): Buffer {
  return createHmac('sha256', env.cycleDataEncryptionKey)
    .update(`couple-space:love-care:${scope}:v1:${value}`)
    .digest()
}

export function decryptCycleData(value: Uint8Array): string {
  const encrypted = Buffer.from(value)
  if (encrypted.byteLength < 1 + ivLength + authTagLength || encrypted[0] !== version) {
    throw corruptedCycleDataError()
  }

  const ivStart = 1
  const tagStart = ivStart + ivLength
  const payloadStart = tagStart + authTagLength
  const decipher = createDecipheriv(
    'aes-256-gcm',
    env.cycleDataEncryptionKey,
    encrypted.subarray(ivStart, tagStart),
  )
  decipher.setAuthTag(encrypted.subarray(tagStart, payloadStart))

  try {
    return Buffer.concat([
      decipher.update(encrypted.subarray(payloadStart)),
      decipher.final(),
    ]).toString('utf8')
  } catch {
    throw corruptedCycleDataError()
  }
}

export function decryptCycleDate(value: Uint8Array): string {
  return decryptCycleData(value)
}

function corruptedCycleDataError(): AppError {
  return new AppError(
    500,
    'CYCLE_DATA_UNAVAILABLE',
    'Không thể đọc dữ liệu chu kỳ đã lưu. Vui lòng liên hệ hỗ trợ.',
  )
}
