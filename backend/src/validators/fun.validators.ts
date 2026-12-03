import type { FunChallengeStatus } from '../generated/prisma/enums.js'
import { AppError } from '../utils/app-error.js'
import { assertUuid, parseText } from '../services/shared-space-access.js'

const challengeStatuses: FunChallengeStatus[] = [
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
]

function objectInput(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_REQUEST', 'Dữ liệu gửi lên không hợp lệ.')
  }
  return value as Record<string, unknown>
}

export interface CreateFunChallengeInput {
  title: string
  description: string | null
}

export function parseCreateFunChallenge(value: unknown): CreateFunChallengeInput {
  const body = objectInput(value)
  return {
    title: parseText(body.title, 'Tên thử thách', 120, true)!,
    description: parseText(body.description, 'Mô tả', 500),
  }
}

export function parseFunChallengeId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'thử thách')
}

export function parseFunChallengeStatus(value: unknown): FunChallengeStatus {
  const body = objectInput(value)
  if (
    typeof body.status === 'string' &&
    challengeStatuses.includes(body.status as FunChallengeStatus)
  ) {
    return body.status as FunChallengeStatus
  }
  throw new AppError(400, 'INVALID_CHALLENGE_STATUS', 'Trạng thái thử thách không hợp lệ.')
}
