import jwt, { type JwtPayload } from 'jsonwebtoken'
import type { RequestHandler } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../utils/app-error.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { readSessionCookie } from '../utils/session-cookie.js'

export const requireAuth: RequestHandler = async (request, _response, next) => {
  const token = readSessionCookie(request)
  if (!token) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để tiếp tục.'))
    return
  }

  let claims: JwtPayload
  try {
    const payload = jwt.verify(token, env.jwtSecret)
    if (typeof payload === 'string') throw new Error('Invalid session token')
    claims = payload
  } catch {
    next(new AppError(401, 'UNAUTHENTICATED', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'))
    return
  }

  const userId = claims.sub
  const sessionId = typeof claims.sid === 'string' ? claims.sid : null
  if (!userId || !sessionId) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Phiên đăng nhập không hợp lệ.'))
    return
  }

  try {
    const session = await getPrismaClient().session.findFirst({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { deletedAt: null },
      },
      select: { id: true },
    })
    if (!session) {
      next(new AppError(401, 'UNAUTHENTICATED', 'Phiên đăng nhập đã kết thúc.'))
      return
    }

    request.auth = { userId, sessionId }
    next()
  } catch (error) {
    next(error)
  }
}
