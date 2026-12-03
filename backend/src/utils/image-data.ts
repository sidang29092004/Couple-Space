import { AppError } from './app-error.js'

export const maxImageBytes = 5 * 1024 * 1024
const acceptedImageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const

export function decodeImage(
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
    value.length > Math.ceil(maxImageBytes / 3) * 4 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)
  ) {
    throw new AppError(400, 'INVALID_IMAGE', 'Tệp ảnh không hợp lệ hoặc vượt quá 5 MB.')
  }
  const data = Buffer.from(value, 'base64')
  if (data.length === 0 || data.length > maxImageBytes) {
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

export function cleanImageFilename(value: unknown): string {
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
