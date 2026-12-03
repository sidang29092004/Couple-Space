import type { DatePlaceCategory, DatePlanStatus } from '../generated/prisma/enums.js'
import { AppError } from '../utils/app-error.js'
import {
  assertUuid,
  parseDateTime,
  parseText,
} from '../services/shared-space-access.js'

const placeCategories: DatePlaceCategory[] = [
  'CAFE',
  'RESTAURANT',
  'ENTERTAINMENT',
  'CINEMA',
  'TRAVEL',
  'OTHER',
]
const planStatuses: DatePlanStatus[] = ['PLANNED', 'COMPLETED', 'CANCELLED']

export interface CreateDatePlaceInput {
  name: string
  category: DatePlaceCategory
  area: string
  address: string | null
  description: string | null
  minBudgetVnd: number | null
  maxBudgetVnd: number | null
  latitude: number | null
  longitude: number | null
}

export interface UpdateDatePlaceInput {
  name?: string
  category?: DatePlaceCategory
  area?: string
  address?: string | null
  description?: string | null
  minBudgetVnd?: number | null
  maxBudgetVnd?: number | null
  latitude?: number | null
  longitude?: number | null
}

export interface DatePlaceFilters {
  category?: DatePlaceCategory
  area?: string
  maxBudgetVnd?: number
  originLatitude?: number
  originLongitude?: number
  maxDistanceKm?: number
  savedOnly?: boolean
}

export interface CreateDatePlanInput {
  title: string
  scheduledAt: Date
  budgetVnd: number | null
  notes: string | null
  placeId: string | null
}

export interface UpdateDatePlanInput {
  title?: string
  scheduledAt?: Date
  budgetVnd?: number | null
  notes?: string | null
  placeId?: string | null
  status?: DatePlanStatus
}

function objectInput(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_REQUEST', 'Dữ liệu gửi lên không hợp lệ.')
  }
  return value as Record<string, unknown>
}

function parseCategory(value: unknown): DatePlaceCategory {
  if (
    typeof value === 'string' &&
    placeCategories.includes(value as DatePlaceCategory)
  ) {
    return value as DatePlaceCategory
  }
  throw new AppError(400, 'INVALID_PLACE_CATEGORY', 'Loại địa điểm không hợp lệ.')
}

function parseStatus(value: unknown): DatePlanStatus {
  if (typeof value === 'string' && planStatuses.includes(value as DatePlanStatus)) {
    return value as DatePlanStatus
  }
  throw new AppError(400, 'INVALID_PLAN_STATUS', 'Trạng thái kế hoạch không hợp lệ.')
}

function parseBudget(value: unknown, field: string): number | null {
  if (value === undefined || value === null || value === '') return null
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 1_000_000_000
  ) {
    throw new AppError(
      400,
      'INVALID_BUDGET',
      `${field} phải là số nguyên từ 0 đến 1.000.000.000 VND.`,
    )
  }
  return value
}

function parseCoordinate(value: unknown, field: string): number | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new AppError(400, 'INVALID_COORDINATES', `${field} không hợp lệ.`)
  }
  const limit = field === 'Vĩ độ' ? 90 : 180
  if (value < -limit || value > limit) {
    throw new AppError(400, 'INVALID_COORDINATES', `${field} nằm ngoài phạm vi hợp lệ.`)
  }
  return value
}

function assertBudgetRange(minBudgetVnd: number | null, maxBudgetVnd: number | null) {
  if (minBudgetVnd !== null && maxBudgetVnd !== null && maxBudgetVnd < minBudgetVnd) {
    throw new AppError(
      400,
      'INVALID_BUDGET_RANGE',
      'Ngân sách tối đa phải bằng hoặc lớn hơn mức tối thiểu.',
    )
  }
}

export function parseCreateDatePlace(value: unknown): CreateDatePlaceInput {
  const body = objectInput(value)
  const minBudgetVnd = parseBudget(body.minBudgetVnd, 'Ngân sách tối thiểu')
  const maxBudgetVnd = parseBudget(body.maxBudgetVnd, 'Ngân sách tối đa')
  const latitude = parseCoordinate(body.latitude, 'Vĩ độ')
  const longitude = parseCoordinate(body.longitude, 'Kinh độ')
  assertBudgetRange(minBudgetVnd, maxBudgetVnd)
  if ((latitude === null) !== (longitude === null)) {
    throw new AppError(400, 'INCOMPLETE_COORDINATES', 'Hãy nhập cả vĩ độ và kinh độ.')
  }

  return {
    name: parseText(body.name, 'Tên địa điểm', 120, true)!,
    category: parseCategory(body.category),
    area: parseText(body.area, 'Khu vực', 120, true)!,
    address: parseText(body.address, 'Địa chỉ', 250),
    description: parseText(body.description, 'Mô tả', 1000),
    minBudgetVnd,
    maxBudgetVnd,
    latitude,
    longitude,
  }
}

export function parseUpdateDatePlace(value: unknown): UpdateDatePlaceInput {
  const body = objectInput(value)
  const input: UpdateDatePlaceInput = {}
  if (body.name !== undefined)
    input.name = parseText(body.name, 'Tên địa điểm', 120, true)!
  if (body.category !== undefined) input.category = parseCategory(body.category)
  if (body.area !== undefined) input.area = parseText(body.area, 'Khu vực', 120, true)!
  if (body.address !== undefined)
    input.address = parseText(body.address, 'Địa chỉ', 250)
  if (body.description !== undefined)
    input.description = parseText(body.description, 'Mô tả', 1000)
  if (body.minBudgetVnd !== undefined)
    input.minBudgetVnd = parseBudget(body.minBudgetVnd, 'Ngân sách tối thiểu')
  if (body.maxBudgetVnd !== undefined)
    input.maxBudgetVnd = parseBudget(body.maxBudgetVnd, 'Ngân sách tối đa')
  if (body.latitude !== undefined)
    input.latitude = parseCoordinate(body.latitude, 'Vĩ độ')
  if (body.longitude !== undefined)
    input.longitude = parseCoordinate(body.longitude, 'Kinh độ')
  if (Object.keys(input).length === 0) {
    throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
  }
  return input
}

function parseQueryNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number | undefined {
  if (value === undefined || value === '') return undefined
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(value)
        : Number.NaN
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new AppError(400, 'INVALID_FILTER', `${field} không hợp lệ.`)
  }
  return parsed
}

export function parseDatePlaceFilters(value: unknown): DatePlaceFilters {
  const query = objectInput(value)
  const category =
    query.category === undefined || query.category === ''
      ? undefined
      : parseCategory(query.category)
  const area = parseText(query.area, 'Khu vực', 120) ?? undefined
  const maxBudgetVnd = parseQueryNumber(
    query.maxBudgetVnd,
    'Ngân sách',
    0,
    1_000_000_000,
  )
  if (maxBudgetVnd !== undefined && !Number.isSafeInteger(maxBudgetVnd)) {
    throw new AppError(400, 'INVALID_FILTER', 'Ngân sách phải là số nguyên VND.')
  }
  const originLatitude = parseQueryNumber(query.latitude, 'Vĩ độ', -90, 90)
  const originLongitude = parseQueryNumber(query.longitude, 'Kinh độ', -180, 180)
  const maxDistanceKm = parseQueryNumber(query.maxDistanceKm, 'Khoảng cách', 0.1, 500)
  if ((originLatitude === undefined) !== (originLongitude === undefined)) {
    throw new AppError(
      400,
      'INCOMPLETE_COORDINATES',
      'Hãy chọn vị trí có đủ vĩ độ và kinh độ.',
    )
  }
  if (maxDistanceKm !== undefined && originLatitude === undefined) {
    throw new AppError(
      400,
      'LOCATION_REQUIRED',
      'Hãy chọn vị trí trước khi lọc theo khoảng cách.',
    )
  }
  const savedOnly =
    query.savedOnly === undefined || query.savedOnly === ''
      ? false
      : query.savedOnly === true || query.savedOnly === 'true'
  if (
    query.savedOnly !== undefined &&
    query.savedOnly !== '' &&
    query.savedOnly !== true &&
    query.savedOnly !== false &&
    query.savedOnly !== 'true' &&
    query.savedOnly !== 'false'
  ) {
    throw new AppError(400, 'INVALID_FILTER', 'Bộ lọc địa điểm đã lưu không hợp lệ.')
  }
  return {
    category,
    area,
    maxBudgetVnd,
    originLatitude,
    originLongitude,
    maxDistanceKm,
    savedOnly,
  }
}

export function parseDatePlaceId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'địa điểm')
}

export function parseReviewInput(value: unknown): {
  rating: number
  comment: string | null
} {
  const body = objectInput(value)
  if (
    typeof body.rating !== 'number' ||
    !Number.isInteger(body.rating) ||
    body.rating < 1 ||
    body.rating > 5
  ) {
    throw new AppError(400, 'INVALID_RATING', 'Đánh giá phải từ 1 đến 5 sao.')
  }
  return { rating: body.rating, comment: parseText(body.comment, 'Nhận xét', 1000) }
}

function parsePlaceId(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  return assertUuid(typeof value === 'string' ? value : '', 'địa điểm')
}

export function parseCreateDatePlan(value: unknown): CreateDatePlanInput {
  const body = objectInput(value)
  const scheduledAt = parseDateTime(body.scheduledAt, 'Thời gian hẹn', true)!
  return {
    title: parseText(body.title, 'Tên kế hoạch', 120, true)!,
    scheduledAt,
    budgetVnd: parseBudget(body.budgetVnd, 'Ngân sách'),
    notes: parseText(body.notes, 'Ghi chú', 1000),
    placeId: parsePlaceId(body.placeId),
  }
}

export function parseUpdateDatePlan(value: unknown): UpdateDatePlanInput {
  const body = objectInput(value)
  const input: UpdateDatePlanInput = {}
  if (body.title !== undefined)
    input.title = parseText(body.title, 'Tên kế hoạch', 120, true)!
  if (body.scheduledAt !== undefined)
    input.scheduledAt = parseDateTime(body.scheduledAt, 'Thời gian hẹn', true)!
  if (body.budgetVnd !== undefined)
    input.budgetVnd = parseBudget(body.budgetVnd, 'Ngân sách')
  if (body.notes !== undefined) input.notes = parseText(body.notes, 'Ghi chú', 1000)
  if (body.placeId !== undefined) input.placeId = parsePlaceId(body.placeId)
  if (body.status !== undefined) input.status = parseStatus(body.status)
  if (Object.keys(input).length === 0) {
    throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
  }
  return input
}

export function parseDatePlanStatus(value: unknown): DatePlanStatus | undefined {
  if (value === undefined || value === '') return undefined
  return parseStatus(value)
}

export function parseDatePlanId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'kế hoạch hẹn hò')
}
