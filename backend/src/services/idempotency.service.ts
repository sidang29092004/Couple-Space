import { createHash, createHmac } from 'node:crypto'
import type { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'

export function parseIdempotencyKey(value: string | undefined): string {
  const key = value?.trim().toLowerCase() ?? ''
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      key,
    )
  ) {
    throw new AppError(
      400,
      'IDEMPOTENCY_KEY_REQUIRED',
      'Yêu cầu tạo dữ liệu cần một Idempotency-Key hợp lệ.',
    )
  }
  return key
}

function sortObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortObjectKeys)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([first], [second]) => first.localeCompare(second))
        .map(([key, item]) => [key, sortObjectKeys(item)]),
    )
  }
  return value
}

function hashPayload(payload: unknown, key?: Uint8Array): string {
  const serialized = JSON.stringify(sortObjectKeys(payload)) ?? 'null'
  return key
    ? createHmac('sha256', key).update(serialized).digest('hex')
    : createHash('sha256').update(serialized).digest('hex')
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  )
}

interface IdempotentCreateOptions<TResult extends { id: string }> {
  userId: string
  scope: string
  key: string
  payload: unknown
  requestHashKey?: Uint8Array
  create: (transaction: Prisma.TransactionClient) => Promise<TResult>
  find: (
    transaction: Prisma.TransactionClient,
    resourceId: string,
  ) => Promise<TResult | null>
}

export async function createIdempotently<TResult extends { id: string }>(
  options: IdempotentCreateOptions<TResult>,
): Promise<TResult> {
  const prisma = getPrismaClient()
  const requestHash = hashPayload(options.payload, options.requestHashKey)
  const uniqueWhere = {
    userId_scope_key: {
      userId: options.userId,
      scope: options.scope,
      key: options.key,
    },
  }

  async function resolve(
    transaction: Prisma.TransactionClient,
    resourceId: string,
    storedHash: string,
  ) {
    if (storedHash !== requestHash) {
      throw new AppError(
        409,
        'IDEMPOTENCY_KEY_REUSED',
        'Khóa yêu cầu đã được dùng với nội dung khác.',
      )
    }
    const resource = await options.find(transaction, resourceId)
    if (!resource) {
      throw new AppError(
        410,
        'IDEMPOTENT_RESOURCE_REMOVED',
        'Dữ liệu của yêu cầu trước đã bị xóa.',
      )
    }
    return resource
  }

  try {
    return await prisma.$transaction(async (transaction) => {
      const existing = await transaction.idempotencyRecord.findUnique({
        where: uniqueWhere,
      })
      if (existing)
        return resolve(transaction, existing.resourceId, existing.requestHash)

      const resource = await options.create(transaction)
      await transaction.idempotencyRecord.create({
        data: {
          userId: options.userId,
          scope: options.scope,
          key: options.key,
          requestHash,
          resourceId: resource.id,
        },
      })
      return resource
    })
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error
    const existing = await prisma.idempotencyRecord.findUnique({ where: uniqueWhere })
    if (!existing) throw error
    return prisma.$transaction((transaction) =>
      resolve(transaction, existing.resourceId, existing.requestHash),
    )
  }
}
