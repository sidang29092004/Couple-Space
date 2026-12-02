import type { RequestHandler } from 'express'
import { parseIdempotencyKey } from '../services/idempotency.service.js'
import { LoveCareService } from '../services/love-care.service.js'
import {
  parseCreateCycleInput,
  parseCycleEndInput,
} from '../validators/love-care.validators.js'

export class LoveCareController {
  constructor(private readonly loveCareService = new LoveCareService()) {}

  list: RequestHandler = async (request, response) => {
    response.json({ cycles: await this.loveCareService.list(request.auth!.userId) })
  }

  create: RequestHandler = async (request, response) => {
    response.status(201).json({
      cycle: await this.loveCareService.create(
        request.auth!.userId,
        parseCreateCycleInput(request.body),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateEndDate: RequestHandler = async (request, response) => {
    response.json({
      cycle: await this.loveCareService.updateEndDate(
        request.auth!.userId,
        String(request.params.cycleId ?? ''),
        parseCycleEndInput(request.body).periodEndDate,
      ),
    })
  }

  remove: RequestHandler = async (request, response) => {
    await this.loveCareService.remove(
      request.auth!.userId,
      String(request.params.cycleId ?? ''),
    )
    response.status(204).end()
  }
}
