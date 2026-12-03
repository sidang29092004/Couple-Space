import type {
  FundReminderFrequency,
  FundTransactionType,
} from '../generated/prisma/enums.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { createIdempotently } from './idempotency.service.js'
import { getActiveCouple } from './shared-space-access.js'
import type {
  CreateFundInput,
  CreateFundReminderInput,
  CreateFundTransactionInput,
  FundPeriod,
  UpdateFundInput,
} from '../validators/fund.validators.js'

const transactionInclude = {
  createdBy: { select: { id: true, displayName: true } },
  reversal: {
    include: { createdBy: { select: { id: true, displayName: true } } },
  },
} as const

function rangeBounds(period: FundPeriod) {
  const from = period.from
  const to = period.to ? new Date(period.to.getTime() + 86_400_000 - 1) : undefined
  return { from, to }
}

function withinRange(date: Date, from: Date | undefined, to: Date | undefined) {
  return (!from || date >= from) && (!to || date <= to)
}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function makeDefaultPeriod(): FundPeriod {
  const today = new Date()
  const firstVisibleMonth = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1),
  )
  return {
    from: firstVisibleMonth,
    to: new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
    ),
  }
}

function reminderDate(schedule: {
  frequency: FundReminderFrequency
  weekday: number | null
  dayOfMonth: number | null
  startsOn: Date
  minutesAfterMidnight: number
}): Date {
  const now = new Date()
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  const start = new Date(
    Date.UTC(
      schedule.startsOn.getUTCFullYear(),
      schedule.startsOn.getUTCMonth(),
      schedule.startsOn.getUTCDate(),
    ),
  )
  const base = new Date(Math.max(start.getTime(), today.getTime()))
  const hour = Math.floor(schedule.minutesAfterMidnight / 60)
  const minute = schedule.minutesAfterMidnight % 60
  let due: Date
  if (schedule.frequency === 'WEEKLY') {
    const weekday = schedule.weekday ?? 0
    const delta = (weekday - base.getUTCDay() + 7) % 7
    due = new Date(base)
    due.setUTCDate(due.getUTCDate() + delta)
    due.setUTCHours(hour, minute, 0, 0)
    if (due < now) due.setUTCDate(due.getUTCDate() + 7)
  } else {
    const day = schedule.dayOfMonth ?? 1
    due = new Date(
      Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), day, hour, minute),
    )
    if (due < start || due < now) {
      due = new Date(
        Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, day, hour, minute),
      )
    }
  }
  return due
}

function asSignedEffect(
  type: FundTransactionType,
  amountVnd: number,
  reversed: boolean,
) {
  const sign = type === 'CONTRIBUTION' ? 1 : -1
  return sign * amountVnd * (reversed ? -1 : 1)
}

export class FundService {
  private async getCoupleMembers(userId: string, coupleId: string) {
    const members = await getPrismaClient().coupleMember.findMany({
      where: { coupleId, leftAt: null, couple: { status: 'ACTIVE' } },
      orderBy: { joinedAt: 'asc' },
      select: { userId: true, user: { select: { id: true, displayName: true } } },
    })
    if (members.length !== 2 || !members.some((member) => member.userId === userId)) {
      throw new AppError(
        409,
        'COUPLE_REQUIRED',
        'Quỹ chung cần không gian có đủ hai thành viên.',
      )
    }
    return members.map((member) => member.user)
  }

  private async findFund(coupleId: string, fundId: string) {
    const fund = await getPrismaClient().loveFund.findFirst({
      where: { id: fundId, coupleId },
    })
    if (!fund) throw new AppError(404, 'FUND_NOT_FOUND', 'Không tìm thấy quỹ chung.')
    return fund
  }

  async listFunds(userId: string) {
    const coupleId = await getActiveCouple(userId)
    await this.getCoupleMembers(userId, coupleId)
    const funds = await getPrismaClient().loveFund.findMany({
      where: { coupleId, archivedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { id: true, displayName: true } },
        transactions: { include: { reversal: true } },
      },
    })
    return funds.map((fund) => {
      let balanceVnd = 0
      for (const transaction of fund.transactions) {
        balanceVnd += asSignedEffect(transaction.type, transaction.amountVnd, false)
        if (transaction.reversal) {
          balanceVnd += asSignedEffect(transaction.type, transaction.amountVnd, true)
        }
      }
      return {
        id: fund.id,
        name: fund.name,
        description: fund.description,
        targetVnd: fund.targetVnd,
        deadline: fund.deadline?.toISOString().slice(0, 10) ?? null,
        balanceVnd,
        transactionCount: fund.transactions.length,
        progressPercent: fund.targetVnd
          ? Math.min(100, Math.round((balanceVnd / fund.targetVnd) * 100))
          : null,
        createdAt: fund.createdAt.toISOString(),
        createdBy: fund.createdBy,
      }
    })
  }

  async createFund(userId: string, input: CreateFundInput, key: string) {
    const coupleId = await getActiveCouple(userId)
    await this.getCoupleMembers(userId, coupleId)
    return createIdempotently({
      userId,
      scope: 'fund.create',
      key,
      payload: input,
      create: (transaction) =>
        transaction.loveFund.create({
          data: { ...input, coupleId, createdById: userId },
          include: { createdBy: { select: { id: true, displayName: true } } },
        }),
      find: (transaction, resourceId) =>
        transaction.loveFund.findUnique({
          where: { id: resourceId },
          include: { createdBy: { select: { id: true, displayName: true } } },
        }),
    })
  }

  async updateFund(userId: string, fundId: string, input: UpdateFundInput) {
    const coupleId = await getActiveCouple(userId)
    await this.findFund(coupleId, fundId)
    return getPrismaClient().loveFund.update({
      where: { id: fundId },
      data: input,
      include: { createdBy: { select: { id: true, displayName: true } } },
    })
  }

  async getFund(userId: string, fundId: string, requestedPeriod: FundPeriod = {}) {
    const coupleId = await getActiveCouple(userId)
    const members = await this.getCoupleMembers(userId, coupleId)
    await this.findFund(coupleId, fundId)
    const fund = await getPrismaClient().loveFund.findUniqueOrThrow({
      where: { id: fundId },
      include: {
        createdBy: { select: { id: true, displayName: true } },
        transactions: {
          orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
          include: transactionInclude,
        },
        schedules: {
          orderBy: { version: 'desc' },
          take: 1,
          include: {
            agreements: {
              include: { user: { select: { id: true, displayName: true } } },
            },
          },
        },
      },
    })
    const period =
      requestedPeriod.from || requestedPeriod.to ? requestedPeriod : makeDefaultPeriod()
    const { from, to } = rangeBounds(period)
    let balanceVnd = 0
    let contributionsVnd = 0
    let expensesVnd = 0
    const periodTotals = { contributionsVnd: 0, expensesVnd: 0 }
    const categoryTotals = new Map<string, number>()
    const contributorTotals = new Map<string, number>()
    const contributionOwners = new Map<string, string>()
    const monthly = new Map<string, { contributionsVnd: number; expensesVnd: number }>()
    const ledger: Array<{
      id: string
      type: FundTransactionType
      amountVnd: number
      effectVnd: number
      category: string | null
      description: string | null
      occurredAt: string
      createdBy: { id: string; displayName: string }
      isReversal: boolean
      hasReversal: boolean
      reversalOfId: string | null
      reversalReason: string | null
      shares: { memberOneVnd: number | null; memberTwoVnd: number | null } | null
    }> = []

    const addEvent = (event: {
      id: string
      type: FundTransactionType
      amountVnd: number
      category: string | null
      description: string | null
      occurredAt: Date
      createdBy: { id: string; displayName: string }
      isReversal: boolean
      hasReversal: boolean
      reversalOfId: string | null
      reversalReason: string | null
      shares: { memberOneVnd: number | null; memberTwoVnd: number | null } | null
    }) => {
      const effectVnd = asSignedEffect(event.type, event.amountVnd, event.isReversal)
      balanceVnd += effectVnd
      if (event.type === 'CONTRIBUTION')
        contributionsVnd += event.isReversal ? -event.amountVnd : event.amountVnd
      else expensesVnd += event.isReversal ? -event.amountVnd : event.amountVnd
      if (withinRange(event.occurredAt, from, to)) {
        if (event.type === 'CONTRIBUTION') {
          const netAmount = event.isReversal ? -event.amountVnd : event.amountVnd
          periodTotals.contributionsVnd += netAmount
          const ownerId =
            event.isReversal && event.reversalOfId
              ? (contributionOwners.get(event.reversalOfId) ?? event.createdBy.id)
              : event.createdBy.id
          contributorTotals.set(
            ownerId,
            (contributorTotals.get(ownerId) ?? 0) + netAmount,
          )
        } else {
          periodTotals.expensesVnd += event.isReversal
            ? -event.amountVnd
            : event.amountVnd
          const category = event.category ?? 'OTHER'
          categoryTotals.set(
            category,
            (categoryTotals.get(category) ?? 0) +
              (event.isReversal ? -event.amountVnd : event.amountVnd),
          )
        }
        const key = monthKey(event.occurredAt)
        const month = monthly.get(key) ?? { contributionsVnd: 0, expensesVnd: 0 }
        if (event.type === 'CONTRIBUTION')
          month.contributionsVnd += event.isReversal
            ? -event.amountVnd
            : event.amountVnd
        else month.expensesVnd += event.isReversal ? -event.amountVnd : event.amountVnd
        monthly.set(key, month)
      }
      ledger.push({
        ...event,
        amountVnd: event.amountVnd,
        effectVnd,
        occurredAt: event.occurredAt.toISOString(),
      })
      if (event.type === 'CONTRIBUTION' && !event.isReversal) {
        contributionOwners.set(event.id, event.createdBy.id)
      }
    }

    for (const transaction of fund.transactions) {
      addEvent({
        id: transaction.id,
        type: transaction.type,
        amountVnd: transaction.amountVnd,
        category: transaction.category,
        description: transaction.description,
        occurredAt: transaction.occurredAt,
        createdBy: transaction.createdBy,
        isReversal: false,
        hasReversal: Boolean(transaction.reversal),
        reversalOfId: null,
        reversalReason: null,
        shares:
          transaction.type === 'EXPENSE'
            ? {
                memberOneVnd: transaction.memberOneShareVnd,
                memberTwoVnd: transaction.memberTwoShareVnd,
              }
            : null,
      })
      if (transaction.reversal) {
        addEvent({
          id: transaction.reversal.id,
          type: transaction.type,
          amountVnd: transaction.amountVnd,
          category: transaction.category,
          description: `Hoàn tác: ${transaction.description ?? transaction.category ?? 'giao dịch'}`,
          occurredAt: transaction.reversal.createdAt,
          createdBy: transaction.reversal.createdBy,
          isReversal: true,
          hasReversal: false,
          reversalOfId: transaction.id,
          reversalReason: transaction.reversal.reason,
          shares: null,
        })
      }
    }

    const currentSchedule = fund.schedules[0]
    const agreedIds =
      currentSchedule?.agreements.map((agreement) => agreement.userId) ?? []
    const pendingMembers = members.filter((member) => !agreedIds.includes(member.id))
    const reminderActive = Boolean(currentSchedule && pendingMembers.length === 0)
    const schedule = currentSchedule
      ? {
          id: currentSchedule.id,
          version: currentSchedule.version,
          amountVnd: currentSchedule.amountVnd,
          frequency: currentSchedule.frequency,
          weekday: currentSchedule.weekday,
          dayOfMonth: currentSchedule.dayOfMonth,
          startsOn: currentSchedule.startsOn.toISOString().slice(0, 10),
          minutesAfterMidnight: currentSchedule.minutesAfterMidnight,
          agreedMembers: currentSchedule.agreements.map((agreement) => ({
            ...agreement.user,
            agreedAt: agreement.agreedAt.toISOString(),
          })),
          pendingMembers,
          reminderActive,
          nextReminderAt: reminderActive
            ? reminderDate(currentSchedule).toISOString().slice(0, 16)
            : null,
        }
      : null

    const transactions = ledger
      .filter((entry) => withinRange(new Date(entry.occurredAt), from, to))
      .sort((first, second) => second.occurredAt.localeCompare(first.occurredAt))
    return {
      fund: {
        id: fund.id,
        name: fund.name,
        description: fund.description,
        targetVnd: fund.targetVnd,
        deadline: fund.deadline?.toISOString().slice(0, 10) ?? null,
        balanceVnd,
        contributionsVnd,
        expensesVnd,
        progressPercent: fund.targetVnd
          ? Math.min(100, Math.round((balanceVnd / fund.targetVnd) * 100))
          : null,
        createdAt: fund.createdAt.toISOString(),
        createdBy: fund.createdBy,
        transactionCount: fund.transactions.length,
      },
      members,
      period: {
        from: period.from?.toISOString().slice(0, 10) ?? null,
        to: period.to?.toISOString().slice(0, 10) ?? null,
      },
      statistics: {
        contributionsVnd: periodTotals.contributionsVnd,
        expensesVnd: periodTotals.expensesVnd,
        balanceChangeVnd: periodTotals.contributionsVnd - periodTotals.expensesVnd,
        contributors: members.map((member) => ({
          ...member,
          amountVnd: contributorTotals.get(member.id) ?? 0,
        })),
        categories: Array.from(categoryTotals, ([category, amountVnd]) => ({
          category,
          amountVnd,
        })).sort((first, second) => second.amountVnd - first.amountVnd),
        monthlyTrend: Array.from(monthly, ([month, totals]) => ({
          month,
          ...totals,
        })).sort((first, second) => first.month.localeCompare(second.month)),
      },
      schedule,
      transactions,
    }
  }

  async createTransaction(
    userId: string,
    fundId: string,
    input: CreateFundTransactionInput,
    key: string,
  ) {
    const coupleId = await getActiveCouple(userId)
    const members = await this.getCoupleMembers(userId, coupleId)
    await this.findFund(coupleId, fundId)
    const memberOneVnd =
      input.type === 'EXPENSE'
        ? userId === members[0].id
          ? input.myShareVnd
          : input.partnerShareVnd
        : null
    const memberTwoVnd =
      input.type === 'EXPENSE'
        ? userId === members[0].id
          ? input.partnerShareVnd
          : input.myShareVnd
        : null
    return createIdempotently({
      userId,
      scope: `fund.transaction:${fundId}`,
      key,
      payload: input,
      create: (transaction) =>
        transaction.fundTransaction.create({
          data: {
            fundId,
            createdById: userId,
            type: input.type,
            amountVnd: input.amountVnd,
            category: input.category,
            description: input.description,
            occurredAt: input.occurredAt,
            memberOneShareVnd: memberOneVnd,
            memberTwoShareVnd: memberTwoVnd,
          },
          include: transactionInclude,
        }),
      find: (transaction, resourceId) =>
        transaction.fundTransaction.findUnique({
          where: { id: resourceId },
          include: transactionInclude,
        }),
    })
  }

  async reverseTransaction(userId: string, transactionId: string, reason: string) {
    const coupleId = await getActiveCouple(userId)
    const transaction = await getPrismaClient().fundTransaction.findFirst({
      where: { id: transactionId, fund: { coupleId } },
      include: { reversal: true },
    })
    if (!transaction)
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Không tìm thấy giao dịch.')
    if (transaction.reversal) return transaction.reversal
    try {
      return await getPrismaClient().fundTransactionReversal.create({
        data: { transactionId, createdById: userId, reason },
      })
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        const reversal = await getPrismaClient().fundTransactionReversal.findUnique({
          where: { transactionId },
        })
        if (reversal) return reversal
      }
      throw error
    }
  }

  async createReminderSchedule(
    userId: string,
    fundId: string,
    input: CreateFundReminderInput,
    key: string,
  ) {
    const coupleId = await getActiveCouple(userId)
    await this.getCoupleMembers(userId, coupleId)
    await this.findFund(coupleId, fundId)
    const payload = input
    const schedule = await createIdempotently({
      userId,
      scope: `fund.reminder:${fundId}`,
      key,
      payload,
      create: async (transaction) => {
        const latest = await transaction.fundReminderSchedule.findFirst({
          where: { fundId },
          orderBy: { version: 'desc' },
          select: { version: true },
        })
        const version = (latest?.version ?? 0) + 1
        const created = await transaction.fundReminderSchedule.create({
          data: {
            ...input,
            fundId,
            createdById: userId,
            version,
            agreements: { create: { userId } },
          },
        })
        return created
      },
      find: (transaction, resourceId) =>
        transaction.fundReminderSchedule.findUnique({ where: { id: resourceId } }),
    })
    return schedule
  }

  async agreeToReminder(userId: string, fundId: string, scheduleId: string) {
    const coupleId = await getActiveCouple(userId)
    await this.getCoupleMembers(userId, coupleId)
    const schedule = await getPrismaClient().fundReminderSchedule.findFirst({
      where: { id: scheduleId, fundId, fund: { coupleId } },
      select: { id: true, version: true },
    })
    if (!schedule)
      throw new AppError(
        404,
        'REMINDER_NOT_FOUND',
        'Không tìm thấy lịch nhắc đóng góp.',
      )
    const current = await getPrismaClient().fundReminderSchedule.findFirst({
      where: { fundId },
      orderBy: { version: 'desc' },
      select: { id: true },
    })
    if (current?.id !== schedule.id) {
      throw new AppError(
        409,
        'REMINDER_SUPERSEDED',
        'Lịch này đã được thay bằng phiên bản mới.',
      )
    }
    await getPrismaClient().fundReminderAgreement.upsert({
      where: { scheduleId_userId: { scheduleId, userId } },
      create: { scheduleId, userId },
      update: {},
    })
  }
}
