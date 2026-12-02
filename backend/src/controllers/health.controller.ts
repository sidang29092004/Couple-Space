import type { Request, Response } from 'express'
import { HealthService } from '../services/health.service.js'

export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  getHealth = (_request: Request, response: Response): void => {
    response.status(200).json(this.healthService.getStatus())
  }
}
