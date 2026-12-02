import { Router } from 'express'
import { AuthController } from '../controllers/auth.controller.js'
import { authRateLimit } from '../middlewares/auth-rate-limit.middleware.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const authRouter = Router()
const authController = new AuthController()

authRouter.post('/register', authRateLimit, authController.register)
authRouter.post('/login', authRateLimit, authController.login)
authRouter.post('/logout', authController.logout)
authRouter.get('/me', requireAuth, authController.me)
authRouter.patch('/password', requireAuth, authController.changePassword)

export { authRouter }
