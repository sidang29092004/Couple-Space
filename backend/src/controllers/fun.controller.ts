import type { RequestHandler } from 'express'
import { parseIdempotencyKey } from '../services/idempotency.service.js'
import { FunService } from '../services/fun.service.js'
import { parseObjectInput } from '../validators/auth.validators.js'
import {
  parseCreateFunChallenge,
  parseFunChallengeId,
  parseFunChallengeStatus,
} from '../validators/fun.validators.js'

export class FunController {
  constructor(private readonly funService = new FunService()) {}

  profile: RequestHandler = async (request, response) => {
    response.json({ funProfile: await this.funService.getProfile(request.auth!.userId) })
  }

  listChallenges: RequestHandler = async (request, response) => {
    response.json({ challenges: await this.funService.listChallenges(request.auth!.userId) })
  }

  createChallenge: RequestHandler = async (request, response) => {
    response.status(201).json({
      challenge: await this.funService.createChallenge(
        request.auth!.userId,
        parseCreateFunChallenge(request.body),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateChallenge: RequestHandler = async (request, response) => {
    response.json({
      challenge: await this.funService.updateChallenge(
        request.auth!.userId,
        parseFunChallengeId(request.params.challengeId),
        parseFunChallengeStatus(parseObjectInput(request.body)),
      ),
    })
  }
}
