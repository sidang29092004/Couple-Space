import { Router } from 'express'
import { HealthController } from '../controllers/health.controller.js'
import { HealthService } from '../services/health.service.js'

const healthRouter = Router()
const healthController = new HealthController(new HealthService())

healthRouter.get('/health', healthController.getHealth)

export { healthRouter }
