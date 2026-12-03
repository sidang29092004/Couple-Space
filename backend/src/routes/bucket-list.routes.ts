import { Router } from 'express'
import { BucketListController } from '../controllers/bucket-list.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const bucketListRouter = Router()
const controller = new BucketListController()

bucketListRouter.use(requireAuth)
bucketListRouter.get('/', controller.list)
bucketListRouter.post('/', controller.createList)
bucketListRouter.patch('/', controller.updateList)
bucketListRouter.post('/items', controller.createItem)
bucketListRouter.patch('/items/:itemId', controller.updateItem)
bucketListRouter.delete('/items/:itemId', controller.archiveItem)
bucketListRouter.post('/items/:itemId/evidence', controller.addEvidence)
bucketListRouter.get(
  '/items/:itemId/evidence/:evidenceId/content',
  controller.evidenceContent,
)
bucketListRouter.delete(
  '/items/:itemId/evidence/:evidenceId',
  controller.deleteEvidence,
)
bucketListRouter.post('/challenges', controller.createChallenge)
bucketListRouter.patch('/challenges/:challengeId', controller.updateChallenge)

export { bucketListRouter }
