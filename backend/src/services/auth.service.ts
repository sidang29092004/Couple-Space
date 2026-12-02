import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { getPrismaClient } from '../models/prisma-client.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/app-error.js'
import { toSafeUser } from '../utils/user-response.js'
import type { SafeUser } from '../interfaces/auth.interfaces.js'

const bcryptRounds = 12

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
}

function createSessionToken(userId: string, sessionId: string): string {
  return jwt.sign({ sid: sessionId }, env.jwtSecret, {
    subject: userId,
    expiresIn: env.jwtExpiresInSeconds,
  })
}

export interface AuthResult {
  user: SafeUser
  token: string
}

export class AuthService {
  async register(input: {
    email: string
    password: string
    displayName: string
    birthDate: Date | null
  }): Promise<AuthResult> {
    const passwordHash = await bcrypt.hash(input.password, bcryptRounds)
    const expiresAt = new Date(Date.now() + env.jwtExpiresInSeconds * 1000)

    try {
      const result = await getPrismaClient().$transaction(async (transaction) => {
        const user = await transaction.user.create({
          data: {
            email: input.email,
            passwordHash,
            displayName: input.displayName,
            birthDate: input.birthDate,
          },
        })
        const session = await transaction.session.create({
          data: { userId: user.id, expiresAt },
        })
        return { user, session }
      })

      return {
        user: toSafeUser(result.user),
        token: createSessionToken(result.user.id, result.session.id),
      }
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError(409, 'EMAIL_IN_USE', 'Email này đã được đăng ký.')
      }
      throw error
    }
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const user = await getPrismaClient().user.findFirst({
      where: { email, deletedAt: null },
    })
    const passwordMatches = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false

    if (!user || !passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.')
    }

    const expiresAt = new Date(Date.now() + env.jwtExpiresInSeconds * 1000)
    const session = await getPrismaClient().session.create({
      data: { userId: user.id, expiresAt },
    })

    return {
      user: toSafeUser(user),
      token: createSessionToken(user.id, session.id),
    }
  }

  async getUser(userId: string): Promise<SafeUser> {
    const user = await getPrismaClient().user.findFirst({
      where: { id: userId, deletedAt: null },
    })
    if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Tài khoản không còn khả dụng.')
    return toSafeUser(user)
  }

  async changePassword(
    userId: string,
    currentSessionId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await getPrismaClient().user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, passwordHash: true },
    })
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new AppError(400, 'CURRENT_PASSWORD_INCORRECT', 'Mật khẩu hiện tại không chính xác.')
    }

    const passwordHash = await bcrypt.hash(newPassword, bcryptRounds)
    const now = new Date()
    await getPrismaClient().$transaction([
      getPrismaClient().user.update({ where: { id: userId }, data: { passwordHash } }),
      getPrismaClient().session.updateMany({
        where: { userId, id: { not: currentSessionId }, revokedAt: null },
        data: { revokedAt: now },
      }),
    ])
  }

  async logout(token: string | null): Promise<void> {
    if (!token) return

    try {
      const payload = jwt.verify(token, env.jwtSecret, { ignoreExpiration: true })
      if (typeof payload === 'string' || !payload.sub || typeof payload.sid !== 'string') return

      await getPrismaClient().session.updateMany({
        where: { id: payload.sid, userId: payload.sub, revokedAt: null },
        data: { revokedAt: new Date() },
      })
    } catch {
      // Always clear the browser cookie, even if the submitted token is invalid.
    }
  }
}
