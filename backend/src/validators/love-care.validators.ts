import { AppError } from '../utils/app-error.js'

export interface CreateCycleInput {
  periodStartDate: string
  periodEndDate: string | null
}

export function parseCreateCycleInput(value: unknown): CreateCycleInput {
  const body = objectInput(value)
  const periodStartDate = parseDateOnly(body.periodStartDate, 'Ngày bắt đầu')
  const periodEndDate =
    body.periodEndDate === undefined ||
    body.periodEndDate === null ||
    body.periodEndDate === ''
      ? null
      : parseDateOnly(body.periodEndDate, 'Ngày kết thúc')

  if (periodEndDate && periodEndDate < periodStartDate) {
    throw new AppError(
      400,
      'INVALID_CYCLE_DATES',
      'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.',
    )
  }

  return { periodStartDate, periodEndDate }
}

export function parseCycleEndInput(value: unknown): { periodEndDate: string | null } {
  const body = objectInput(value)
  if (!Object.hasOwn(body, 'periodEndDate')) {
    throw new AppError(
      400,
      'INVALID_CYCLE_END_DATE',
      'Hãy nhập ngày kết thúc hoặc xóa ngày kết thúc hiện có.',
    )
  }

  return {
    periodEndDate:
      body.periodEndDate === null || body.periodEndDate === ''
        ? null
        : parseDateOnly(body.periodEndDate, 'Ngày kết thúc'),
  }
}

function objectInput(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_REQUEST', 'Dữ liệu gửi lên không hợp lệ.')
  }
  return value as Record<string, unknown>
}

function parseDateOnly(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(
      400,
      'INVALID_CYCLE_DATE',
      `${label} phải theo định dạng YYYY-MM-DD.`,
    )
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(400, 'INVALID_CYCLE_DATE', `${label} không hợp lệ.`)
  }

  const now = new Date()
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  if (date > today) {
    throw new AppError(
      400,
      'FUTURE_CYCLE_DATE',
      `${label} không thể nằm trong tương lai.`,
    )
  }
  return value
}
