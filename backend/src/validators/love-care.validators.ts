import { AppError } from '../utils/app-error.js'
import { assertUuid } from '../services/shared-space-access.js'

export interface CreateCycleInput {
  periodStartDate: string
  periodEndDate: string | null
}

export type CareMood = 'CALM' | 'HAPPY' | 'LOW' | 'IRRITABLE' | 'TIRED' | 'OTHER'
export type CareSymptom =
  | 'CRAMPS'
  | 'HEADACHE'
  | 'FATIGUE'
  | 'BLOATING'
  | 'TENDERNESS'
  | 'OTHER'

export interface UpsertCareNoteInput {
  date: string
  mood: CareMood | null
  symptoms: CareSymptom[]
}

export interface UpdateLoveCareSettingsInput {
  shareSummary?: boolean
  reminderEnabled?: boolean
  reminderDaysBefore?: number
}

const careMoods: CareMood[] = ['CALM', 'HAPPY', 'LOW', 'IRRITABLE', 'TIRED', 'OTHER']
const careSymptoms: CareSymptom[] = [
  'CRAMPS',
  'HEADACHE',
  'FATIGUE',
  'BLOATING',
  'TENDERNESS',
  'OTHER',
]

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

export function parseUpsertCareNoteInput(value: unknown): UpsertCareNoteInput {
  const body = objectInput(value)
  const date = parseDateOnly(body.date, 'Ngày ghi chú')
  const mood =
    body.mood === undefined || body.mood === null || body.mood === ''
      ? null
      : typeof body.mood === 'string' && careMoods.includes(body.mood as CareMood)
        ? (body.mood as CareMood)
        : (() => {
            throw new AppError(400, 'INVALID_CARE_MOOD', 'Tâm trạng không hợp lệ.')
          })()
  if (!Array.isArray(body.symptoms) || body.symptoms.length > careSymptoms.length) {
    throw new AppError(400, 'INVALID_CARE_SYMPTOMS', 'Danh sách triệu chứng không hợp lệ.')
  }
  const symptoms = [...new Set(body.symptoms)]
  if (symptoms.some((symptom) => typeof symptom !== 'string' || !careSymptoms.includes(symptom as CareSymptom))) {
    throw new AppError(400, 'INVALID_CARE_SYMPTOMS', 'Danh sách triệu chứng không hợp lệ.')
  }
  if (mood === null && symptoms.length === 0) {
    throw new AppError(400, 'EMPTY_CARE_NOTE', 'Hãy chọn tâm trạng hoặc ít nhất một dấu hiệu.')
  }
  return { date, mood, symptoms: symptoms as CareSymptom[] }
}

export function parseCareMonth(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new AppError(400, 'INVALID_CARE_MONTH', 'Tháng phải theo định dạng YYYY-MM.')
  }
  return value
}

export function parseCareNoteId(value: unknown): string {
  return assertUuid(typeof value === 'string' ? value : '', 'ghi chú')
}

export function parseLoveCareSettingsInput(value: unknown): UpdateLoveCareSettingsInput {
  const body = objectInput(value)
  const result: UpdateLoveCareSettingsInput = {}
  if (body.shareSummary !== undefined) {
    if (typeof body.shareSummary !== 'boolean') {
      throw new AppError(400, 'INVALID_CARE_PRIVACY', 'Trạng thái chia sẻ không hợp lệ.')
    }
    result.shareSummary = body.shareSummary
  }
  if (body.reminderEnabled !== undefined) {
    if (typeof body.reminderEnabled !== 'boolean') {
      throw new AppError(400, 'INVALID_CARE_REMINDER', 'Trạng thái nhắc nhở không hợp lệ.')
    }
    result.reminderEnabled = body.reminderEnabled
  }
  if (body.reminderDaysBefore !== undefined) {
    if (
      typeof body.reminderDaysBefore !== 'number' ||
      !Number.isSafeInteger(body.reminderDaysBefore) ||
      body.reminderDaysBefore < 0 ||
      body.reminderDaysBefore > 7
    ) {
      throw new AppError(400, 'INVALID_CARE_REMINDER_LEAD', 'Số ngày nhắc phải từ 0 đến 7.')
    }
    result.reminderDaysBefore = body.reminderDaysBefore
  }
  if (Object.keys(result).length === 0) {
    throw new AppError(400, 'EMPTY_CARE_SETTINGS', 'Hãy chọn thiết lập cần thay đổi.')
  }
  return result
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
