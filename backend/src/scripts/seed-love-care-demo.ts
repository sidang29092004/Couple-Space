import { getPrismaClient } from '../models/prisma-client.js'
import {
  cycleDataLookupHash,
  decryptCycleDate,
  encryptCycleDate,
  encryptCycleData,
} from '../utils/cycle-data-encryption.js'

function dateDaysAgo(daysAgo: number): string {
  const date = new Date()
  date.setUTCHours(12, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date.toISOString().slice(0, 10)
}

function addDays(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

async function seedUser(ownerId: string, noteDate: string, mood: 'CALM' | 'TIRED') {
  const prisma = getPrismaClient()
  const starts = [dateDaysAgo(65), dateDaysAgo(36), dateDaysAgo(7)]
  const existingCycles = await prisma.loveCareCycle.findMany({
    where: { ownerId },
    select: { periodStartEncrypted: true },
  })
  const existingStarts = new Set(existingCycles.map((cycle) => decryptCycleDate(cycle.periodStartEncrypted)))

  for (const startDate of starts) {
    if (existingStarts.has(startDate)) continue
    await prisma.loveCareCycle.create({
      data: {
        ownerId,
        isDemo: true,
        periodStartEncrypted: encryptCycleDate(startDate),
        periodEndEncrypted: encryptCycleDate(addDays(startDate, 4)),
      },
    })
  }

  const dateLookupHash = Uint8Array.from(cycleDataLookupHash('date', noteDate))
  const monthLookupHash = Uint8Array.from(cycleDataLookupHash('month', noteDate.slice(0, 7)))
  const existingNote = await prisma.loveCareDailyNote.findUnique({
    where: { ownerId_dateLookupHash: { ownerId, dateLookupHash } },
    select: { id: true },
  })
  if (!existingNote) {
    await prisma.loveCareDailyNote.create({
      data: {
        ownerId,
        isDemo: true,
        dateLookupHash,
        monthLookupHash,
        dataEncrypted: encryptCycleData(
          JSON.stringify({
            date: noteDate,
            mood,
            symptoms: mood === 'CALM' ? ['FATIGUE'] : ['CRAMPS', 'FATIGUE'],
          }),
        ),
      },
    })
  }
}

async function main() {
  const [emailOne, emailTwo] = process.argv.slice(2)
  if (!emailOne || !emailTwo) {
    throw new Error(
      'Usage: tsx src/scripts/seed-love-care-demo.ts <test-user-email-a> <test-user-email-b>',
    )
  }
  const prisma = getPrismaClient()
  const [firstUser, secondUser] = await Promise.all([
    prisma.user.findUnique({ where: { email: emailOne.toLowerCase() }, select: { id: true } }),
    prisma.user.findUnique({ where: { email: emailTwo.toLowerCase() }, select: { id: true } }),
  ])
  if (!firstUser || !secondUser) throw new Error('Both test accounts must exist before seeding.')

  const [firstMembership, secondMembership] = await Promise.all([
    prisma.coupleMember.findFirst({ where: { userId: firstUser.id, leftAt: null, couple: { status: 'ACTIVE' } }, select: { coupleId: true } }),
    prisma.coupleMember.findFirst({ where: { userId: secondUser.id, leftAt: null, couple: { status: 'ACTIVE' } }, select: { coupleId: true } }),
  ])
  if (!firstMembership || firstMembership.coupleId !== secondMembership?.coupleId) {
    throw new Error('The two test accounts must belong to the same active couple.')
  }

  const noteDate = dateDaysAgo(7)
  await seedUser(firstUser.id, noteDate, 'CALM')
  await seedUser(secondUser.id, noteDate, 'TIRED')
  console.log('Seeded clearly marked private demo cycles and notes for both accounts; sharing settings were left unchanged.')
  await prisma.$disconnect()
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Demo Love Care seed failed.')
  process.exitCode = 1
})
