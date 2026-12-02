import { Router } from 'express'
import { LoveCareController } from '../controllers/love-care.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const loveCareRouter = Router()
const controller = new LoveCareController()

loveCareRouter.use(requireAuth)
loveCareRouter.get('/cycles', controller.list)
loveCareRouter.post('/cycles', controller.create)
loveCareRouter.patch('/cycles/:cycleId/end', controller.updateEndDate)
loveCareRouter.delete('/cycles/:cycleId', controller.remove)

export { loveCareRouter }
