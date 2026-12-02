import { AppError } from '../utils/app-error.js'

export interface RegisterInput {
  email: string
  password: string
  displayName: string
  birthDate: Date | null
}

function objectInput(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_REQUEST', 'Dữ liệu gửi lên không hợp lệ.')
  }
  return value as Record<string, unknown>
}

function parseEmail(value: unknown): string {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_EMAIL', 'Hãy nhập email hợp lệ.')
  }
  const email = value.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, 'INVALID_EMAIL', 'Hãy nhập email hợp lệ.')
  }
  return email
}

function parseBirthDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === '') return null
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

export function parseRegisterInput(value: unknown): RegisterInput {
  const body = objectInput(value)
  const password = body.password
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new AppError(
      400,
      'INVALID_PASSWORD',
      'Mật khẩu cần có ít nhất 8 ký tự và tối đa 72 byte.',
    )
  }

  if (typeof body.displayName !== 'string') {
    throw new AppError(400, 'INVALID_DISPLAY_NAME', 'Hãy nhập tên hiển thị.')
  }
  const displayName = body.displayName.trim()
  if (displayName.length < 1 || displayName.length > 80) {
    throw new AppError(400, 'INVALID_DISPLAY_NAME', 'Tên hiển thị cần có từ 1 đến 80 ký tự.')
  }

  return {
    email: parseEmail(body.email),
    password,
    displayName,
    birthDate: parseBirthDate(body.birthDate),
  }
}

export function parseLoginInput(value: unknown): { email: string; password: string } {
  const body = objectInput(value)
  if (typeof body.password !== 'string' || body.password.length === 0 || Buffer.byteLength(body.password, 'utf8') > 72) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Hãy nhập mật khẩu hợp lệ.')
  }
  return { email: parseEmail(body.email), password: body.password }
}

export function parsePasswordChangeInput(value: unknown): {
  currentPassword: string
  newPassword: string
} {
  const body = objectInput(value)
  if (
    typeof body.currentPassword !== 'string' ||
    body.currentPassword.length === 0 ||
    Buffer.byteLength(body.currentPassword, 'utf8') > 72
  ) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Hãy nhập mật khẩu hiện tại hợp lệ.')
  }
  if (
    typeof body.newPassword !== 'string' ||
    body.newPassword.length < 8 ||
    Buffer.byteLength(body.newPassword, 'utf8') > 72
  ) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Mật khẩu mới cần có ít nhất 8 ký tự và tối đa 72 byte.')
  }
  if (body.newPassword === body.currentPassword) {
    throw new AppError(400, 'PASSWORD_UNCHANGED', 'Mật khẩu mới phải khác mật khẩu hiện tại.')
  }
  return { currentPassword: body.currentPassword, newPassword: body.newPassword }
}

export function parseObjectInput(value: unknown): Record<string, unknown> {
  return objectInput(value)
}
