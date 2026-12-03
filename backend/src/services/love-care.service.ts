import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import {
  cycleDataLookupHash,
  cycleIdempotencyHmacKey,
  decryptCycleData,
  decryptCycleDate,
  encryptCycleData,
  encryptCycleDate,
} from '../utils/cycle-data-encryption.js'
import { createIdempotently } from './idempotency.service.js'
import type {
  CareMood,
  CareSymptom,
  CreateCycleInput,
  UpdateLoveCareSettingsInput,
  UpsertCareNoteInput,
} from '../validators/love-care.validators.js'
import { assertUuid } from './shared-space-access.js'

interface CycleData {
  id: string
  isDemo: boolean
  periodStartEncrypted: Uint8Array
  periodEndEncrypted: Uint8Array | null
  createdAt: Date
  updatedAt: Date
}

interface CareNoteData {
  date: string
  mood: CareMood | null
  symptoms: CareSymptom[]
}

interface StoredCareNote {
  id: string
  isDemo: boolean
  dataEncrypted: Uint8Array
  createdAt: Date
  updatedAt: Date
}

const millisecondsPerDay = 86_400_000

function addDays(value: string, amount: number): string {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

function differenceInDays(first: string, second: string): number {
  return Math.round(
    (new Date(`${second}T00:00:00.000Z`).getTime() -
      new Date(`${first}T00:00:00.000Z`).getTime()) /
      millisecondsPerDay,
  )
}

function mean(values: number[]): number {
  return values.length === 0
    ? 0
    : Math.round(values.reduce((total, value) => total + value, 0) / values.length)
}

function decodeCareNote(value: Uint8Array): CareNoteData {
  try {
    const data = JSON.parse(decryptCycleData(value)) as Partial<CareNoteData>
    if (
      typeof data.date !== 'string' ||
      !(data.mood === null || typeof data.mood === 'string') ||
      !Array.isArray(data.symptoms)
    ) {
      throw new Error('Invalid care note payload')
    }
    return data as CareNoteData
  } catch {
    throw new AppError(
      500,
      'CARE_NOTE_UNAVAILABLE',
      'Không thể đọc ghi chú sức khỏe đã lưu. Vui lòng liên hệ hỗ trợ.',
    )
  }
}

function toCareNoteResponse(note: StoredCareNote) {
  return {
    id: note.id,
    isDemo: note.isDemo,
    ...decodeCareNote(note.dataEncrypted),
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  }
}

function calculateCycleInsights(cycles: ReturnType<typeof toCycleResponse>[]) {
  const ordered = [...cycles].sort((first, second) =>
    first.periodStartDate.localeCompare(second.periodStartDate),
  )
  const starts = [...new Set(ordered.map((cycle) => cycle.periodStartDate))]
  const intervals = starts
    .slice(1)
    .map((start, index) => differenceInDays(starts[index]!, start))
    .filter((days) => days >= 15 && days <= 90)
    .slice(-3)
  const cycleLengthDays = mean(intervals)
  const durations = ordered
    .filter((cycle): cycle is typeof cycle & { periodEndDate: string } => Boolean(cycle.periodEndDate))
    .map((cycle) => differenceInDays(cycle.periodStartDate, cycle.periodEndDate) + 1)
    .filter((days) => days > 0 && days <= 20)
    .slice(-5)
  const periodDurationDays = durations.length > 0 ? mean(durations) : 5
  const latestStart = starts.at(-1) ?? null
  if (!latestStart || intervals.length === 0) {
    return {
      prediction: {
        available: false,
        basedOnIntervals: intervals.length,
        cycleLengthDays: null,
        periodDurationDays: null,
        expectedStart: null,
        windowStart: null,
        windowEnd: null,
        expectedEnd: null,
        daysUntilStart: null,
      },
      phase: null,
    }
  }

  const expectedStart = addDays(latestStart, cycleLengthDays)
  const windowStart = addDays(expectedStart, -2)
  const windowEnd = addDays(expectedStart, 2)
  const expectedEnd = addDays(expectedStart, periodDurationDays - 1)
  const today = new Date().toISOString().slice(0, 10)
  const daysUntilStart = differenceInDays(today, expectedStart)
  let phase: { code: string; label: string; note: string } | null = null
  if (daysUntilStart >= 0) {
    const currentDay = differenceInDays(latestStart, today) + 1
    const progress = currentDay / cycleLengthDays
    if (currentDay <= periodDurationDays) {
      phase = {
        code: 'PERIOD',
        label: 'Kỳ kinh đã ghi nhận',
        note: 'Đây là mốc từ dữ liệu bạn đã nhập.',
      }
    } else if (progress < 0.45) {
      phase = {
        code: 'AFTER_PERIOD',
        label: 'Giai đoạn sau kỳ kinh (ước tính)',
        note: 'Mốc tham khảo tính từ các lần bắt đầu bạn đã ghi.',
      }
    } else if (progress < 0.65) {
      phase = {
        code: 'MID_CYCLE',
        label: 'Giai đoạn giữa chu kỳ (ước tính)',
        note: 'Mốc tham khảo tính từ các lần bắt đầu bạn đã ghi.',
      }
    } else {
      phase = {
        code: 'BEFORE_PERIOD',
        label: 'Giai đoạn trước kỳ dự kiến (ước tính)',
        note: 'Thời điểm thực tế có thể khác với mốc dự kiến.',
      }
    }
  }

  return {
    prediction: {
      available: true,
      basedOnIntervals: intervals.length,
      cycleLengthDays,
      periodDurationDays,
      expectedStart,
      windowStart,
      windowEnd,
      expectedEnd,
      daysUntilStart,
    },
    phase,
  }
}

function toCycleResponse(cycle: CycleData) {
  return {
    id: cycle.id,
    isDemo: cycle.isDemo,
    periodStartDate: decryptCycleDate(cycle.periodStartEncrypted),
    periodEndDate: cycle.periodEndEncrypted
      ? decryptCycleDate(cycle.periodEndEncrypted)
      : null,
    createdAt: cycle.createdAt,
    updatedAt: cycle.updatedAt,
  }
}

export class LoveCareService {
  async list(ownerId: string) {
    const cycles = await getPrismaClient().loveCareCycle.findMany({
      where: { ownerId },
      orderBy: [{ createdAt: 'desc' }],
      take: 500,
    })
    return cycles
      .map(toCycleResponse)
      .sort((first, second) =>
        second.periodStartDate.localeCompare(first.periodStartDate),
      )
  }

  async create(ownerId: string, input: CreateCycleInput, idempotencyKey: string) {
    const data = {
      ownerId,
      periodStartEncrypted: encryptCycleDate(input.periodStartDate),
      periodEndEncrypted: input.periodEndDate
        ? encryptCycleDate(input.periodEndDate)
        : null,
    }
    const cycle = await createIdempotently({
      userId: ownerId,
      scope: 'love-care-cycles:create',
      key: idempotencyKey,
      payload: input,
      requestHashKey: cycleIdempotencyHmacKey(),
      create: (transaction) => transaction.loveCareCycle.create({ data }),
      find: (transaction, id) =>
        transaction.loveCareCycle.findFirst({ where: { id, ownerId } }),
    })
    return toCycleResponse(cycle)
  }

  async updateEndDate(ownerId: string, id: string, periodEndDate: string | null) {
    assertUuid(id, 'bản ghi chu kỳ')
    const prisma = getPrismaClient()
    const existing = await prisma.loveCareCycle.findFirst({
      where: { id, ownerId },
    })
    if (!existing) {
      throw new AppError(404, 'CYCLE_NOT_FOUND', 'Không tìm thấy bản ghi chu kỳ này.')
    }

    const periodStartDate = decryptCycleDate(existing.periodStartEncrypted)
    if (periodEndDate && periodEndDate < periodStartDate) {
      throw new AppError(
        400,
        'INVALID_CYCLE_DATES',
        'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.',
      )
    }

    const result = await prisma.loveCareCycle.updateMany({
      where: { id, ownerId },
      data: {
        periodEndEncrypted: periodEndDate ? encryptCycleDate(periodEndDate) : null,
        isDemo: false,
      },
    })
    if (result.count !== 1) {
      throw new AppError(404, 'CYCLE_NOT_FOUND', 'Không tìm thấy bản ghi chu kỳ này.')
    }

    const updated = await prisma.loveCareCycle.findFirst({ where: { id, ownerId } })
    if (!updated) {
      throw new AppError(404, 'CYCLE_NOT_FOUND', 'Không tìm thấy bản ghi chu kỳ này.')
    }
    return toCycleResponse(updated)
  }

  async remove(ownerId: string, id: string) {
    assertUuid(id, 'bản ghi chu kỳ')
    const result = await getPrismaClient().loveCareCycle.deleteMany({
      where: { id, ownerId },
    })
    if (result.count !== 1) {
      throw new AppError(404, 'CYCLE_NOT_FOUND', 'Không tìm thấy bản ghi chu kỳ này.')
    }
  }

  async insights(ownerId: string) {
    const [cycles, settings] = await Promise.all([
      this.list(ownerId),
      this.getSettings(ownerId),
    ])
    const { prediction, phase } = calculateCycleInsights(cycles)
    const daysUntilStart = prediction.daysUntilStart
    return {
      prediction,
      phase,
      reminder: {
        enabled: settings.reminderEnabled,
        daysBefore: settings.reminderDaysBefore,
        due:
          settings.reminderEnabled &&
          daysUntilStart !== null &&
          daysUntilStart >= 0 &&
          daysUntilStart <= settings.reminderDaysBefore,
      },
    }
  }

  async getNotes(ownerId: string, month: string) {
    const monthLookupHash = Uint8Array.from(cycleDataLookupHash('month', month))
    const notes = await getPrismaClient().loveCareDailyNote.findMany({
      where: { ownerId, monthLookupHash },
      orderBy: { updatedAt: 'desc' },
    })
    return notes
      .map(toCareNoteResponse)
      .sort((first, second) => second.date.localeCompare(first.date))
  }

  async upsertNote(ownerId: string, input: UpsertCareNoteInput) {
    const prisma = getPrismaClient()
    const dateLookupHash = Uint8Array.from(cycleDataLookupHash('date', input.date))
    const monthLookupHash = Uint8Array.from(
      cycleDataLookupHash('month', input.date.slice(0, 7)),
    )
    const dataEncrypted = encryptCycleData(JSON.stringify(input))
    const note = await prisma.loveCareDailyNote.upsert({
      where: { ownerId_dateLookupHash: { ownerId, dateLookupHash } },
      create: { ownerId, dateLookupHash, monthLookupHash, dataEncrypted, isDemo: false },
      update: { monthLookupHash, dataEncrypted, isDemo: false },
    })
    return toCareNoteResponse(note)
  }

  async removeNote(ownerId: string, id: string) {
    assertUuid(id, 'ghi chú')
    const result = await getPrismaClient().loveCareDailyNote.deleteMany({
      where: { id, ownerId },
    })
    if (result.count !== 1) {
      throw new AppError(404, 'CARE_NOTE_NOT_FOUND', 'Không tìm thấy ghi chú này.')
    }
  }

  async getSettings(ownerId: string) {
    const settings = await getPrismaClient().loveCareSettings.upsert({
      where: { ownerId },
      create: { ownerId },
      update: {},
    })
    return {
      shareSummary: settings.shareSummary,
      reminderEnabled: settings.reminderEnabled,
      reminderDaysBefore: settings.reminderDaysBefore,
      updatedAt: settings.updatedAt.toISOString(),
    }
  }

  async updateSettings(ownerId: string, input: UpdateLoveCareSettingsInput) {
    if (input.shareSummary === true) {
      const membership = await getPrismaClient().coupleMember.findFirst({
        where: { userId: ownerId, leftAt: null, couple: { status: 'ACTIVE' } },
        select: {
          couple: {
            select: {
              members: { where: { leftAt: null }, select: { userId: true } },
            },
          },
        },
      })
      if (!membership || membership.couple.members.length !== 2) {
        throw new AppError(
          409,
          'ACTIVE_COUPLE_REQUIRED',
          'Chỉ có thể chia sẻ tóm tắt trong một không gian cặp đôi đang hoạt động.',
        )
      }
    }
    const settings = await getPrismaClient().loveCareSettings.upsert({
      where: { ownerId },
      create: { ownerId, ...input },
      update: input,
    })
    return {
      shareSummary: settings.shareSummary,
      reminderEnabled: settings.reminderEnabled,
      reminderDaysBefore: settings.reminderDaysBefore,
      updatedAt: settings.updatedAt.toISOString(),
    }
  }

  async getSharedSummary(userId: string) {
    const membership = await getPrismaClient().coupleMember.findFirst({
      where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
      select: {
        couple: {
          select: {
            members: {
              where: { leftAt: null },
              select: { userId: true, user: { select: { displayName: true } } },
            },
          },
        },
      },
    })
    const partner = membership?.couple.members.find((member) => member.userId !== userId)
    if (!partner) return { sharedSummary: null }

    const partnerSettings = await getPrismaClient().loveCareSettings.findUnique({
      where: { ownerId: partner.userId },
      select: { shareSummary: true },
    })
    if (!partnerSettings?.shareSummary) return { sharedSummary: null }

    const insights = await this.insightsForOwner(partner.userId)
    return {
      sharedSummary: {
        displayName: partner.user.displayName,
        nextPeriodWindow:
          insights.prediction.available && (insights.prediction.daysUntilStart ?? -1) >= 0
          ? {
              startsOn: insights.prediction.windowStart,
              endsOn: insights.prediction.windowEnd,
            }
          : null,
      },
    }
  }

  private async insightsForOwner(ownerId: string) {
    const cycles = await this.list(ownerId)
    return calculateCycleInsights(cycles)
  }
}
