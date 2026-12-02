import { Router } from 'express'
import { CouplesController } from '../controllers/couples.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const couplesRouter = Router()
const couplesController = new CouplesController()

couplesRouter.use(requireAuth)
couplesRouter.post('/', couplesController.create)
couplesRouter.get('/me', couplesController.getCurrent)
couplesRouter.patch(
  '/me/relationship-date',
  couplesController.updateRelationshipStartDate,
)
couplesRouter.post('/me/unlink', couplesController.unlink)
couplesRouter.post('/invitations', couplesController.createInvitation)
couplesRouter.get('/invitations/:token', couplesController.previewInvitation)
couplesRouter.post('/invitations/:token/accept', couplesController.acceptInvitation)
couplesRouter.post('/invitations/:token/decline', couplesController.declineInvitation)
couplesRouter.post(
  '/invitations/:invitationId/revoke',
  couplesController.revokeInvitation,
)

export { couplesRouter }
