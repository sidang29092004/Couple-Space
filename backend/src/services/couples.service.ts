import { createHash, randomBytes } from 'node:crypto'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { parseDateOnly } from './shared-space-access.js'

const invitationLifetimeMs = 7 * 24 * 60 * 60 * 1000

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function validateInviteToken(token: string): string {
  const normalized = token.trim()
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(normalized)) {
    throw new AppError(404, 'INVITATION_NOT_FOUND', 'Không tìm thấy lời mời này.')
  }
  return normalized
}

function activeMembershipError(): AppError {
  return new AppError(
    409,
    'ALREADY_IN_COUPLE',
    'Tài khoản đã thuộc một không gian cặp đôi. Hãy hủy liên kết hiện tại trước.',
  )
}

export class CouplesService {
  async getCurrent(userId: string) {
    const membership = await getPrismaClient().coupleMember.findFirst({
      where: {
        userId,
        leftAt: null,
        couple: { status: 'ACTIVE' },
      },
      include: {
        couple: {
          include: {
            members: {
              where: { leftAt: null },
              orderBy: { joinedAt: 'asc' },
              select: {
                role: true,
                joinedAt: true,
                user: { select: { id: true, displayName: true } },
              },
            },
            invitations: {
              where: { status: 'PENDING', expiresAt: { gt: new Date() } },
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: { id: true, createdAt: true, expiresAt: true },
            },
          },
        },
      },
    })

    if (!membership) return null
    const { couple } = membership
    return {
      id: couple.id,
      name: couple.name,
      status: couple.status,
      createdAt: couple.createdAt.toISOString(),
      relationshipStartDate:
        couple.relationshipStartDate?.toISOString().slice(0, 10) ?? null,
      currentUserRole: membership.role,
      members: couple.members.map((member) => ({
        id: member.user.id,
        displayName: member.user.displayName,
        role: member.role,
        joinedAt: member.joinedAt.toISOString(),
      })),
      pendingInvitation: couple.invitations[0]
        ? {
            id: couple.invitations[0].id,
            createdAt: couple.invitations[0].createdAt.toISOString(),
            expiresAt: couple.invitations[0].expiresAt.toISOString(),
          }
        : null,
    }
  }

  async updateRelationshipStartDate(userId: string, value: unknown) {
    const relationshipStartDate = parseDateOnly(value, 'Ngày bắt đầu yêu')
    if (relationshipStartDate && relationshipStartDate.getTime() > Date.now()) {
      throw new AppError(
        400,
        'INVALID_DATE',
        'Ngày bắt đầu yêu không thể nằm trong tương lai.',
      )
    }
    const membership = await getPrismaClient().coupleMember.findFirst({
      where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
      select: { coupleId: true },
    })
    if (!membership)
      throw new AppError(
        409,
        'COUPLE_REQUIRED',
        'Hãy tạo hoặc tham gia không gian cặp đôi trước.',
      )
    const couple = await getPrismaClient().couple.update({
      where: { id: membership.coupleId },
      data: { relationshipStartDate },
      select: { relationshipStartDate: true },
    })
    return {
      relationshipStartDate:
        couple.relationshipStartDate?.toISOString().slice(0, 10) ?? null,
    }
  }

  async create(userId: string, requestedName: unknown) {
    const name =
      typeof requestedName === 'string' && requestedName.trim()
        ? requestedName.trim()
        : 'Không gian của chúng mình'
    if (name.length > 80) {
      throw new AppError(400, 'INVALID_COUPLE_NAME', 'Tên không gian tối đa 80 ký tự.')
    }

    const prisma = getPrismaClient()
    await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`
      const activeMembership = await transaction.coupleMember.findFirst({
        where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
        select: { coupleId: true },
      })
      if (activeMembership) throw activeMembershipError()

      const couple = await transaction.couple.create({ data: { name } })
      await transaction.coupleMember.create({
        data: { coupleId: couple.id, userId, role: 'OWNER' },
      })
    })

    return this.getCurrent(userId)
  }

  async createInvitation(userId: string) {
    const token = randomBytes(32).toString('base64url')
    const now = new Date()
    const expiresAt = new Date(now.getTime() + invitationLifetimeMs)
    const prisma = getPrismaClient()

    const invitation = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`
      const membership = await transaction.coupleMember.findFirst({
        where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
        select: { coupleId: true },
      })
      if (!membership) {
        throw new AppError(
          409,
          'COUPLE_REQUIRED',
          'Hãy tạo không gian cặp đôi trước khi mời người kia.',
        )
      }

      await transaction.$queryRaw`SELECT "id" FROM "couples" WHERE "id" = ${membership.coupleId}::uuid FOR UPDATE`
      const memberCount = await transaction.coupleMember.count({
        where: { coupleId: membership.coupleId, leftAt: null },
      })
      if (memberCount >= 2) {
        throw new AppError(
          409,
          'COUPLE_FULL',
          'Không gian này đã có đủ hai thành viên.',
        )
      }

      await transaction.invitation.updateMany({
        where: { coupleId: membership.coupleId, status: 'PENDING' },
        data: { status: 'REVOKED', revokedAt: now },
      })

      return transaction.invitation.create({
        data: {
          coupleId: membership.coupleId,
          createdById: userId,
          tokenHash: hashToken(token),
          expiresAt,
        },
        select: { id: true, createdAt: true, expiresAt: true },
      })
    })

    return {
      id: invitation.id,
      token,
      createdAt: invitation.createdAt.toISOString(),
      expiresAt: invitation.expiresAt.toISOString(),
    }
  }

  async previewInvitation(userId: string, rawToken: string) {
    const token = validateInviteToken(rawToken)
    const invitation = await getPrismaClient().invitation.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        couple: { select: { id: true, name: true, status: true } },
        createdBy: { select: { id: true, displayName: true } },
      },
    })
    if (!invitation) {
      throw new AppError(404, 'INVITATION_NOT_FOUND', 'Không tìm thấy lời mời này.')
    }
    if (invitation.status !== 'PENDING') {
      throw new AppError(
        410,
        'INVITATION_UNAVAILABLE',
        'Lời mời này không còn hiệu lực.',
      )
    }
    if (invitation.expiresAt <= new Date()) {
      throw new AppError(410, 'INVITATION_EXPIRED', 'Lời mời này đã hết hạn.')
    }

    const activeMembership = await getPrismaClient().coupleMember.findFirst({
      where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
      select: { coupleId: true },
    })
    const canAccept =
      invitation.couple.status === 'ACTIVE' &&
      !activeMembership &&
      invitation.createdById !== userId

    return {
      couple: { id: invitation.couple.id, name: invitation.couple.name },
      invitedBy: invitation.createdBy.displayName,
      expiresAt: invitation.expiresAt.toISOString(),
      canAccept,
      reason: canAccept
        ? null
        : invitation.createdById === userId
          ? 'Bạn không thể chấp nhận lời mời do chính mình tạo.'
          : activeMembership
            ? 'Tài khoản đã thuộc một không gian cặp đôi khác.'
            : 'Không gian này đã kết thúc.',
    }
  }

  async acceptInvitation(userId: string, rawToken: string) {
    const token = validateInviteToken(rawToken)
    const now = new Date()
    const prisma = getPrismaClient()

    await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`
      const initialInvitation = await transaction.invitation.findUnique({
        where: { tokenHash: hashToken(token) },
        select: { id: true, coupleId: true },
      })
      if (!initialInvitation) {
        throw new AppError(404, 'INVITATION_NOT_FOUND', 'Không tìm thấy lời mời này.')
      }

      await transaction.$queryRaw`SELECT "id" FROM "couples" WHERE "id" = ${initialInvitation.coupleId}::uuid FOR UPDATE`
      const invitation = await transaction.invitation.findUnique({
        where: { id: initialInvitation.id },
        include: { couple: { select: { status: true } } },
      })
      if (!invitation || invitation.status !== 'PENDING') {
        throw new AppError(
          410,
          'INVITATION_UNAVAILABLE',
          'Lời mời này không còn hiệu lực.',
        )
      }
      if (invitation.expiresAt <= now) {
        throw new AppError(410, 'INVITATION_EXPIRED', 'Lời mời này đã hết hạn.')
      }
      if (invitation.createdById === userId) {
        throw new AppError(
          400,
          'SELF_INVITATION',
          'Bạn không thể chấp nhận lời mời do chính mình tạo.',
        )
      }
      if (invitation.couple.status !== 'ACTIVE') {
        throw new AppError(410, 'COUPLE_ENDED', 'Không gian này đã kết thúc.')
      }

      const currentMembership = await transaction.coupleMember.findFirst({
        where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
        select: { coupleId: true },
      })
      if (currentMembership) throw activeMembershipError()

      const memberCount = await transaction.coupleMember.count({
        where: { coupleId: invitation.coupleId, leftAt: null },
      })
      if (memberCount >= 2) {
        throw new AppError(
          409,
          'COUPLE_FULL',
          'Không gian này đã có đủ hai thành viên.',
        )
      }

      const claimedInvitation = await transaction.invitation.updateMany({
        where: {
          id: invitation.id,
          status: 'PENDING',
          expiresAt: { gt: now },
        },
        data: { status: 'ACCEPTED', acceptedAt: now },
      })
      if (claimedInvitation.count !== 1) {
        throw new AppError(
          410,
          'INVITATION_UNAVAILABLE',
          'Lời mời này không còn hiệu lực.',
        )
      }

      await transaction.coupleMember.create({
        data: {
          coupleId: invitation.coupleId,
          userId,
          role: 'MEMBER',
        },
      })
    })

    return this.getCurrent(userId)
  }

  async declineInvitation(userId: string, rawToken: string) {
    const token = validateInviteToken(rawToken)
    const invitation = await getPrismaClient().invitation.findUnique({
      where: { tokenHash: hashToken(token) },
      select: { id: true, createdById: true, status: true, expiresAt: true },
    })
    if (!invitation) {
      throw new AppError(404, 'INVITATION_NOT_FOUND', 'Không tìm thấy lời mời này.')
    }
    if (invitation.createdById === userId) {
      throw new AppError(
        400,
        'SELF_INVITATION',
        'Bạn không thể từ chối lời mời do chính mình tạo.',
      )
    }
    if (invitation.status !== 'PENDING' || invitation.expiresAt <= new Date()) {
      throw new AppError(
        410,
        'INVITATION_UNAVAILABLE',
        'Lời mời này không còn hiệu lực.',
      )
    }

    const result = await getPrismaClient().invitation.updateMany({
      where: {
        id: invitation.id,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
      data: { status: 'DECLINED', declinedAt: new Date() },
    })
    if (result.count !== 1) {
      throw new AppError(
        410,
        'INVITATION_UNAVAILABLE',
        'Lời mời này không còn hiệu lực.',
      )
    }
  }

  async revokeInvitation(userId: string, invitationId: string) {
    const membership = await getPrismaClient().coupleMember.findFirst({
      where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
      select: { coupleId: true },
    })
    if (!membership) {
      throw new AppError(
        404,
        'COUPLE_NOT_FOUND',
        'Tài khoản chưa có không gian cặp đôi.',
      )
    }

    const result = await getPrismaClient().invitation.updateMany({
      where: {
        id: invitationId,
        coupleId: membership.coupleId,
        status: 'PENDING',
      },
      data: { status: 'REVOKED', revokedAt: new Date() },
    })
    if (result.count !== 1) {
      throw new AppError(
        404,
        'INVITATION_NOT_FOUND',
        'Không tìm thấy lời mời đang chờ.',
      )
    }
  }

  async unlink(userId: string) {
    const prisma = getPrismaClient()
    await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`
      const membership = await transaction.coupleMember.findFirst({
        where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
        select: { coupleId: true },
      })
      if (!membership) {
        throw new AppError(
          404,
          'COUPLE_NOT_FOUND',
          'Tài khoản chưa có không gian cặp đôi.',
        )
      }

      await transaction.$queryRaw`SELECT "id" FROM "couples" WHERE "id" = ${membership.coupleId}::uuid FOR UPDATE`
      const now = new Date()
      await transaction.coupleMember.updateMany({
        where: { coupleId: membership.coupleId, leftAt: null },
        data: { leftAt: now },
      })
      await transaction.couple.update({
        where: { id: membership.coupleId },
        data: { status: 'ENDED', endedAt: now },
      })
      await transaction.invitation.updateMany({
        where: { coupleId: membership.coupleId, status: 'PENDING' },
        data: { status: 'REVOKED', revokedAt: now },
      })
    })
  }
}
