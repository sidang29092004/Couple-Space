import { Router } from 'express'
import { ProfileController } from '../controllers/profile.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'
import { SharedSpaceService } from '../services/shared-space.service.js'
import type { RequestHandler } from 'express'
import { parseObjectInput } from '../validators/auth.validators.js'

const profileRouter = Router()
const profileController = new ProfileController()
const sharedSpaceService = new SharedSpaceService()
const getPrivacy: RequestHandler = async (request, response) => {
  response.json({ privacy: await sharedSpaceService.getPrivacy(request.auth!.userId) })
}
const updatePrivacy: RequestHandler = async (request, response) => {
  const body = parseObjectInput(request.body)
  response.json({
    privacy: await sharedSpaceService.updatePrivacy(
      request.auth!.userId,
      body.birthdayShared,
    ),
  })
}

profileRouter.use(requireAuth)
profileRouter.get('/me', profileController.get)
profileRouter.patch('/me', profileController.update)
profileRouter.get('/me/privacy', getPrivacy)
profileRouter.patch('/me/privacy', updatePrivacy)

export { profileRouter }
