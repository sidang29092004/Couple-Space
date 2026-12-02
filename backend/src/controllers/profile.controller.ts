import type { RequestHandler } from 'express'
import { ProfileService } from '../services/profile.service.js'
import { parseObjectInput } from '../validators/auth.validators.js'

export class ProfileController {
  constructor(private readonly profileService = new ProfileService()) {}

  get: RequestHandler = async (request, response) => {
    response.json({ profile: await this.profileService.get(request.auth!.userId) })
  }

  update: RequestHandler = async (request, response) => {
    const body = parseObjectInput(request.body)
    response.json({
      profile: await this.profileService.update(request.auth!.userId, {
        displayName: body.displayName,
        birthDate: body.birthDate,
      }),
    })
  }
}
