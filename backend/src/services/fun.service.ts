import type { FunChallengeStatus } from '../generated/prisma/enums.js'
import type { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { createIdempotently } from './idempotency.service.js'
import { getActiveCouple } from './shared-space-access.js'
import type { CreateFunChallengeInput } from '../validators/fun.validators.js'

const challengeInclude = {
  createdBy: { select: { id: true, displayName: true } },
  completedBy: { select: { id: true, displayName: true } },
} satisfies Prisma.FunChallengeInclude

function dateOnly(value: Date | null): string | null {
  return value?.toISOString().slice(0, 10) ?? null
}

function mapChallenge(challenge: {
  id: string
  title: string
  description: string | null
  status: FunChallengeStatus
  createdAt: Date
  completedAt: Date | null
  createdBy: { id: string; displayName: string }
  completedBy: { id: string; displayName: string } | null
}) {
  return {
    id: challenge.id,
    title: challenge.title,
    description: challenge.description,
    status: challenge.status,
    createdAt: challenge.createdAt.toISOString(),
    completedAt: challenge.completedAt?.toISOString() ?? null,
    createdBy: challenge.createdBy,
    completedBy: challenge.completedBy,
  }
}

export class FunService {
  async getProfile(userId: string) {
    const prisma = getPrismaClient()
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, displayName: true, birthDate: true },
    })
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.')

    const membership = await prisma.coupleMember.findFirst({
      where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
      select: {
        couple: {
          select: {
            members: {
              where: { leftAt: null },
              select: {
                userId: true,
                shareBirthDate: true,
                user: { select: { id: true, displayName: true, birthDate: true } },
              },
            },
          },
        },
      },
    })
    const partnerMember = membership?.couple.members.find(
      (member) => member.userId !== userId,
    )
    return {
      user: {
        id: user.id,
        displayName: user.displayName,
        birthDate: dateOnly(user.birthDate),
      },
      hasCouple: Boolean(membership),
      partner: partnerMember
        ? {
            id: partnerMember.user.id,
            displayName: partnerMember.user.displayName,
            birthdayShared: partnerMember.shareBirthDate,
            birthDate: partnerMember.shareBirthDate
              ? dateOnly(partnerMember.user.birthDate)
              : null,
          }
        : null,
    }
  }

  async listChallenges(userId: string) {
    const coupleId = await getActiveCouple(userId)
    const challenges = await getPrismaClient().funChallenge.findMany({
      where: { coupleId },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: challengeInclude,
    })
    return challenges.map(mapChallenge)
  }

  async createChallenge(
    userId: string,
    input: CreateFunChallengeInput,
    idempotencyKey: string,
  ) {
    const coupleId = await getActiveCouple(userId)
    const challenge = await createIdempotently({
      userId,
      scope: 'fun-challenge:create',
      key: idempotencyKey,
      payload: input,
      create: (transaction) =>
        transaction.funChallenge.create({
          data: { ...input, coupleId, createdById: userId },
        }),
      find: (transaction, id) => transaction.funChallenge.findFirst({ where: { id } }),
    })
    const expanded = await getPrismaClient().funChallenge.findUniqueOrThrow({
      where: { id: challenge.id },
      include: challengeInclude,
    })
    return mapChallenge(expanded)
  }

  async updateChallenge(
    userId: string,
    challengeId: string,
    status: FunChallengeStatus,
  ) {
    const coupleId = await getActiveCouple(userId)
    const prisma = getPrismaClient()
    const existing = await prisma.funChallenge.findFirst({
      where: { id: challengeId, coupleId },
      include: challengeInclude,
    })
    if (!existing) {
      throw new AppError(404, 'FUN_CHALLENGE_NOT_FOUND', 'Không tìm thấy thử thách.')
    }
    if (existing.status === status) return mapChallenge(existing)
    if (existing.status === 'COMPLETED' && status === 'CANCELLED') {
      throw new AppError(
        409,
        'COMPLETED_CHALLENGE_CANNOT_BE_CANCELLED',
        'Hãy mở lại thử thách đã hoàn thành trước khi lưu trữ.',
      )
    }

    const update = await prisma.funChallenge.updateMany({
      where: { id: challengeId, coupleId, status: existing.status },
      data: {
        status,
        completedAt: status === 'COMPLETED' ? new Date() : null,
        completedById: status === 'COMPLETED' ? userId : null,
      },
    })
    if (update.count !== 1) {
      throw new AppError(
        409,
        'FUN_CHALLENGE_CHANGED',
        'Thử thách vừa được cập nhật. Hãy tải lại danh sách.',
      )
    }
    const updated = await prisma.funChallenge.findUniqueOrThrow({
      where: { id: challengeId },
      include: challengeInclude,
    })
    return mapChallenge(updated)
  }
}
