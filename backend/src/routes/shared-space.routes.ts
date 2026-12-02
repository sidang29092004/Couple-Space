import { Router } from 'express'
import { SharedSpaceController } from '../controllers/shared-space.controller.js'
import { requireAuth } from '../middlewares/auth.middleware.js'

const sharedSpaceRouter = Router()
const controller = new SharedSpaceController()

sharedSpaceRouter.use(['/dashboard', '/memories', '/calendar', '/albums'], requireAuth)
sharedSpaceRouter.get('/dashboard', controller.dashboard)
sharedSpaceRouter.get('/memories', controller.listMemories)
sharedSpaceRouter.post('/memories', controller.createMemory)
sharedSpaceRouter.patch('/memories/:memoryId', controller.updateMemory)
sharedSpaceRouter.delete('/memories/:memoryId', controller.deleteMemory)
sharedSpaceRouter.get('/calendar/events', controller.listEvents)
sharedSpaceRouter.post('/calendar/events', controller.createEvent)
sharedSpaceRouter.patch('/calendar/events/:eventId', controller.updateEvent)
sharedSpaceRouter.delete('/calendar/events/:eventId', controller.deleteEvent)
sharedSpaceRouter.get('/albums', controller.listAlbums)
sharedSpaceRouter.post('/albums', controller.createAlbum)
sharedSpaceRouter.patch('/albums/:albumId', controller.updateAlbum)
sharedSpaceRouter.delete('/albums/:albumId', controller.deleteAlbum)
sharedSpaceRouter.get('/albums/:albumId/photos', controller.listPhotos)
sharedSpaceRouter.post('/albums/:albumId/photos', controller.createPhoto)
sharedSpaceRouter.get(
  '/albums/:albumId/photos/:photoId/content',
  controller.photoContent,
)
sharedSpaceRouter.patch('/albums/:albumId/photos/:photoId', controller.updatePhoto)
sharedSpaceRouter.delete('/albums/:albumId/photos/:photoId', controller.deletePhoto)

export { sharedSpaceRouter }
