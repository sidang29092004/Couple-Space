import { Router } from 'express'
import { StatisticsController } from '../controllers/statistics.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const statisticsRouter = Router()
const controller = new StatisticsController()

statisticsRouter.use(requireAuth)
statisticsRouter.get('/', controller.getSummary)

export { statisticsRouter }
