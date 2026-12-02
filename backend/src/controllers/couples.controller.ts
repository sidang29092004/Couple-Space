import type { RequestHandler } from 'express'
import { CouplesService } from '../services/couples.service.js'
import { parseObjectInput } from '../validators/auth.validators.js'

export class CouplesController {
  constructor(private readonly couplesService = new CouplesService()) {}

  getCurrent: RequestHandler = async (request, response) => {
    response.json({
      couple: await this.couplesService.getCurrent(request.auth!.userId),
    })
  }

  updateRelationshipStartDate: RequestHandler = async (request, response) => {
    const body = parseObjectInput(request.body)
    response.json({
      couple: await this.couplesService.updateRelationshipStartDate(
        request.auth!.userId,
        body.relationshipStartDate,
      ),
    })
  }

  create: RequestHandler = async (request, response) => {
    const body = parseObjectInput(request.body)
    response.status(201).json({
      couple: await this.couplesService.create(request.auth!.userId, body.name),
    })
  }

  createInvitation: RequestHandler = async (request, response) => {
    response
      .status(201)
      .json({
        invitation: await this.couplesService.createInvitation(request.auth!.userId),
      })
  }

  previewInvitation: RequestHandler = async (request, response) => {
    response.json({
      invitation: await this.couplesService.previewInvitation(
        request.auth!.userId,
        String(request.params.token ?? ''),
      ),
    })
  }

  acceptInvitation: RequestHandler = async (request, response) => {
    response.json({
      couple: await this.couplesService.acceptInvitation(
        request.auth!.userId,
        String(request.params.token ?? ''),
      ),
    })
  }

  declineInvitation: RequestHandler = async (request, response) => {
    await this.couplesService.declineInvitation(
      request.auth!.userId,
      String(request.params.token ?? ''),
    )
    response.status(204).end()
  }

  revokeInvitation: RequestHandler = async (request, response) => {
    await this.couplesService.revokeInvitation(
      request.auth!.userId,
      String(request.params.invitationId ?? ''),
    )
    response.status(204).end()
  }

  unlink: RequestHandler = async (request, response) => {
    await this.couplesService.unlink(request.auth!.userId)
    response.status(204).end()
  }
}
