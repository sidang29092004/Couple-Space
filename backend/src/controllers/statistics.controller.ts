import type { RequestHandler } from 'express'
import { StatisticsService } from '../services/statistics.service.js'

export class StatisticsController {
  constructor(private readonly statisticsService = new StatisticsService()) {}

  getSummary: RequestHandler = async (request, response) => {
    response.json(await this.statisticsService.getSummary(request.auth!.userId))
  }
}
