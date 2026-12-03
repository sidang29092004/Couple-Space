import type {
  BucketCategory,
  BucketChallengeStatus,
  BucketItemStatus,
} from '../generated/prisma/enums.js'
import { AppError } from '../utils/app-error.js'
import {
  assertUuid,
  parseDateOnly,
  parseText,
} from '../services/shared-space-access.js'

const categories: BucketCategory[] = [
  'TRAVEL',
  'FOOD',
  'LEARNING',
  'EXPERIENCE',
  'OTHER',
]
const itemStatuses: BucketItemStatus[] = ['ACTIVE', 'COMPLETED']
const filterStatuses: BucketItemStatus[] = ['ACTIVE', 'COMPLETED', 'ARCHIVED']
const challengeStatuses: BucketChallengeStatus[] = ['ACTIVE', 'COMPLETED', 'CANCELLED']

export interface CreateBucketListInput {
  name: string
  description: string | null
}

export interface UpdateBucketListInput {
  name?: string
  description?: string | null
}

export interface CreateBucketItemInput {
  title: string
  description: string | null
  category: BucketCategory
}

export interface UpdateBucketItemInput {
  title?: string
  description?: string | null
  category?: BucketCategory
  status?: BucketItemStatus
}

export interface BucketItemFilters {
  category?: BucketCategory
  status?: BucketItemStatus
  search?: string
}

export interface AddBucketEvidenceInput {
  filename: string
  mimeType: string
  contentBase64: string
  caption: string | null
}

export interface CreateBucketChallengeInput {
  title: string
  durationDays: 7 | 30
  targetCompletions: number
  startsOn: Date
}

function objectInput(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_REQUEST', 'Dữ liệu gửi lên không hợp lệ.')
  }
  return value as Record<string, unknown>
}

function parseCategory(value: unknown): BucketCategory {
  if (typeof value === 'string' && categories.includes(value as BucketCategory)) {
    return value as BucketCategory
  }
  throw new AppError(400, 'INVALID_BUCKET_CATEGORY', 'Danh mục mục tiêu không hợp lệ.')
}

function parseItemStatus(value: unknown): BucketItemStatus {
  if (typeof value === 'string' && itemStatuses.includes(value as BucketItemStatus)) {
    return value as BucketItemStatus
  }
  throw new AppError(400, 'INVALID_BUCKET_STATUS', 'Trạng thái mục tiêu không hợp lệ.')
}

function parseChallengeStatus(value: unknown): BucketChallengeStatus {
  if (
    typeof value === 'string' &&
    challengeStatuses.includes(value as BucketChallengeStatus)
  ) {
    return value as BucketChallengeStatus
  }
  throw new AppError(
    400,
    'INVALID_CHALLENGE_STATUS',
    'Trạng thái thử thách không hợp lệ.',
  )
}

function parseInteger(
  value: unknown,
  field: string,
  minimum: number,
  maximum: number,
): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new AppError(
      400,
      'INVALID_INPUT',
      `${field} phải từ ${minimum} đến ${maximum}.`,
    )
  }
  return value
}

export function parseBucketListId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'danh sách')
}

export function parseBucketItemId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'mục tiêu')
}

export function parseBucketEvidenceId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'ảnh minh chứng')
}

export function parseBucketChallengeId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'thử thách')
}

export function parseCreateBucketList(value: unknown): CreateBucketListInput {
  const body = objectInput(value)
  return {
    name: parseText(body.name, 'Tên danh sách', 100, true)!,
    description: parseText(body.description, 'Mô tả danh sách', 500),
  }
}

export function parseUpdateBucketList(value: unknown): UpdateBucketListInput {
  const body = objectInput(value)
  const input: UpdateBucketListInput = {}
  if (body.name !== undefined)
    input.name = parseText(body.name, 'Tên danh sách', 100, true)!
  if (body.description !== undefined)
    input.description = parseText(body.description, 'Mô tả danh sách', 500)
  if (Object.keys(input).length === 0)
    throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
  return input
}

export function parseCreateBucketItem(value: unknown): CreateBucketItemInput {
  const body = objectInput(value)
  return {
    title: parseText(body.title, 'Tên mục tiêu', 120, true)!,
    description: parseText(body.description, 'Mô tả mục tiêu', 1000),
    category: parseCategory(body.category),
  }
}

export function parseUpdateBucketItem(value: unknown): UpdateBucketItemInput {
  const body = objectInput(value)
  const input: UpdateBucketItemInput = {}
  if (body.title !== undefined)
    input.title = parseText(body.title, 'Tên mục tiêu', 120, true)!
  if (body.description !== undefined)
    input.description = parseText(body.description, 'Mô tả mục tiêu', 1000)
  if (body.category !== undefined) input.category = parseCategory(body.category)
  if (body.status !== undefined) input.status = parseItemStatus(body.status)
  if (Object.keys(input).length === 0)
    throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
  return input
}

export function parseBucketItemFilters(value: unknown): BucketItemFilters {
  const query = objectInput(value)
  const result: BucketItemFilters = {}
  if (query.category !== undefined) result.category = parseCategory(query.category)
  if (
    query.status !== undefined &&
    typeof query.status === 'string' &&
    filterStatuses.includes(query.status as BucketItemStatus)
  ) {
    result.status = query.status as BucketItemStatus
  } else if (query.status !== undefined) {
    throw new AppError(
      400,
      'INVALID_BUCKET_STATUS',
      'Trạng thái mục tiêu không hợp lệ.',
    )
  }
  if (query.search !== undefined)
    result.search = parseText(query.search, 'Từ khóa', 80) ?? ''
  return result
}

export function parseAddBucketEvidence(value: unknown): AddBucketEvidenceInput {
  const body = objectInput(value)
  if (typeof body.contentBase64 !== 'string') {
    throw new AppError(400, 'INVALID_IMAGE', 'Hãy chọn một tệp ảnh hợp lệ.')
  }
  if (typeof body.mimeType !== 'string') {
    throw new AppError(400, 'INVALID_IMAGE', 'Hãy chọn một tệp ảnh hợp lệ.')
  }
  return {
    filename: parseText(body.filename, 'Tên tệp', 255) ?? 'anh',
    mimeType: body.mimeType,
    contentBase64: body.contentBase64,
    caption: parseText(body.caption, 'Chú thích', 300),
  }
}

export function parseCreateBucketChallenge(value: unknown): CreateBucketChallengeInput {
  const body = objectInput(value)
  if (body.durationDays !== 7 && body.durationDays !== 30) {
    throw new AppError(
      400,
      'INVALID_CHALLENGE_DURATION',
      'Thử thách chỉ kéo dài 7 hoặc 30 ngày.',
    )
  }
  const startsOn = parseDateOnly(body.startsOn, 'Ngày bắt đầu')
  if (!startsOn)
    throw new AppError(400, 'INVALID_DATE', 'Ngày bắt đầu là thông tin bắt buộc.')
  return {
    title: parseText(body.title, 'Tên thử thách', 120, true)!,
    durationDays: body.durationDays,
    targetCompletions:
      body.targetCompletions === undefined
        ? 1
        : parseInteger(body.targetCompletions, 'Số mục tiêu thử hoàn thành', 1, 30),
    startsOn,
  }
}

export function parseBucketChallengeStatus(value: unknown): BucketChallengeStatus {
  return parseChallengeStatus(value)
}
