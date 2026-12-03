import type { RequestHandler } from 'express'
import { DatesService } from '../services/dates.service.js'
import { parseIdempotencyKey } from '../services/idempotency.service.js'
import { parseObjectInput } from '../validators/auth.validators.js'
import {
  parseCreateDatePlan,
  parseCreateDatePlace,
  parseDatePlaceFilters,
  parseDatePlaceId,
  parseDatePlanId,
  parseDatePlanStatus,
  parseReviewInput,
  parseUpdateDatePlan,
  parseUpdateDatePlace,
} from '../validators/dates.validators.js'

export class DatesController {
  constructor(private readonly datesService = new DatesService()) {}

  listPlaces: RequestHandler = async (request, response) => {
    response.json({
      places: await this.datesService.listPlaces(
        request.auth!.userId,
        parseDatePlaceFilters(request.query),
      ),
    })
  }

  listSavedPlaces: RequestHandler = async (request, response) => {
    response.json({
      savedPlaces: await this.datesService.listSavedPlaces(request.auth!.userId),
    })
  }

  createPlace: RequestHandler = async (request, response) => {
    response.status(201).json({
      place: await this.datesService.createPlace(
        request.auth!.userId,
        parseCreateDatePlace(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updatePlace: RequestHandler = async (request, response) => {
    response.json({
      place: await this.datesService.updatePlace(
        request.auth!.userId,
        parseDatePlaceId(request.params.placeId),
        parseUpdateDatePlace(parseObjectInput(request.body)),
      ),
    })
  }

  archivePlace: RequestHandler = async (request, response) => {
    await this.datesService.archivePlace(
      request.auth!.userId,
      parseDatePlaceId(request.params.placeId),
    )
    response.status(204).end()
  }

  savePlace: RequestHandler = async (request, response) => {
    await this.datesService.savePlace(
      request.auth!.userId,
      parseDatePlaceId(request.params.placeId),
    )
    response.status(204).end()
  }

  removeSavedPlace: RequestHandler = async (request, response) => {
    await this.datesService.removeSavedPlace(
      request.auth!.userId,
      parseDatePlaceId(request.params.placeId),
    )
    response.status(204).end()
  }

  saveReview: RequestHandler = async (request, response) => {
    response.json({
      review: await this.datesService.saveReview(
        request.auth!.userId,
        parseDatePlaceId(request.params.placeId),
        parseReviewInput(parseObjectInput(request.body)),
      ),
    })
  }

  recommendations: RequestHandler = async (request, response) => {
    response.json({
      places: await this.datesService.getRecommendations(request.auth!.userId),
    })
  }

  randomPlace: RequestHandler = async (request, response) => {
    response.json({
      place: await this.datesService.chooseRandomPlace(
        request.auth!.userId,
        parseDatePlaceFilters(request.query),
      ),
    })
  }

  listPlans: RequestHandler = async (request, response) => {
    response.json({
      plans: await this.datesService.listPlans(
        request.auth!.userId,
        parseDatePlanStatus(request.query.status),
      ),
    })
  }

  history: RequestHandler = async (request, response) => {
    response.json({
      plans: await this.datesService.listPlans(request.auth!.userId, 'COMPLETED'),
    })
  }

  createPlan: RequestHandler = async (request, response) => {
    response.status(201).json({
      plan: await this.datesService.createPlan(
        request.auth!.userId,
        parseCreateDatePlan(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updatePlan: RequestHandler = async (request, response) => {
    response.json({
      plan: await this.datesService.updatePlan(
        request.auth!.userId,
        parseDatePlanId(request.params.planId),
        parseUpdateDatePlan(parseObjectInput(request.body)),
      ),
    })
  }

  removePlan: RequestHandler = async (request, response) => {
    await this.datesService.removePlan(
      request.auth!.userId,
      parseDatePlanId(request.params.planId),
    )
    response.status(204).end()
  }
}
