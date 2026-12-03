import type { RequestHandler } from 'express'
import { parseIdempotencyKey } from '../services/idempotency.service.js'
import { LoveCareService } from '../services/love-care.service.js'
import {
  parseCareMonth,
  parseCareNoteId,
  parseCreateCycleInput,
  parseLoveCareSettingsInput,
  parseCycleEndInput,
  parseUpsertCareNoteInput,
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

  insights: RequestHandler = async (request, response) => {
    response.json({ insights: await this.loveCareService.insights(request.auth!.userId) })
  }

  notes: RequestHandler = async (request, response) => {
    response.json({
      notes: await this.loveCareService.getNotes(
        request.auth!.userId,
        parseCareMonth(request.query.month),
      ),
    })
  }

  upsertNote: RequestHandler = async (request, response) => {
    response.json({
      note: await this.loveCareService.upsertNote(
        request.auth!.userId,
        parseUpsertCareNoteInput(request.body),
      ),
    })
  }

  removeNote: RequestHandler = async (request, response) => {
    await this.loveCareService.removeNote(
      request.auth!.userId,
      parseCareNoteId(request.params.noteId),
    )
    response.status(204).end()
  }

  settings: RequestHandler = async (request, response) => {
    response.json({ settings: await this.loveCareService.getSettings(request.auth!.userId) })
  }

  updateSettings: RequestHandler = async (request, response) => {
    response.json({
      settings: await this.loveCareService.updateSettings(
        request.auth!.userId,
        parseLoveCareSettingsInput(request.body),
      ),
    })
  }

  sharedSummary: RequestHandler = async (request, response) => {
    response.json(await this.loveCareService.getSharedSummary(request.auth!.userId))
  }
}
