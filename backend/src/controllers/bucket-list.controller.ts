import type { RequestHandler } from 'express'
import { BucketListService } from '../services/bucket-list.service.js'
import { parseIdempotencyKey } from '../services/idempotency.service.js'
import { parseObjectInput } from '../validators/auth.validators.js'
import {
  parseAddBucketEvidence,
  parseBucketChallengeId,
  parseBucketChallengeStatus,
  parseBucketEvidenceId,
  parseBucketItemFilters,
  parseBucketItemId,
  parseCreateBucketChallenge,
  parseCreateBucketItem,
  parseCreateBucketList,
  parseUpdateBucketItem,
  parseUpdateBucketList,
} from '../validators/bucket-list.validators.js'

export class BucketListController {
  constructor(private readonly bucketListService = new BucketListService()) {}

  list: RequestHandler = async (request, response) => {
    response.json({
      ...(await this.bucketListService.list(
        request.auth!.userId,
        parseBucketItemFilters(request.query),
      )),
    })
  }

  createList: RequestHandler = async (request, response) => {
    response.status(201).json({
      bucketList: await this.bucketListService.createList(
        request.auth!.userId,
        parseCreateBucketList(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateList: RequestHandler = async (request, response) => {
    response.json({
      bucketList: await this.bucketListService.updateList(
        request.auth!.userId,
        parseUpdateBucketList(parseObjectInput(request.body)),
      ),
    })
  }

  createItem: RequestHandler = async (request, response) => {
    response.status(201).json({
      item: await this.bucketListService.createItem(
        request.auth!.userId,
        parseCreateBucketItem(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateItem: RequestHandler = async (request, response) => {
    response.json({
      item: await this.bucketListService.updateItem(
        request.auth!.userId,
        parseBucketItemId(request.params.itemId),
        parseUpdateBucketItem(parseObjectInput(request.body)),
      ),
    })
  }

  archiveItem: RequestHandler = async (request, response) => {
    await this.bucketListService.archiveItem(
      request.auth!.userId,
      parseBucketItemId(request.params.itemId),
    )
    response.status(204).end()
  }

  addEvidence: RequestHandler = async (request, response) => {
    response.status(201).json({
      evidence: await this.bucketListService.addEvidence(
        request.auth!.userId,
        parseBucketItemId(request.params.itemId),
        parseAddBucketEvidence(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  evidenceContent: RequestHandler = async (request, response) => {
    const evidence = await this.bucketListService.getEvidence(
      request.auth!.userId,
      parseBucketItemId(request.params.itemId),
      parseBucketEvidenceId(request.params.evidenceId),
    )
    response.setHeader('Content-Type', evidence.mimeType)
    response.setHeader('Content-Length', evidence.byteSize)
    response.setHeader('Content-Disposition', 'inline')
    response.setHeader('Cache-Control', 'private, no-store')
    response.send(evidence.data)
  }

  deleteEvidence: RequestHandler = async (request, response) => {
    await this.bucketListService.deleteEvidence(
      request.auth!.userId,
      parseBucketItemId(request.params.itemId),
      parseBucketEvidenceId(request.params.evidenceId),
    )
    response.status(204).end()
  }

  createChallenge: RequestHandler = async (request, response) => {
    response.status(201).json({
      challenge: await this.bucketListService.createChallenge(
        request.auth!.userId,
        parseCreateBucketChallenge(parseObjectInput(request.body)),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateChallenge: RequestHandler = async (request, response) => {
    const body = parseObjectInput(request.body)
    response.json({
      challenge: await this.bucketListService.updateChallengeStatus(
        request.auth!.userId,
        parseBucketChallengeId(request.params.challengeId),
        parseBucketChallengeStatus(body.status),
      ),
    })
  }
}
