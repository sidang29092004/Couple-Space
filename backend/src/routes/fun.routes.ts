import { Router } from 'express'
import { FunController } from '../controllers/fun.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const funRouter = Router()
const controller = new FunController()

funRouter.use(requireAuth)
funRouter.get('/profile', controller.profile)
funRouter.get('/challenges', controller.listChallenges)
funRouter.post('/challenges', controller.createChallenge)
funRouter.patch('/challenges/:challengeId', controller.updateChallenge)

export { funRouter }
