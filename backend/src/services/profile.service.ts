import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { toSafeUser } from '../utils/user-response.js'

function parseBirthDate(value: unknown): Date | null {
  if (value === null || value === '') return null
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(400, 'INVALID_BIRTH_DATE', 'Ngày sinh phải theo định dạng YYYY-MM-DD.')
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(400, 'INVALID_BIRTH_DATE', 'Ngày sinh không hợp lệ.')
  }
  if (date.getTime() > Date.now()) {
    throw new AppError(400, 'INVALID_BIRTH_DATE', 'Ngày sinh không thể nằm trong tương lai.')
  }
  return date
}

export class ProfileService {
  async get(userId: string) {
    const user = await getPrismaClient().user.findFirst({
      where: { id: userId, deletedAt: null },
    })
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.')
    return toSafeUser(user)
  }

  async update(
    userId: string,
    input: { displayName?: unknown; birthDate?: unknown },
  ) {
    const data: { displayName?: string; birthDate?: Date | null } = {}

    if (input.displayName !== undefined) {
      if (typeof input.displayName !== 'string') {
        throw new AppError(400, 'INVALID_DISPLAY_NAME', 'Tên hiển thị không hợp lệ.')
      }
      const displayName = input.displayName.trim()
      if (displayName.length < 1 || displayName.length > 80) {
        throw new AppError(400, 'INVALID_DISPLAY_NAME', 'Tên hiển thị cần có từ 1 đến 80 ký tự.')
      }
      data.displayName = displayName
    }

    if (input.birthDate !== undefined) data.birthDate = parseBirthDate(input.birthDate)
    if (Object.keys(data).length === 0) {
      throw new AppError(400, 'EMPTY_PROFILE_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
    }

    const user = await getPrismaClient().user.update({
      where: { id: userId },
      data,
    })
    return toSafeUser(user)
  }
}
