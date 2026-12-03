import { Router } from 'express'
import { LoveCareController } from '../controllers/love-care.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const loveCareRouter = Router()
const controller = new LoveCareController()

loveCareRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'private, no-store')
  next()
})
loveCareRouter.use(requireAuth)
loveCareRouter.get('/cycles', controller.list)
loveCareRouter.post('/cycles', controller.create)
loveCareRouter.patch('/cycles/:cycleId/end', controller.updateEndDate)
loveCareRouter.delete('/cycles/:cycleId', controller.remove)
loveCareRouter.get('/insights', controller.insights)
loveCareRouter.get('/notes', controller.notes)
loveCareRouter.put('/notes', controller.upsertNote)
loveCareRouter.delete('/notes/:noteId', controller.removeNote)
loveCareRouter.get('/settings', controller.settings)
loveCareRouter.patch('/settings', controller.updateSettings)
loveCareRouter.get('/shared', controller.sharedSummary)

export { loveCareRouter }
