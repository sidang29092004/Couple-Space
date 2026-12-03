import { getPrismaClient } from '../models/prisma-client.js'

function recentDate(daysAgo: number): Date {
  const date = new Date()
  date.setUTCHours(12, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date
}

async function main() {
  const [emailOne, emailTwo] = process.argv.slice(2)
  if (!emailOne || !emailTwo) {
    throw new Error(
      'Usage: tsx src/scripts/seed-fund-demo.ts <test-user-email-a> <test-user-email-b>',
    )
  }

  const prisma = getPrismaClient()
  const [firstUser, secondUser] = await Promise.all([
    prisma.user.findUnique({
      where: { email: emailOne.toLowerCase() },
      select: { id: true },
    }),
    prisma.user.findUnique({
      where: { email: emailTwo.toLowerCase() },
      select: { id: true },
    }),
  ])
  if (!firstUser || !secondUser)
    throw new Error('Both test accounts must exist before seeding.')

  const firstMembership = await prisma.coupleMember.findFirst({
    where: { userId: firstUser.id, leftAt: null, couple: { status: 'ACTIVE' } },
    select: { coupleId: true },
  })
  const secondMembership = await prisma.coupleMember.findFirst({
    where: { userId: secondUser.id, leftAt: null, couple: { status: 'ACTIVE' } },
    select: { coupleId: true },
  })
  if (!firstMembership || firstMembership.coupleId !== secondMembership?.coupleId) {
    throw new Error('The two test accounts must belong to the same active couple.')
  }

  const coupleId = firstMembership.coupleId
  const members = await prisma.coupleMember.findMany({
    where: { coupleId, leftAt: null },
    orderBy: { joinedAt: 'asc' },
    select: { userId: true },
  })
  if (members.length !== 2)
    throw new Error('The demo fund requires exactly two active members.')
  const memberOneId = members[0]!.userId
  const memberTwoId = members[1]!.userId

  await prisma.$transaction(async (transaction) => {
    const existingTrip = await transaction.loveFund.findFirst({
      where: { coupleId, name: '[Mẫu] Chuyến đi Đà Lạt' },
    })
    const trip =
      existingTrip ??
      (await transaction.loveFund.create({
        data: {
          coupleId,
          createdById: firstUser.id,
          name: '[Mẫu] Chuyến đi Đà Lạt',
          description: 'Quỹ thử nghiệm thu, chi và chia sẻ chi phí.',
          targetVnd: 6_000_000,
          deadline: new Date('2027-03-01T00:00:00.000Z'),
        },
      }))
    const existingDateFund = await transaction.loveFund.findFirst({
      where: { coupleId, name: '[Mẫu] Hẹn hò cuối tuần' },
    })
    const dateFund =
      existingDateFund ??
      (await transaction.loveFund.create({
        data: {
          coupleId,
          createdById: secondUser.id,
          name: '[Mẫu] Hẹn hò cuối tuần',
          description: 'Mục tiêu nhỏ cho những buổi hẹn gần nhà.',
          targetVnd: 1_500_000,
          deadline: new Date('2027-01-31T00:00:00.000Z'),
        },
      }))

    const sampleRows = [
      {
        fundId: trip.id,
        description: '[Mẫu] Đóng góp tháng 1',
        type: 'CONTRIBUTION' as const,
        amountVnd: 1_500_000,
        createdById: firstUser.id,
        category: 'OTHER',
        occurredAt: recentDate(33),
      },
      {
        fundId: trip.id,
        description: '[Mẫu] Đóng góp tháng 2',
        type: 'CONTRIBUTION' as const,
        amountVnd: 1_200_000,
        createdById: secondUser.id,
        category: 'OTHER',
        occurredAt: recentDate(12),
      },
      {
        fundId: trip.id,
        description: '[Mẫu] Đặt vé xe',
        type: 'EXPENSE' as const,
        amountVnd: 450_000,
        createdById: firstUser.id,
        category: 'TRAVEL',
        occurredAt: recentDate(8),
        memberOneShareVnd: memberOneId === firstUser.id ? 300_000 : 150_000,
        memberTwoShareVnd: memberTwoId === firstUser.id ? 300_000 : 150_000,
      },
      {
        fundId: trip.id,
        description: '[Mẫu] Chi nhầm để thử hoàn tác',
        type: 'EXPENSE' as const,
        amountVnd: 120_000,
        createdById: secondUser.id,
        category: 'DINING',
        occurredAt: recentDate(6),
        memberOneShareVnd: 60_000,
        memberTwoShareVnd: 60_000,
      },
      {
        fundId: dateFund.id,
        description: '[Mẫu] Góp quỹ hẹn hò',
        type: 'CONTRIBUTION' as const,
        amountVnd: 400_000,
        createdById: firstUser.id,
        category: 'OTHER',
        occurredAt: recentDate(20),
      },
      {
        fundId: dateFund.id,
        description: '[Mẫu] Góp thêm cho cuối tuần',
        type: 'CONTRIBUTION' as const,
        amountVnd: 350_000,
        createdById: secondUser.id,
        category: 'OTHER',
        occurredAt: recentDate(10),
      },
      {
        fundId: dateFund.id,
        description: '[Mẫu] Vé xem phim',
        type: 'EXPENSE' as const,
        amountVnd: 180_000,
        createdById: firstUser.id,
        category: 'DATE',
        occurredAt: recentDate(3),
        memberOneShareVnd: 90_000,
        memberTwoShareVnd: 90_000,
      },
    ]
    for (const row of sampleRows) {
      const existing = await transaction.fundTransaction.findFirst({
        where: { fundId: row.fundId, description: row.description },
        select: { id: true },
      })
      if (existing) continue
      const created = await transaction.fundTransaction.create({ data: row })
      if (row.description === '[Mẫu] Chi nhầm để thử hoàn tác') {
        await transaction.fundTransactionReversal.create({
          data: {
            transactionId: created.id,
            createdById: firstUser.id,
            reason: '[Mẫu] Bút toán đảo để kiểm tra lịch sử.',
          },
        })
      }
    }

    const tripSchedule = await transaction.fundReminderSchedule.findFirst({
      where: { fundId: trip.id },
    })
    if (!tripSchedule) {
      const start = new Date()
      start.setUTCDate(1)
      start.setUTCMonth(start.getUTCMonth() + 1)
      await transaction.fundReminderSchedule.create({
        data: {
          fundId: trip.id,
          createdById: firstUser.id,
          version: 1,
          amountVnd: 250_000,
          frequency: 'MONTHLY',
          dayOfMonth: 5,
          startsOn: start,
          minutesAfterMidnight: 540,
          agreements: { create: [{ userId: memberOneId }, { userId: memberTwoId }] },
        },
      })
    }
    const dateSchedule = await transaction.fundReminderSchedule.findFirst({
      where: { fundId: dateFund.id },
    })
    if (!dateSchedule) {
      await transaction.fundReminderSchedule.create({
        data: {
          fundId: dateFund.id,
          createdById: secondUser.id,
          version: 1,
          amountVnd: 100_000,
          frequency: 'WEEKLY',
          weekday: 5,
          startsOn: recentDate(0),
          minutesAfterMidnight: 600,
          agreements: { create: { userId: secondUser.id } },
        },
      })
    }
  })

  console.log(
    'Seeded two demo funds, ledger entries, split expenses, reversal history, and agreed/pending reminders.',
  )
  await prisma.$disconnect()
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Demo fund seed failed.')
  process.exitCode = 1
})
