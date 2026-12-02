import type { HealthStatus } from '../interfaces/health.interfaces.js'

export class HealthService {
  getStatus(): HealthStatus {
    return {
      status: 'ok',
      service: 'couple-space-api',
      timestamp: new Date().toISOString(),
    }
  }
}
