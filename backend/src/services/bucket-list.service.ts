import type {
  BucketCategory,
  BucketChallengeStatus,
  BucketItemStatus,
} from '../generated/prisma/enums.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { cleanImageFilename, decodeImage, maxImageBytes } from '../utils/image-data.js'
import { createIdempotently } from './idempotency.service.js'
import { getActiveCouple } from './shared-space-access.js'
import type {
  AddBucketEvidenceInput,
  BucketItemFilters,
  CreateBucketChallengeInput,
  CreateBucketItemInput,
  CreateBucketListInput,
  UpdateBucketItemInput,
  UpdateBucketListInput,
} from '../validators/bucket-list.validators.js'

const badgeMilestones = [
  {
    code: 'FIRST_5',
    milestone: 5,
    title: '5 điều đã cùng làm',
    description: 'Hai bạn đã hoàn thành 5 mục tiêu.',
  },
  {
    code: 'FIRST_10',
    milestone: 10,
    title: '10 kỷ niệm mới',
    description: 'Hai bạn đã hoàn thành 10 mục tiêu.',
  },
  {
    code: 'FIRST_25',
    milestone: 25,
    title: '25 trải nghiệm',
    description: 'Hai bạn đã hoàn thành 25 mục tiêu.',
  },
  {
    code: 'FIRST_50',
    milestone: 50,
    title: '50 điều đáng nhớ',
    description: 'Hai bạn đã hoàn thành 50 mục tiêu.',
  },
] as const

const itemInclude = {
  createdBy: { select: { id: true, displayName: true } },
  completedBy: { select: { id: true, displayName: true } },
  evidence: {
    orderBy: { createdAt: 'desc' as const },
    select: {
      id: true,
      uploadedBy: { select: { id: true, displayName: true } },
      filename: true,
      mimeType: true,
      byteSize: true,
      caption: true,
      createdAt: true,
    },
  },
} as const

const evidenceSelect = {
  id: true,
  uploadedBy: { select: { id: true, displayName: true } },
  filename: true,
  mimeType: true,
  byteSize: true,
  caption: true,
  createdAt: true,
} as const

type BucketEvidenceSummary = {
  id: string
  uploadedBy: { id: string; displayName: string }
  filename: string
  mimeType: string
  byteSize: number
  caption: string | null
  createdAt: Date
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10)
}

function dateAfterDays(date: Date, days: number): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days),
  )
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  )
}

function mapEvidence(
  itemId: string,
  evidence: {
    id: string
    uploadedBy: { id: string; displayName: string }
    filename: string
    mimeType: string
    byteSize: number
    caption: string | null
    createdAt: Date
  },
) {
  return {
    id: evidence.id,
    filename: evidence.filename,
    mimeType: evidence.mimeType,
    byteSize: evidence.byteSize,
    caption: evidence.caption,
    createdAt: evidence.createdAt.toISOString(),
    uploadedBy: evidence.uploadedBy,
    imageUrl: `/api/v1/bucket-list/items/${itemId}/evidence/${evidence.id}/content`,
  }
}

export class BucketListService {
  private async getList(coupleId: string) {
    const list = await getPrismaClient().bucketList.findUnique({ where: { coupleId } })
    if (!list)
      throw new AppError(
        404,
        'BUCKET_LIST_NOT_FOUND',
        'Chưa có danh sách việc muốn làm.',
      )
    return list
  }

  private async mapList(
    userId: string,
    coupleId: string,
    listId: string,
    filters: BucketItemFilters = {},
  ) {
    const prisma = getPrismaClient()
    const list = await prisma.bucketList.findFirstOrThrow({
      where: { id: listId, coupleId },
      include: {
        createdBy: { select: { id: true, displayName: true } },
        items: {
          where: {
            status: filters.status ?? { not: 'ARCHIVED' },
            ...(filters.category ? { category: filters.category } : {}),
            ...(filters.status ? { status: filters.status } : {}),
            ...(filters.search
              ? {
                  OR: [
                    {
                      title: { contains: filters.search, mode: 'insensitive' as const },
                    },
                    {
                      description: {
                        contains: filters.search,
                        mode: 'insensitive' as const,
                      },
                    },
                  ],
                }
              : {}),
          },
          orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
          include: itemInclude,
        },
        challenges: {
          orderBy: [{ status: 'asc' }, { startsOn: 'desc' }],
          include: { createdBy: { select: { id: true, displayName: true } } },
        },
        badges: { orderBy: { awardedAt: 'desc' } },
      },
    })
    const [activeCount, completedCount, categoryCounts] = await Promise.all([
      prisma.bucketItem.count({ where: { listId, status: 'ACTIVE' } }),
      prisma.bucketItem.count({ where: { listId, status: 'COMPLETED' } }),
      prisma.bucketItem.groupBy({
        by: ['category'],
        where: { listId, status: { not: 'ARCHIVED' } },
        _count: { _all: true },
      }),
    ])

    const challenges = await Promise.all(
      list.challenges.map(async (challenge) => {
        const startsOn = new Date(
          Date.UTC(
            challenge.startsOn.getUTCFullYear(),
            challenge.startsOn.getUTCMonth(),
            challenge.startsOn.getUTCDate(),
          ),
        )
        const endsOn = dateAfterDays(startsOn, challenge.durationDays - 1)
        const completions = await prisma.bucketItem.count({
          where: {
            listId,
            status: 'COMPLETED',
            completedAt: { gte: startsOn, lt: dateAfterDays(endsOn, 1) },
          },
        })
        const today = new Date()
        const todayUtc = new Date(
          Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
        )
        const daysRemaining = Math.max(
          0,
          Math.ceil(
            (dateAfterDays(endsOn, 1).getTime() - todayUtc.getTime()) / 86_400_000,
          ),
        )
        return {
          id: challenge.id,
          title: challenge.title,
          durationDays: challenge.durationDays,
          targetCompletions: challenge.targetCompletions,
          startsOn: dateOnly(startsOn),
          endsOn: dateOnly(endsOn),
          status: challenge.status,
          completedCount: completions,
          progressPercent: Math.min(
            100,
            Math.round((completions / challenge.targetCompletions) * 100),
          ),
          goalReached: completions >= challenge.targetCompletions,
          daysRemaining,
          createdAt: challenge.createdAt.toISOString(),
          createdBy: challenge.createdBy,
        }
      }),
    )

    const itemTotal = activeCount + completedCount
    return {
      bucketList: {
        id: list.id,
        name: list.name,
        description: list.description,
        createdAt: list.createdAt.toISOString(),
        updatedAt: list.updatedAt.toISOString(),
        createdBy: list.createdBy,
      },
      items: list.items.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        category: item.category,
        status: item.status,
        completedAt: item.completedAt?.toISOString() ?? null,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
        createdBy: item.createdBy,
        completedBy: item.completedBy,
        evidence: item.evidence.map((evidence) => mapEvidence(item.id, evidence)),
      })),
      statistics: {
        totalCount: itemTotal,
        activeCount,
        completedCount,
        completionPercent: itemTotal
          ? Math.round((completedCount / itemTotal) * 100)
          : 0,
        categories: categoryCounts.map((entry) => ({
          category: entry.category,
          count: entry._count._all,
        })),
        badges: list.badges.map((badge) => ({
          ...badgeMilestones.find((entry) => entry.code === badge.code),
          code: badge.code,
          milestone: badge.milestone,
          awardedAt: badge.awardedAt.toISOString(),
        })),
        nextBadge:
          badgeMilestones.find((badge) => badge.milestone > completedCount) ?? null,
      },
      challenges,
      currentUserId: userId,
    }
  }

  async list(userId: string, filters: BucketItemFilters = {}) {
    const coupleId = await getActiveCouple(userId)
    const list = await getPrismaClient().bucketList.findUnique({ where: { coupleId } })
    if (!list) {
      return {
        bucketList: null,
        items: [],
        statistics: null,
        challenges: [],
        currentUserId: userId,
      }
    }
    return this.mapList(userId, coupleId, list.id, filters)
  }

  async createList(userId: string, input: CreateBucketListInput, key: string) {
    const coupleId = await getActiveCouple(userId)
    const prisma = getPrismaClient()
    const existing = await prisma.bucketList.findUnique({ where: { coupleId } })
    if (existing) return existing
    try {
      return await createIdempotently({
        userId,
        scope: 'bucket-list.create',
        key,
        payload: input,
        create: (transaction) =>
          transaction.bucketList.create({
            data: { coupleId, createdById: userId, ...input },
          }),
        find: (transaction, resourceId) =>
          transaction.bucketList.findUnique({ where: { id: resourceId } }),
      })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error
      const created = await prisma.bucketList.findUnique({ where: { coupleId } })
      if (created) return created
      throw error
    }
  }

  async updateList(userId: string, input: UpdateBucketListInput) {
    const coupleId = await getActiveCouple(userId)
    const list = await this.getList(coupleId)
    return getPrismaClient().bucketList.update({ where: { id: list.id }, data: input })
  }

  async createItem(userId: string, input: CreateBucketItemInput, key: string) {
    const coupleId = await getActiveCouple(userId)
    const list = await this.getList(coupleId)
    return createIdempotently({
      userId,
      scope: `bucket-list.item:${list.id}`,
      key,
      payload: input,
      create: (transaction) =>
        transaction.bucketItem.create({
          data: { listId: list.id, createdById: userId, ...input },
        }),
      find: (transaction, resourceId) =>
        transaction.bucketItem.findUnique({ where: { id: resourceId } }),
    })
  }

  async updateItem(userId: string, itemId: string, input: UpdateBucketItemInput) {
    const coupleId = await getActiveCouple(userId)
    const item = await getPrismaClient().bucketItem.findFirst({
      where: { id: itemId, list: { coupleId } },
    })
    if (!item)
      throw new AppError(404, 'BUCKET_ITEM_NOT_FOUND', 'Không tìm thấy mục tiêu.')
    if (item.status === 'ARCHIVED' && input.status !== 'ACTIVE') {
      throw new AppError(
        409,
        'BUCKET_ITEM_ARCHIVED',
        'Hãy khôi phục mục tiêu trước khi chỉnh sửa.',
      )
    }
    const updateData: {
      title?: string
      description?: string | null
      category?: BucketCategory
      status?: BucketItemStatus
      completedAt?: Date | null
      completedById?: string | null
    } = { ...input }
    if (input.status === 'COMPLETED' && item.status !== 'COMPLETED') {
      updateData.completedAt = new Date()
      updateData.completedById = userId
    } else if (input.status === 'ACTIVE' && item.status === 'COMPLETED') {
      updateData.completedAt = null
      updateData.completedById = null
    }

    return getPrismaClient().$transaction(async (transaction) => {
      const updated = await transaction.bucketItem.update({
        where: { id: itemId },
        data: updateData,
      })
      if (updated.status === 'COMPLETED') {
        const count = await transaction.bucketItem.count({
          where: { listId: item.listId, status: 'COMPLETED' },
        })
        const earned = badgeMilestones.filter((badge) => count >= badge.milestone)
        if (earned.length) {
          await transaction.bucketBadgeAward.createMany({
            data: earned.map((badge) => ({
              listId: item.listId,
              code: badge.code,
              milestone: badge.milestone,
            })),
            skipDuplicates: true,
          })
        }
      }
      return updated
    })
  }

  async archiveItem(userId: string, itemId: string) {
    const coupleId = await getActiveCouple(userId)
    const item = await getPrismaClient().bucketItem.findFirst({
      where: { id: itemId, list: { coupleId }, status: 'ACTIVE' },
    })
    if (!item)
      throw new AppError(
        404,
        'BUCKET_ITEM_NOT_FOUND',
        'Chỉ có thể lưu trữ mục tiêu chưa hoàn thành.',
      )
    await getPrismaClient().bucketItem.update({
      where: { id: itemId },
      data: { status: 'ARCHIVED' },
    })
  }

  async addEvidence(
    userId: string,
    itemId: string,
    input: AddBucketEvidenceInput,
    key: string,
  ) {
    const coupleId = await getActiveCouple(userId)
    const item = await getPrismaClient().bucketItem.findFirst({
      where: { id: itemId, list: { coupleId }, status: 'COMPLETED' },
      select: { id: true },
    })
    if (!item)
      throw new AppError(
        409,
        'BUCKET_ITEM_NOT_COMPLETED',
        'Hãy hoàn thành mục tiêu trước khi thêm ảnh minh chứng.',
      )
    const { data, mimeType } = decodeImage(input.contentBase64, input.mimeType)
    const evidence = await createIdempotently<BucketEvidenceSummary>({
      userId,
      scope: `bucket-list.evidence:${itemId}`,
      key,
      payload: { ...input, contentBase64: input.contentBase64 },
      create: (transaction) =>
        transaction.bucketEvidence.create({
          data: {
            itemId,
            uploadedById: userId,
            filename: cleanImageFilename(input.filename),
            mimeType,
            byteSize: data.byteLength,
            data: new Uint8Array(data),
            caption: input.caption,
          },
          select: evidenceSelect,
        }),
      find: (transaction, resourceId) =>
        transaction.bucketEvidence.findUnique({
          where: { id: resourceId },
          select: evidenceSelect,
        }),
    })
    return mapEvidence(itemId, evidence)
  }

  async getEvidence(userId: string, itemId: string, evidenceId: string) {
    const coupleId = await getActiveCouple(userId)
    const evidence = await getPrismaClient().bucketEvidence.findFirst({
      where: { id: evidenceId, itemId, item: { list: { coupleId } } },
      select: { data: true, mimeType: true, filename: true, byteSize: true },
    })
    if (!evidence)
      throw new AppError(
        404,
        'BUCKET_EVIDENCE_NOT_FOUND',
        'Không tìm thấy ảnh minh chứng.',
      )
    if (evidence.data.byteLength > maxImageBytes) {
      throw new AppError(
        500,
        'INVALID_STORED_IMAGE',
        'Ảnh minh chứng trong kho không hợp lệ.',
      )
    }
    return evidence
  }

  async deleteEvidence(userId: string, itemId: string, evidenceId: string) {
    const coupleId = await getActiveCouple(userId)
    const evidence = await getPrismaClient().bucketEvidence.findFirst({
      where: {
        id: evidenceId,
        itemId,
        uploadedById: userId,
        item: { list: { coupleId } },
      },
      select: { id: true },
    })
    if (!evidence)
      throw new AppError(
        404,
        'BUCKET_EVIDENCE_NOT_FOUND',
        'Không tìm thấy ảnh của bạn.',
      )
    await getPrismaClient().bucketEvidence.delete({ where: { id: evidenceId } })
  }

  async createChallenge(
    userId: string,
    input: CreateBucketChallengeInput,
    key: string,
  ) {
    const coupleId = await getActiveCouple(userId)
    const list = await this.getList(coupleId)
    return createIdempotently({
      userId,
      scope: `bucket-list.challenge:${list.id}`,
      key,
      payload: input,
      create: (transaction) =>
        transaction.bucketChallenge.create({
          data: { ...input, listId: list.id, coupleId, createdById: userId },
        }),
      find: (transaction, resourceId) =>
        transaction.bucketChallenge.findUnique({ where: { id: resourceId } }),
    })
  }

  async updateChallengeStatus(
    userId: string,
    challengeId: string,
    status: BucketChallengeStatus,
  ) {
    const coupleId = await getActiveCouple(userId)
    const challenge = await getPrismaClient().bucketChallenge.findFirst({
      where: { id: challengeId, coupleId },
    })
    if (!challenge)
      throw new AppError(404, 'BUCKET_CHALLENGE_NOT_FOUND', 'Không tìm thấy thử thách.')
    if (status === 'COMPLETED') {
      const endsOn = dateAfterDays(challenge.startsOn, challenge.durationDays)
      const count = await getPrismaClient().bucketItem.count({
        where: {
          listId: challenge.listId,
          status: 'COMPLETED',
          completedAt: { gte: challenge.startsOn, lt: endsOn },
        },
      })
      if (count < challenge.targetCompletions) {
        throw new AppError(
          409,
          'CHALLENGE_GOAL_NOT_REACHED',
          'Chưa đạt số mục tiêu hoàn thành của thử thách.',
        )
      }
    }
    return getPrismaClient().bucketChallenge.update({
      where: { id: challengeId },
      data: { status },
    })
  }
}
