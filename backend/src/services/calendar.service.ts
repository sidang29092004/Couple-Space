import type { CalendarEventKind } from '../generated/prisma/enums.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { createIdempotently } from './idempotency.service.js'
import {
  assertUuid,
  getActiveCouple,
  parseDateTime,
  parseNullableText,
  parseText,
  parseVisibility,
  visibleToUser,
} from './shared-space-access.js'

const eventKinds: CalendarEventKind[] = [
  'ANNIVERSARY',
  'BIRTHDAY',
  'HOLIDAY',
  'PERSONAL',
  'SHARED',
]

function parseKind(
  value: unknown,
  defaultValue: CalendarEventKind = 'SHARED',
): CalendarEventKind {
  if (value === undefined) return defaultValue
  if (typeof value === 'string' && eventKinds.includes(value as CalendarEventKind)) {
    return value as CalendarEventKind
  }
  throw new AppError(400, 'INVALID_EVENT_KIND', 'Loại sự kiện không hợp lệ.')
}

function parseReminder(value: unknown): number | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 10080
  ) {
    throw new AppError(
      400,
      'INVALID_REMINDER',
      'Nhắc lịch phải từ 0 đến 10.080 phút trước sự kiện.',
    )
  }
  return value
}

export class CalendarService {
  async list(userId: string, query: { from?: unknown; to?: unknown }) {
    const coupleId = await getActiveCouple(userId)
    const from = parseDateTime(query.from, 'Ngày bắt đầu')
    const to = parseDateTime(query.to, 'Ngày kết thúc')
    if (from && to && from > to) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'Khoảng thời gian không hợp lệ.')
    }
    return getPrismaClient().calendarEvent.findMany({
      where: {
        coupleId,
        ...visibleToUser(userId),
        ...(from || to
          ? { startsAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
          : {}),
      },
      orderBy: [{ startsAt: 'asc' }],
      take: 200,
      include: { createdBy: { select: { id: true, displayName: true } } },
    })
  }

  async create(userId: string, input: Record<string, unknown>, idempotencyKey: string) {
    const coupleId = await getActiveCouple(userId)
    const kind = parseKind(input.kind)
    const startsAt = parseDateTime(input.startsAt, 'Thời gian bắt đầu', true)!
    const endsAt = parseDateTime(input.endsAt, 'Thời gian kết thúc')
    if (endsAt && endsAt <= startsAt) {
      throw new AppError(
        400,
        'INVALID_EVENT_TIME',
        'Thời gian kết thúc phải sau thời gian bắt đầu.',
      )
    }
    const data = {
      coupleId,
      createdById: userId,
      kind,
      visibility: parseVisibility(input.visibility),
      title: parseText(input.title, 'Tên sự kiện', 120, true)!,
      description: parseText(input.description, 'Mô tả', 2000),
      location: parseText(input.location, 'Địa điểm', 200),
      startsAt,
      endsAt,
      reminderMinutes: parseReminder(input.reminderMinutes) ?? null,
    }
    const include = { createdBy: { select: { id: true, displayName: true } } }
    return createIdempotently({
      userId,
      scope: 'calendar-events:create',
      key: idempotencyKey,
      payload: input,
      create: (transaction) => transaction.calendarEvent.create({ data, include }),
      find: (transaction, id) =>
        transaction.calendarEvent.findFirst({
          where: { id, coupleId, createdById: userId },
          include,
        }),
    })
  }

  async update(userId: string, id: string, input: Record<string, unknown>) {
    assertUuid(id, 'sự kiện')
    const coupleId = await getActiveCouple(userId)
    const event = await getPrismaClient().calendarEvent.findFirst({
      where: { id, coupleId, ...visibleToUser(userId) },
      select: {
        id: true,
        createdById: true,
        visibility: true,
        startsAt: true,
        endsAt: true,
      },
    })
    if (!event)
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Không tìm thấy sự kiện này.')

    const data: {
      kind?: CalendarEventKind
      visibility?: 'PRIVATE' | 'SHARED'
      title?: string
      description?: string | null
      location?: string | null
      startsAt?: Date
      endsAt?: Date | null
      reminderMinutes?: number | null
    } = {}
    if (input.kind !== undefined) data.kind = parseKind(input.kind)
    if (input.title !== undefined)
      data.title = parseText(input.title, 'Tên sự kiện', 120, true)!
    if (input.description !== undefined)
      data.description = parseNullableText(input.description, 'Mô tả', 2000) ?? null
    if (input.location !== undefined)
      data.location = parseNullableText(input.location, 'Địa điểm', 200) ?? null
    if (input.startsAt !== undefined)
      data.startsAt = parseDateTime(input.startsAt, 'Thời gian bắt đầu', true)!
    if (input.endsAt !== undefined)
      data.endsAt = parseDateTime(input.endsAt, 'Thời gian kết thúc')
    if (input.reminderMinutes !== undefined)
      data.reminderMinutes = parseReminder(input.reminderMinutes) ?? null
    if (input.visibility !== undefined) {
      if (event.createdById !== userId && input.visibility !== 'SHARED') {
        throw new AppError(
          403,
          'CANNOT_CHANGE_PRIVACY',
          'Chỉ người tạo mới có thể chuyển sự kiện sang riêng tư.',
        )
      }
      data.visibility = parseVisibility(input.visibility)
    }
    const startsAt = data.startsAt ?? event.startsAt
    const endsAt = data.endsAt === undefined ? event.endsAt : data.endsAt
    if (endsAt && endsAt <= startsAt) {
      throw new AppError(
        400,
        'INVALID_EVENT_TIME',
        'Thời gian kết thúc phải sau thời gian bắt đầu.',
      )
    }
    if (Object.keys(data).length === 0) {
      throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
    }
    return getPrismaClient().calendarEvent.update({
      where: { id: event.id },
      data,
      include: { createdBy: { select: { id: true, displayName: true } } },
    })
  }

  async remove(userId: string, id: string) {
    assertUuid(id, 'sự kiện')
    const coupleId = await getActiveCouple(userId)
    const result = await getPrismaClient().calendarEvent.deleteMany({
      where: { id, coupleId, createdById: userId },
    })
    if (result.count !== 1)
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Không tìm thấy sự kiện của bạn.')
  }
}
