import type { RequestHandler } from 'express'
import { FundService } from '../services/fund.service.js'
import { parseIdempotencyKey } from '../services/idempotency.service.js'
import { parseObjectInput } from '../validators/auth.validators.js'
import {
  parseCreateFund,
  parseCreateFundReminder,
  parseCreateFundTransaction,
  parseFundId,
  parseFundPeriod,
  parseFundScheduleId,
  parseFundTransactionId,
  parseReversalReason,
  parseUpdateFund,
} from '../validators/fund.validators.js'

export class FundController {
  constructor(private readonly fundService = new FundService()) {}

  listFunds: RequestHandler = async (request, response) => {
    response.json({ funds: await this.fundService.listFunds(request.auth!.userId) })
  }

  createFund: RequestHandler = async (request, response) => {
    response.status(201).json({
      fund: await this.fundService.createFund(
        request.auth!.userId,
        parseCreateFund(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  getFund: RequestHandler = async (request, response) => {
    response.json({
      ...(await this.fundService.getFund(
        request.auth!.userId,
        parseFundId(request.params.fundId),
        parseFundPeriod(request.query),
      )),
    })
  }

  updateFund: RequestHandler = async (request, response) => {
    response.json({
      fund: await this.fundService.updateFund(
        request.auth!.userId,
        parseFundId(request.params.fundId),
        parseUpdateFund(parseObjectInput(request.body)),
      ),
    })
  }

  createTransaction: RequestHandler = async (request, response) => {
    response.status(201).json({
      transaction: await this.fundService.createTransaction(
        request.auth!.userId,
        parseFundId(request.params.fundId),
        parseCreateFundTransaction(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  reverseTransaction: RequestHandler = async (request, response) => {
    response.json({
      reversal: await this.fundService.reverseTransaction(
        request.auth!.userId,
        parseFundTransactionId(request.params.transactionId),
        parseReversalReason(parseObjectInput(request.body)),
      ),
    })
  }

  createReminderSchedule: RequestHandler = async (request, response) => {
    response.status(201).json({
      schedule: await this.fundService.createReminderSchedule(
        request.auth!.userId,
        parseFundId(request.params.fundId),
        parseCreateFundReminder(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  agreeToReminder: RequestHandler = async (request, response) => {
    await this.fundService.agreeToReminder(
      request.auth!.userId,
      parseFundId(request.params.fundId),
      parseFundScheduleId(request.params.scheduleId),
    )
    response.status(204).end()
  }
}
