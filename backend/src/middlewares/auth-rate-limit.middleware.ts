import type { RequestHandler } from 'express'

const windowMs = 15 * 60 * 1000
const maxAttempts = 20
const attemptsByIp = new Map<string, { count: number; resetAt: number }>()

export const authRateLimit: RequestHandler = (request, response, next) => {
  const now = Date.now()
  const key = request.ip ?? request.socket.remoteAddress ?? 'unknown'
  let bucket = attemptsByIp.get(key)

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs }
    attemptsByIp.set(key, bucket)
  }

  if (attemptsByIp.size > 5_000) {
    for (const [address, entry] of attemptsByIp) {
      if (entry.resetAt <= now) attemptsByIp.delete(address)
    }
  }

  if (bucket.count >= maxAttempts) {
    response.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Bạn đã thử quá nhiều lần. Vui lòng đợi 15 phút rồi thử lại.',
      },
    })
    return
  }

  bucket.count += 1
  next()
}
