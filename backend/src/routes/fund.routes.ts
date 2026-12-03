import { Router } from 'express'
import { FundController } from '../controllers/fund.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const fundRouter = Router()
const controller = new FundController()

fundRouter.use(requireAuth)
fundRouter.get('/', controller.listFunds)
fundRouter.post('/', controller.createFund)
fundRouter.get('/:fundId', controller.getFund)
fundRouter.patch('/:fundId', controller.updateFund)
fundRouter.post('/:fundId/transactions', controller.createTransaction)
fundRouter.post('/transactions/:transactionId/reversal', controller.reverseTransaction)
fundRouter.post('/:fundId/reminder-schedules', controller.createReminderSchedule)
fundRouter.put(
  '/:fundId/reminder-schedules/:scheduleId/agreement',
  controller.agreeToReminder,
)

export { fundRouter }
