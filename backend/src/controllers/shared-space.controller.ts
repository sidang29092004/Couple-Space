import type { RequestHandler } from 'express'
import { AlbumsService } from '../services/albums.service.js'
import { CalendarService } from '../services/calendar.service.js'
import { MemoriesService } from '../services/memories.service.js'
import { SharedSpaceService } from '../services/shared-space.service.js'
import { parseIdempotencyKey } from '../services/idempotency.service.js'
import { parseObjectInput } from '../validators/auth.validators.js'

export class SharedSpaceController {
  constructor(
    private readonly sharedSpaceService = new SharedSpaceService(),
    private readonly memoriesService = new MemoriesService(),
    private readonly calendarService = new CalendarService(),
    private readonly albumsService = new AlbumsService(),
  ) {}

  dashboard: RequestHandler = async (request, response) => {
    response.json({
      dashboard: await this.sharedSpaceService.getDashboard(request.auth!.userId),
    })
  }

  listMemories: RequestHandler = async (request, response) => {
    response.json({
      memories: await this.memoriesService.list(
        request.auth!.userId,
        {
          kind: request.query.kind,
          search: request.query.search,
          authorId: request.query.authorId,
          category: request.query.category,
        },
      ),
    })
  }

  createMemory: RequestHandler = async (request, response) => {
    response.status(201).json({
      memory: await this.memoriesService.create(
        request.auth!.userId,
        parseObjectInput(request.body),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateMemory: RequestHandler = async (request, response) => {
    response.json({
      memory: await this.memoriesService.update(
        request.auth!.userId,
        String(request.params.memoryId ?? ''),
        parseObjectInput(request.body),
      ),
    })
  }

  deleteMemory: RequestHandler = async (request, response) => {
    await this.memoriesService.remove(
      request.auth!.userId,
      String(request.params.memoryId ?? ''),
    )
    response.status(204).end()
  }

  listEvents: RequestHandler = async (request, response) => {
    response.json({
      events: await this.calendarService.list(request.auth!.userId, request.query),
    })
  }

  createEvent: RequestHandler = async (request, response) => {
    response.status(201).json({
      event: await this.calendarService.create(
        request.auth!.userId,
        parseObjectInput(request.body),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateEvent: RequestHandler = async (request, response) => {
    response.json({
      event: await this.calendarService.update(
        request.auth!.userId,
        String(request.params.eventId ?? ''),
        parseObjectInput(request.body),
      ),
    })
  }

  deleteEvent: RequestHandler = async (request, response) => {
    await this.calendarService.remove(
      request.auth!.userId,
      String(request.params.eventId ?? ''),
    )
    response.status(204).end()
  }

  listAlbums: RequestHandler = async (request, response) => {
    response.json({ albums: await this.albumsService.list(request.auth!.userId) })
  }

  createAlbum: RequestHandler = async (request, response) => {
    response.status(201).json({
      album: await this.albumsService.create(
        request.auth!.userId,
        parseObjectInput(request.body),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updateAlbum: RequestHandler = async (request, response) => {
    response.json({
      album: await this.albumsService.update(
        request.auth!.userId,
        String(request.params.albumId ?? ''),
        parseObjectInput(request.body),
      ),
    })
  }

  deleteAlbum: RequestHandler = async (request, response) => {
    await this.albumsService.remove(
      request.auth!.userId,
      String(request.params.albumId ?? ''),
    )
    response.status(204).end()
  }

  listPhotos: RequestHandler = async (request, response) => {
    response.json({
      photos: await this.albumsService.listPhotos(
        request.auth!.userId,
        String(request.params.albumId ?? ''),
      ),
    })
  }

  createPhoto: RequestHandler = async (request, response) => {
    response.status(201).json({
      photo: await this.albumsService.addPhoto(
        request.auth!.userId,
        String(request.params.albumId ?? ''),
        parseObjectInput(request.body),
        parseIdempotencyKey(request.get('Idempotency-Key')),
      ),
    })
  }

  updatePhoto: RequestHandler = async (request, response) => {
    response.json({
      photo: await this.albumsService.updatePhoto(
        request.auth!.userId,
        String(request.params.albumId ?? ''),
        String(request.params.photoId ?? ''),
        parseObjectInput(request.body),
      ),
    })
  }

  deletePhoto: RequestHandler = async (request, response) => {
    await this.albumsService.removePhoto(
      request.auth!.userId,
      String(request.params.albumId ?? ''),
      String(request.params.photoId ?? ''),
    )
    response.status(204).end()
  }

  photoContent: RequestHandler = async (request, response) => {
    const photo = await this.albumsService.getPhotoContent(
      request.auth!.userId,
      String(request.params.albumId ?? ''),
      String(request.params.photoId ?? ''),
    )
    response.setHeader('Content-Type', photo.mimeType)
    response.setHeader('Content-Length', photo.data.byteLength)
    response.setHeader('Cache-Control', 'private, no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.send(photo.data)
  }
}
