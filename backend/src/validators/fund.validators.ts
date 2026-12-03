import type {
  FundReminderFrequency,
  FundTransactionType,
} from '../generated/prisma/enums.js'
import { AppError } from '../utils/app-error.js'
import {
  assertUuid,
  parseDateOnly,
  parseDateTime,
  parseText,
} from '../services/shared-space-access.js'

const transactionTypes: FundTransactionType[] = ['CONTRIBUTION', 'EXPENSE']
const reminderFrequencies: FundReminderFrequency[] = ['WEEKLY', 'MONTHLY']
const transactionCategories = ['DINING', 'TRAVEL', 'DATE', 'BILLS', 'OTHER'] as const

export interface CreateFundInput {
  name: string
  description: string | null
  targetVnd: number | null
  deadline: Date | null
}

export interface UpdateFundInput {
  name?: string
  description?: string | null
  targetVnd?: number | null
  deadline?: Date | null
}

export interface CreateFundTransactionInput {
  type: FundTransactionType
  amountVnd: number
  category: (typeof transactionCategories)[number]
  description: string | null
  occurredAt: Date
  myShareVnd: number | null
  partnerShareVnd: number | null
}

export interface CreateFundReminderInput {
  amountVnd: number
  frequency: FundReminderFrequency
  weekday: number | null
  dayOfMonth: number | null
  startsOn: Date
  minutesAfterMidnight: number
}

export interface FundPeriod {
  from?: Date
  to?: Date
}

function objectInput(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_REQUEST', 'Dữ liệu gửi lên không hợp lệ.')
  }
  return value as Record<string, unknown>
}

function parseAmount(value: unknown, field: string, nullable = false): number | null {
  if (nullable && (value === undefined || value === null || value === '')) return null
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value <= 0 ||
    value > 1_000_000_000
  ) {
    throw new AppError(
      400,
      'INVALID_AMOUNT',
      `${field} phải từ 1 đến 1.000.000.000 VND.`,
    )
  }
  return value
}

function parseOptionalTarget(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  return parseAmount(value, 'Mục tiêu tiết kiệm')
}

function parseShare(value: unknown, field: string): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 1_000_000_000
  ) {
    throw new AppError(
      400,
      'INVALID_AMOUNT',
      `${field} phải từ 0 đến 1.000.000.000 VND.`,
    )
  }
  return value
}

function parseInteger(
  value: unknown,
  field: string,
  minimum: number,
  maximum: number,
): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new AppError(400, 'INVALID_INPUT', `${field} không hợp lệ.`)
  }
  return value
}

export function parseFundId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'quỹ')
}

export function parseFundTransactionId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'giao dịch')
}

export function parseFundScheduleId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'lịch nhắc')
}

export function parseCreateFund(value: unknown): CreateFundInput {
  const body = objectInput(value)
  return {
    name: parseText(body.name, 'Tên quỹ', 100, true)!,
    description: parseText(body.description, 'Mô tả quỹ', 500),
    targetVnd: parseOptionalTarget(body.targetVnd),
    deadline:
      body.deadline === undefined
        ? null
        : parseDateOnly(body.deadline, 'Thời hạn mục tiêu'),
  }
}

export function parseUpdateFund(value: unknown): UpdateFundInput {
  const body = objectInput(value)
  const input: UpdateFundInput = {}
  if (body.name !== undefined) input.name = parseText(body.name, 'Tên quỹ', 100, true)!
  if (body.description !== undefined)
    input.description = parseText(body.description, 'Mô tả quỹ', 500)
  if (body.targetVnd !== undefined)
    input.targetVnd = parseOptionalTarget(body.targetVnd)
  if (body.deadline !== undefined)
    input.deadline = parseDateOnly(body.deadline, 'Thời hạn mục tiêu')
  if (Object.keys(input).length === 0) {
    throw new AppError(400, 'EMPTY_UPDATE', 'Hãy nhập thông tin cần cập nhật.')
  }
  return input
}

export function parseCreateFundTransaction(value: unknown): CreateFundTransactionInput {
  const body = objectInput(value)
  if (
    typeof body.type !== 'string' ||
    !transactionTypes.includes(body.type as FundTransactionType)
  ) {
    throw new AppError(400, 'INVALID_TRANSACTION_TYPE', 'Loại giao dịch không hợp lệ.')
  }
  const type = body.type as FundTransactionType
  let myShareVnd: number | null = null
  let partnerShareVnd: number | null = null
  if (type === 'EXPENSE') {
    myShareVnd = parseShare(body.myShareVnd, 'Phần chi của tôi')
    partnerShareVnd = parseShare(body.partnerShareVnd, 'Phần chi của người còn lại')
    if (myShareVnd! + partnerShareVnd! !== parseAmount(body.amountVnd, 'Số tiền')) {
      throw new AppError(
        400,
        'INVALID_SPLIT',
        'Hai phần chia phải cộng đúng bằng tổng khoản chi.',
      )
    }
  } else if (body.myShareVnd !== undefined || body.partnerShareVnd !== undefined) {
    throw new AppError(
      400,
      'INVALID_SPLIT',
      'Chỉ khoản chi mới có thông tin chia sẻ chi phí.',
    )
  }

  if (
    typeof body.category !== 'string' ||
    !transactionCategories.includes(
      body.category as (typeof transactionCategories)[number],
    )
  ) {
    throw new AppError(400, 'INVALID_CATEGORY', 'Danh mục giao dịch không hợp lệ.')
  }

  return {
    type,
    amountVnd: parseAmount(body.amountVnd, 'Số tiền')!,
    category: body.category as (typeof transactionCategories)[number],
    description: parseText(body.description, 'Ghi chú', 300),
    occurredAt: parseDateTime(body.occurredAt, 'Ngày giao dịch', true)!,
    myShareVnd,
    partnerShareVnd,
  }
}

export function parseCreateFundReminder(value: unknown): CreateFundReminderInput {
  const body = objectInput(value)
  if (
    typeof body.frequency !== 'string' ||
    !reminderFrequencies.includes(body.frequency as FundReminderFrequency)
  ) {
    throw new AppError(400, 'INVALID_FREQUENCY', 'Chu kỳ nhắc không hợp lệ.')
  }
  const frequency = body.frequency as FundReminderFrequency
  const weekday =
    frequency === 'WEEKLY' ? parseInteger(body.weekday, 'Thứ trong tuần', 0, 6) : null
  const dayOfMonth =
    frequency === 'MONTHLY'
      ? parseInteger(body.dayOfMonth, 'Ngày trong tháng', 1, 28)
      : null
  const minutesAfterMidnight =
    body.minutesAfterMidnight === undefined
      ? 540
      : parseInteger(body.minutesAfterMidnight, 'Giờ nhắc', 0, 1439)

  const startsOn = parseDateOnly(body.startsOn, 'Ngày bắt đầu')
  if (!startsOn)
    throw new AppError(400, 'INVALID_DATE', 'Ngày bắt đầu là thông tin bắt buộc.')
  return {
    amountVnd: parseAmount(body.amountVnd, 'Mức đóng góp')!,
    frequency,
    weekday,
    dayOfMonth,
    startsOn,
    minutesAfterMidnight,
  }
}

export function parseReversalReason(value: unknown): string {
  const body = objectInput(value)
  return parseText(body.reason, 'Lý do hoàn tác', 300, true)!
}

export function parseFundPeriod(value: unknown): FundPeriod {
  const query = objectInput(value)
  const from =
    query.from === undefined
      ? undefined
      : (parseDateOnly(query.from, 'Từ ngày') ?? undefined)
  const to =
    query.to === undefined
      ? undefined
      : (parseDateOnly(query.to, 'Đến ngày') ?? undefined)
  if (from && to && to < from) {
    throw new AppError(400, 'INVALID_PERIOD', 'Đến ngày phải bằng hoặc sau từ ngày.')
  }
  return { from, to }
}
