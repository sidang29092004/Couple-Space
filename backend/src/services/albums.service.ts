import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { createIdempotently } from './idempotency.service.js'
import {
  assertUuid,
  getActiveCouple,
  parseDateOnly,
  parseNullableText,
  parseText,
  parseVisibility,
  visibleToUser,
} from './shared-space-access.js'

const maxPhotoBytes = 5 * 1024 * 1024
const acceptedImageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const

function decodeImage(
  value: unknown,
  mimeValue: unknown,
): { data: Buffer; mimeType: string } {
  if (typeof value !== 'string' || typeof mimeValue !== 'string') {
    throw new AppError(400, 'INVALID_IMAGE', 'Hãy chọn một tệp ảnh hợp lệ.')
  }
  if (!(acceptedImageTypes as readonly string[]).includes(mimeValue)) {
    throw new AppError(
      400,
      'UNSUPPORTED_IMAGE_TYPE',
      'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.',
    )
  }
  if (
    value.length > Math.ceil(maxPhotoBytes / 3) * 4 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)
  ) {
    throw new AppError(400, 'INVALID_IMAGE', 'Tệp ảnh không hợp lệ hoặc vượt quá 5 MB.')
  }
  const data = Buffer.from(value, 'base64')
  if (data.length === 0 || data.length > maxPhotoBytes) {
    throw new AppError(400, 'IMAGE_TOO_LARGE', 'Ảnh cần có dung lượng tối đa 5 MB.')
  }

  const isJpeg =
    mimeValue === 'image/jpeg' &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  const isPng =
    mimeValue === 'image/png' &&
    data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const isWebp =
    mimeValue === 'image/webp' &&
    data.subarray(0, 4).toString('ascii') === 'RIFF' &&
    data.subarray(8, 12).toString('ascii') === 'WEBP'
  if (!isJpeg && !isPng && !isWebp) {
    throw new AppError(
      400,
      'INVALID_IMAGE',
      'Nội dung tệp không khớp với định dạng ảnh đã chọn.',
    )
  }
  return { data, mimeType: mimeValue }
}

function cleanFilename(value: unknown): string {
  if (typeof value !== 'string') return 'anh'
  const leaf = value.trim().split(/[\\/]/).pop() ?? ''
  const safe = [...leaf]
    .filter((character) => {
      const code = character.charCodeAt(0)
      return code >= 0x20 && !(code >= 0x7f && code <= 0x9f)
    })
    .join('')
    .slice(0, 255)
  return safe || 'anh'
}

function photoResponse(photo: {
  id: string
  albumId: string
  uploadedById: string
  filename: string
  mimeType: string
  byteSize: number
  caption: string | null
  takenAt: Date | null
  isFavorite: boolean
  createdAt: Date
}) {
  return {
    id: photo.id,
    albumId: photo.albumId,
    uploadedById: photo.uploadedById,
    filename: photo.filename,
    mimeType: photo.mimeType,
    byteSize: photo.byteSize,
    caption: photo.caption,
    takenAt: photo.takenAt?.toISOString().slice(0, 10) ?? null,
    isFavorite: photo.isFavorite,
    createdAt: photo.createdAt.toISOString(),
    imageUrl: `/api/v1/albums/${photo.albumId}/photos/${photo.id}/content`,
  }
}

export class AlbumsService {
  async list(userId: string) {
    const coupleId = await getActiveCouple(userId)
    const albums = await getPrismaClient().album.findMany({
      where: { coupleId, ...visibleToUser(userId) },
      orderBy: [{ updatedAt: 'desc' }],
      include: {
        createdBy: { select: { id: true, displayName: true } },
        _count: { select: { photos: true } },
        photos: {
          orderBy: [{ isFavorite: 'desc' }, { createdAt: 'desc' }],
          take: 1,
          select: {
            id: true,
            uploadedById: true,
            caption: true,
            mimeType: true,
            byteSize: true,
            takenAt: true,
            isFavorite: true,
            createdAt: true,
          },
        },
      },
    })
    return albums.map((album) => ({
      id: album.id,
      name: album.name,
      description: album.description,
      visibility: album.visibility,
      photoCount: album._count.photos,
      createdAt: album.createdAt.toISOString(),
      updatedAt: album.updatedAt.toISOString(),
      createdBy: album.createdBy,
      coverPhoto: album.photos[0]
        ? photoResponse({ ...album.photos[0], albumId: album.id, filename: '' })
        : null,
    }))
  }

  async create(userId: string, input: Record<string, unknown>, idempotencyKey: string) {
    const coupleId = await getActiveCouple(userId)
    const data = {
      coupleId,
      createdById: userId,
      name: parseText(input.name, 'Tên album', 100, true)!,
      description: parseText(input.description, 'Mô tả album', 1000),
      visibility: parseVisibility(input.visibility),
    }
    const include = { createdBy: { select: { id: true, displayName: true } } }
    const album = await createIdempotently({
      userId,
      scope: 'albums:create',
      key: idempotencyKey,
      payload: input,
      create: (transaction) => transaction.album.create({ data, include }),
      find: (transaction, id) =>
        transaction.album.findFirst({
          where: { id, coupleId, createdById: userId },
          include,
        }),
    })
    return {
      ...album,
      createdAt: album.createdAt.toISOString(),
      updatedAt: album.updatedAt.toISOString(),
    }
  }

  async update(userId: string, albumId: string, input: Record<string, unknown>) {
    assertUuid(albumId, 'album')
    const coupleId = await getActiveCouple(userId)
    const album = await getPrismaClient().album.findFirst({
      where: { id: albumId, coupleId, ...visibleToUser(userId) },
      select: { id: true, createdById: true },
    })
    if (!album) throw new AppError(404, 'ALBUM_NOT_FOUND', 'Không tìm thấy album này.')

    const data: {
      name?: string
      description?: string | null
      visibility?: 'PRIVATE' | 'SHARED'
    } = {}
    if (input.name !== undefined)
      data.name = parseText(input.name, 'Tên album', 100, true)!
    if (input.description !== undefined)
      data.description =
        parseNullableText(input.description, 'Mô tả album', 1000) ?? null
    if (input.visibility !== undefined) {
      if (album.createdById !== userId && input.visibility !== 'SHARED') {
        throw new AppError(
          403,
          'CANNOT_CHANGE_PRIVACY',
          'Chỉ người tạo mới có thể chuyển album sang riêng tư.',
        )
      }
      data.visibility = parseVisibility(input.visibility)
    }
    if (Object.keys(data).length === 0) {
      throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
    }
    const updated = await getPrismaClient().album.update({
      where: { id: album.id },
      data,
    })
    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    }
  }

  async remove(userId: string, albumId: string) {
    assertUuid(albumId, 'album')
    const coupleId = await getActiveCouple(userId)
    const result = await getPrismaClient().album.deleteMany({
      where: { id: albumId, coupleId, createdById: userId },
    })
    if (result.count !== 1)
      throw new AppError(404, 'ALBUM_NOT_FOUND', 'Không tìm thấy album của bạn.')
  }

  async listPhotos(userId: string, albumId: string) {
    assertUuid(albumId, 'album')
    const coupleId = await getActiveCouple(userId)
    const album = await getPrismaClient().album.findFirst({
      where: { id: albumId, coupleId, ...visibleToUser(userId) },
      select: { id: true },
    })
    if (!album) throw new AppError(404, 'ALBUM_NOT_FOUND', 'Không tìm thấy album này.')
    const photos = await getPrismaClient().photo.findMany({
      where: { albumId: album.id },
      orderBy: [{ takenAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        albumId: true,
        uploadedById: true,
        filename: true,
        mimeType: true,
        byteSize: true,
        caption: true,
        takenAt: true,
        isFavorite: true,
        createdAt: true,
      },
    })
    return photos.map(photoResponse)
  }

  async addPhoto(
    userId: string,
    albumId: string,
    input: Record<string, unknown>,
    idempotencyKey: string,
  ) {
    assertUuid(albumId, 'album')
    const coupleId = await getActiveCouple(userId)
    const album = await getPrismaClient().album.findFirst({
      where: { id: albumId, coupleId, ...visibleToUser(userId) },
      select: { id: true },
    })
    if (!album) throw new AppError(404, 'ALBUM_NOT_FOUND', 'Không tìm thấy album này.')
    const { data: imageData, mimeType } = decodeImage(
      input.contentBase64,
      input.mimeType,
    )
    const takenAt = parseDateOnly(input.takenAt, 'Ngày chụp')
    if (takenAt && takenAt.getTime() > Date.now()) {
      throw new AppError(
        400,
        'INVALID_DATE',
        'Ngày chụp không thể nằm trong tương lai.',
      )
    }
    const data = {
      albumId: album.id,
      uploadedById: userId,
      filename: cleanFilename(input.filename),
      mimeType,
      byteSize: imageData.byteLength,
      data: Uint8Array.from(imageData),
      caption: parseText(input.caption, 'Chú thích', 500),
      takenAt,
    }
    const select = {
      id: true,
      albumId: true,
      uploadedById: true,
      filename: true,
      mimeType: true,
      byteSize: true,
      caption: true,
      takenAt: true,
      isFavorite: true,
      createdAt: true,
    }
    const photo = await createIdempotently({
      userId,
      scope: `albums:${album.id}:photos:create`,
      key: idempotencyKey,
      payload: input,
      create: (transaction) => transaction.photo.create({ data, select }),
      find: (transaction, id) =>
        transaction.photo.findFirst({
          where: { id, albumId: album.id, uploadedById: userId },
          select,
        }),
    })
    return photoResponse(photo)
  }

  async updatePhoto(
    userId: string,
    albumId: string,
    photoId: string,
    input: Record<string, unknown>,
  ) {
    assertUuid(albumId, 'album')
    assertUuid(photoId, 'ảnh')
    const coupleId = await getActiveCouple(userId)
    const photo = await getPrismaClient().photo.findFirst({
      where: { id: photoId, albumId, album: { coupleId, ...visibleToUser(userId) } },
      select: { id: true, albumId: true },
    })
    if (!photo) throw new AppError(404, 'PHOTO_NOT_FOUND', 'Không tìm thấy ảnh này.')

    const data: {
      caption?: string | null
      isFavorite?: boolean
      takenAt?: Date | null
    } = {}
    if (input.caption !== undefined)
      data.caption = parseNullableText(input.caption, 'Chú thích', 500) ?? null
    if (input.takenAt !== undefined) {
      data.takenAt = parseDateOnly(input.takenAt, 'Ngày chụp')
      if (data.takenAt && data.takenAt.getTime() > Date.now()) {
        throw new AppError(
          400,
          'INVALID_DATE',
          'Ngày chụp không thể nằm trong tương lai.',
        )
      }
    }
    if (input.isFavorite !== undefined) {
      if (typeof input.isFavorite !== 'boolean') {
        throw new AppError(
          400,
          'INVALID_FAVORITE_STATE',
          'Trạng thái yêu thích không hợp lệ.',
        )
      }
      data.isFavorite = input.isFavorite
    }
    if (Object.keys(data).length === 0) {
      throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
    }
    const updated = await getPrismaClient().photo.update({
      where: { id: photo.id },
      data,
      select: {
        id: true,
        albumId: true,
        uploadedById: true,
        filename: true,
        mimeType: true,
        byteSize: true,
        caption: true,
        takenAt: true,
        isFavorite: true,
        createdAt: true,
      },
    })
    return photoResponse(updated)
  }

  async removePhoto(userId: string, albumId: string, photoId: string) {
    assertUuid(albumId, 'album')
    assertUuid(photoId, 'ảnh')
    const coupleId = await getActiveCouple(userId)
    const result = await getPrismaClient().photo.deleteMany({
      where: {
        id: photoId,
        albumId,
        uploadedById: userId,
        album: { coupleId, ...visibleToUser(userId) },
      },
    })
    if (result.count !== 1)
      throw new AppError(404, 'PHOTO_NOT_FOUND', 'Không tìm thấy ảnh của bạn.')
  }

  async getPhotoContent(userId: string, albumId: string, photoId: string) {
    assertUuid(albumId, 'album')
    assertUuid(photoId, 'ảnh')
    const coupleId = await getActiveCouple(userId)
    const photo = await getPrismaClient().photo.findFirst({
      where: { id: photoId, albumId, album: { coupleId, ...visibleToUser(userId) } },
      select: { data: true, mimeType: true, filename: true },
    })
    if (!photo) throw new AppError(404, 'PHOTO_NOT_FOUND', 'Không tìm thấy ảnh này.')
    return { ...photo, data: Buffer.from(photo.data) }
  }
}
