import type { MemoryKind } from '../generated/prisma/enums.js'
import type { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { createIdempotently } from './idempotency.service.js'
import {
  assertUuid,
  getActiveCouple,
  parseNullableText,
  parseText,
  parseVisibility,
  visibleToUser,
} from './shared-space-access.js'

const memoryKinds: MemoryKind[] = ['PREFERENCE', 'NOTE', 'JOURNAL', 'WISHLIST']

function parseKind(value: unknown, defaultValue: MemoryKind = 'NOTE'): MemoryKind {
  if (value === undefined) return defaultValue
  if (typeof value === 'string' && memoryKinds.includes(value as MemoryKind)) {
    return value as MemoryKind
  }
  throw new AppError(400, 'INVALID_MEMORY_KIND', 'Loại ghi nhớ không hợp lệ.')
}

export class MemoriesService {
  async list(
    userId: string,
    filters: { kind?: unknown; search?: unknown; authorId?: unknown; category?: unknown } = {},
  ) {
    const coupleId = await getActiveCouple(userId)
    const kind = filters.kind === undefined ? undefined : parseKind(filters.kind)
    const search = parseText(filters.search, 'Từ khóa', 120)
    const category = parseText(filters.category, 'Danh mục', 40)
    const authorId = filters.authorId === undefined || filters.authorId === ''
      ? undefined
      : assertUuid(typeof filters.authorId === 'string' ? filters.authorId : '', 'thành viên')
    const conditions: Prisma.MemoryEntryWhereInput[] = [visibleToUser(userId)]
    if (search) {
      conditions.push({
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { content: { contains: search, mode: 'insensitive' } },
        ],
      })
    }
    if (category) conditions.push({ category: { contains: category, mode: 'insensitive' } })
    if (authorId) conditions.push({ createdById: authorId })
    return getPrismaClient().memoryEntry.findMany({
      where: {
        coupleId,
        AND: conditions,
        ...(kind ? { kind } : {}),
      },
      orderBy: [{ updatedAt: 'desc' }],
      include: { createdBy: { select: { id: true, displayName: true } } },
    })
  }

  async create(userId: string, input: Record<string, unknown>, idempotencyKey: string) {
    const coupleId = await getActiveCouple(userId)
    const title = parseText(input.title, 'Tiêu đề', 120, true)!
    const content = parseText(input.content, 'Nội dung', 5000, true)!
    const category = parseText(input.category, 'Danh mục', 40)
    const data = {
      coupleId,
      createdById: userId,
      kind: parseKind(input.kind),
      title,
      content,
      category,
      visibility: parseVisibility(input.visibility),
    }
    const include = { createdBy: { select: { id: true, displayName: true } } }
    return createIdempotently({
      userId,
      scope: 'memories:create',
      key: idempotencyKey,
      payload: input,
      create: (transaction) => transaction.memoryEntry.create({ data, include }),
      find: (transaction, id) =>
        transaction.memoryEntry.findFirst({
          where: { id, coupleId, createdById: userId },
          include,
        }),
    })
  }

  async update(userId: string, id: string, input: Record<string, unknown>) {
    assertUuid(id, 'ghi nhớ')
    const coupleId = await getActiveCouple(userId)
    const entry = await getPrismaClient().memoryEntry.findFirst({
      where: { id, coupleId, ...visibleToUser(userId) },
      select: { id: true, createdById: true, visibility: true },
    })
    if (!entry)
      throw new AppError(404, 'MEMORY_NOT_FOUND', 'Không tìm thấy ghi nhớ này.')

    const data: {
      kind?: MemoryKind
      title?: string
      content?: string
      category?: string | null
      visibility?: 'PRIVATE' | 'SHARED'
    } = {}
    if (input.kind !== undefined) data.kind = parseKind(input.kind)
    if (input.title !== undefined)
      data.title = parseText(input.title, 'Tiêu đề', 120, true)!
    if (input.content !== undefined)
      data.content = parseText(input.content, 'Nội dung', 5000, true)!
    if (input.category !== undefined)
      data.category = parseNullableText(input.category, 'Danh mục', 40) ?? null
    if (input.visibility !== undefined) {
      if (entry.createdById !== userId && input.visibility !== 'SHARED') {
        throw new AppError(
          403,
          'CANNOT_CHANGE_PRIVACY',
          'Chỉ người tạo mới có thể chuyển ghi nhớ sang riêng tư.',
        )
      }
      data.visibility = parseVisibility(input.visibility)
    }
    if (Object.keys(data).length === 0) {
      throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
    }

    return getPrismaClient().memoryEntry.update({
      where: { id: entry.id },
      data,
      include: { createdBy: { select: { id: true, displayName: true } } },
    })
  }

  async remove(userId: string, id: string) {
    assertUuid(id, 'ghi nhớ')
    const coupleId = await getActiveCouple(userId)
    const result = await getPrismaClient().memoryEntry.deleteMany({
      where: { id, coupleId, createdById: userId },
    })
    if (result.count !== 1)
      throw new AppError(404, 'MEMORY_NOT_FOUND', 'Không tìm thấy ghi nhớ của bạn.')
  }
}
