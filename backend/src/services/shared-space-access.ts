import type { ContentVisibility } from '../generated/prisma/enums.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'

export async function getActiveCouple(userId: string) {
  const membership = await getPrismaClient().coupleMember.findFirst({
    where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
    select: { coupleId: true },
  })

  if (!membership) {
    throw new AppError(
      409,
      'COUPLE_REQUIRED',
      'Hãy tạo hoặc tham gia không gian cặp đôi trước.',
    )
  }

  return membership.coupleId
}

export function visibleToUser(userId: string): {
  OR: [{ visibility: ContentVisibility }, { createdById: string }]
} {
  return { OR: [{ visibility: 'SHARED' }, { createdById: userId }] }
}

export function assertUuid(value: string, label = 'mục dữ liệu'): string {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    throw new AppError(404, 'RESOURCE_NOT_FOUND', `Không tìm thấy ${label}.`)
  }
  return value
}

export function parseText(
  value: unknown,
  field: string,
  maxLength: number,
  required = false,
): string | null {
  if (value === undefined || value === null) {
    if (required)
      throw new AppError(400, 'INVALID_INPUT', `${field} là thông tin bắt buộc.`)
    return null
  }
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_INPUT', `${field} không hợp lệ.`)
  }
  const text = value.trim()
  if (required && !text)
    throw new AppError(400, 'INVALID_INPUT', `${field} là thông tin bắt buộc.`)
  if (text.length > maxLength) {
    throw new AppError(400, 'INVALID_INPUT', `${field} tối đa ${maxLength} ký tự.`)
  }
  return text || null
}

export function parseVisibility(value: unknown): ContentVisibility {
  if (value === undefined) return 'PRIVATE'
  if (value !== 'PRIVATE' && value !== 'SHARED') {
    throw new AppError(400, 'INVALID_VISIBILITY', 'Quyền riêng tư không hợp lệ.')
  }
  return value
}

export function parseDateOnly(value: unknown, field: string): Date | null {
  if (value === null || value === '') return null
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(400, 'INVALID_DATE', `${field} phải theo định dạng YYYY-MM-DD.`)
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(400, 'INVALID_DATE', `${field} không hợp lệ.`)
  }
  return date
}

export function parseDateTime(
  value: unknown,
  field: string,
  required = false,
): Date | null {
  if (value === undefined || value === null || value === '') {
    if (required)
      throw new AppError(400, 'INVALID_DATE', `${field} là thông tin bắt buộc.`)
    return null
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    throw new AppError(400, 'INVALID_DATE', `${field} không hợp lệ.`)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, 'INVALID_DATE', `${field} không hợp lệ.`)
  }
  return date
}

export function parseNullableText(
  value: unknown,
  field: string,
  maxLength: number,
): string | null | undefined {
  if (value === undefined) return undefined
  return parseText(value, field, maxLength)
}
