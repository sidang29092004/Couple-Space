import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import {
  cycleIdempotencyHmacKey,
  decryptCycleDate,
  encryptCycleDate,
} from '../utils/cycle-data-encryption.js'
import { createIdempotently } from './idempotency.service.js'
import type { CreateCycleInput } from '../validators/love-care.validators.js'
import { assertUuid } from './shared-space-access.js'

interface CycleData {
  id: string
  periodStartEncrypted: Uint8Array
  periodEndEncrypted: Uint8Array | null
  createdAt: Date
  updatedAt: Date
}

function toCycleResponse(cycle: CycleData) {
  return {
    id: cycle.id,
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
}
