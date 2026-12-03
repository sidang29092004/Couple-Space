import { Router } from 'express'
import { DatesController } from '../controllers/dates.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const datesRouter = Router()
const controller = new DatesController()

datesRouter.use(requireAuth)
datesRouter.get('/places', controller.listPlaces)
datesRouter.get('/places/saved', controller.listSavedPlaces)
datesRouter.get('/places/recommendations', controller.recommendations)
datesRouter.get('/places/random', controller.randomPlace)
datesRouter.post('/places', controller.createPlace)
datesRouter.patch('/places/:placeId', controller.updatePlace)
datesRouter.delete('/places/:placeId', controller.archivePlace)
datesRouter.put('/places/:placeId/saved', controller.savePlace)
datesRouter.delete('/places/:placeId/saved', controller.removeSavedPlace)
datesRouter.put('/places/:placeId/review', controller.saveReview)
datesRouter.get('/plans', controller.listPlans)
datesRouter.get('/history', controller.history)
datesRouter.post('/plans', controller.createPlan)
datesRouter.patch('/plans/:planId', controller.updatePlan)
datesRouter.delete('/plans/:planId', controller.removePlan)

export { datesRouter }
