import type { RequestHandler } from 'express'
import { AuthService } from '../services/auth.service.js'
import { clearSessionCookie, readSessionCookie, setSessionCookie } from '../utils/session-cookie.js'
import {
  parseLoginInput,
  parsePasswordChangeInput,
  parseRegisterInput,
} from '../validators/auth.validators.js'

export class AuthController {
  constructor(private readonly authService = new AuthService()) {}

  register: RequestHandler = async (request, response) => {
    const result = await this.authService.register(parseRegisterInput(request.body))
    setSessionCookie(response, result.token)
    response.status(201).json({ user: result.user })
  }

  login: RequestHandler = async (request, response) => {
    const { email, password } = parseLoginInput(request.body)
    const result = await this.authService.login(email, password)
    setSessionCookie(response, result.token)
    response.status(200).json({ user: result.user })
  }

  me: RequestHandler = async (request, response) => {
    const userId = request.auth?.userId
    if (!userId) {
      response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Vui lòng đăng nhập.' } })
      return
    }
    response.json({ user: await this.authService.getUser(userId) })
  }

  logout: RequestHandler = async (request, response) => {
    await this.authService.logout(readSessionCookie(request))
    clearSessionCookie(response)
    response.status(204).end()
  }

  changePassword: RequestHandler = async (request, response) => {
    const auth = request.auth
    if (!auth) {
      response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Vui lòng đăng nhập.' } })
      return
    }
    const input = parsePasswordChangeInput(request.body)
    await this.authService.changePassword(
      auth.userId,
      auth.sessionId,
      input.currentPassword,
      input.newPassword,
    )
    response.status(204).end()
  }
}
