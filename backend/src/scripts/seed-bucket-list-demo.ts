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
      'Usage: tsx src/scripts/seed-bucket-list-demo.ts <test-user-email-a> <test-user-email-b>',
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

  const [firstMembership, secondMembership] = await Promise.all([
    prisma.coupleMember.findFirst({
      where: { userId: firstUser.id, leftAt: null, couple: { status: 'ACTIVE' } },
      select: { coupleId: true },
    }),
    prisma.coupleMember.findFirst({
      where: { userId: secondUser.id, leftAt: null, couple: { status: 'ACTIVE' } },
      select: { coupleId: true },
    }),
  ])
  if (!firstMembership || firstMembership.coupleId !== secondMembership?.coupleId) {
    throw new Error('The two test accounts must belong to the same active couple.')
  }

  const coupleId = firstMembership.coupleId
  const members = await prisma.coupleMember.findMany({
    where: { coupleId, leftAt: null },
  })
  if (members.length !== 2)
    throw new Error('The demo list requires exactly two active members.')

  await prisma.$transaction(async (transaction) => {
    const list = await transaction.bucketList.upsert({
      where: { coupleId },
      create: {
        coupleId,
        createdById: firstUser.id,
        name: '[Mẫu] 10 trải nghiệm cùng nhau',
        description:
          'Một danh sách mẫu để thử phân loại, hoàn thành, ảnh kỷ niệm và thử thách.',
      },
      update: {},
    })

    const definitions = [
      {
        title: '[Mẫu] Cùng ngắm hoàng hôn',
        category: 'EXPERIENCE' as const,
        description: 'Tìm một nơi yên tĩnh và chụp ảnh kỷ niệm.',
        completedDaysAgo: 2,
      },
      {
        title: '[Mẫu] Nấu món ăn mới',
        category: 'FOOD' as const,
        description: 'Chọn công thức và cùng chuẩn bị bữa tối.',
        completedDaysAgo: 7,
      },
      {
        title: '[Mẫu] Đi bộ trên cung đường mới',
        category: 'TRAVEL' as const,
        description: 'Khám phá một góc thành phố chưa từng đến.',
        completedDaysAgo: 14,
      },
      {
        title: '[Mẫu] Học một điệu nhảy',
        category: 'LEARNING' as const,
        description: 'Chọn một bài nhạc và tập cùng nhau.',
        completedDaysAgo: 25,
      },
      {
        title: '[Mẫu] Tổ chức buổi picnic nhỏ',
        category: 'EXPERIENCE' as const,
        description: 'Chuẩn bị đồ ăn nhẹ và một tấm chăn.',
        completedDaysAgo: 35,
      },
      {
        title: '[Mẫu] Đi cắm trại cuối tuần',
        category: 'TRAVEL' as const,
        description: 'Chọn địa điểm và chuẩn bị đồ dùng.',
        completedDaysAgo: null,
      },
      {
        title: '[Mẫu] Thử quán ăn mới',
        category: 'FOOD' as const,
        description: 'Mỗi người chọn một món muốn nếm thử.',
        completedDaysAgo: null,
      },
      {
        title: '[Mẫu] Cùng học chụp ảnh',
        category: 'LEARNING' as const,
        description: 'Thử vài góc chụp chân dung cho nhau.',
        completedDaysAgo: null,
      },
    ]
    for (const [index, item] of definitions.entries()) {
      const existing = await transaction.bucketItem.findFirst({
        where: { listId: list.id, title: item.title },
        select: { id: true },
      })
      if (existing) continue
      const creatorId = index % 2 === 0 ? firstUser.id : secondUser.id
      await transaction.bucketItem.create({
        data: {
          listId: list.id,
          createdById: creatorId,
          title: item.title,
          description: item.description,
          category: item.category,
          ...(item.completedDaysAgo === null
            ? {}
            : {
                status: 'COMPLETED',
                completedAt: recentDate(item.completedDaysAgo),
                completedById: creatorId,
              }),
        },
      })
    }

    const photo = await transaction.photo.findFirst({
      where: { album: { coupleId } },
      select: { data: true, filename: true, mimeType: true },
    })
    const completedItem = await transaction.bucketItem.findFirst({
      where: {
        listId: list.id,
        title: '[Mẫu] Cùng ngắm hoàng hôn',
        status: 'COMPLETED',
      },
      include: { _count: { select: { evidence: true } } },
    })
    if (photo && completedItem && completedItem._count.evidence === 0) {
      await transaction.bucketEvidence.create({
        data: {
          itemId: completedItem.id,
          uploadedById: firstUser.id,
          filename: photo.filename,
          mimeType: photo.mimeType,
          byteSize: photo.data.byteLength,
          data: new Uint8Array(photo.data),
          caption: '[Mẫu] Ảnh minh chứng cho mục tiêu đã hoàn thành.',
        },
      })
    }

    const completedCount = await transaction.bucketItem.count({
      where: { listId: list.id, status: 'COMPLETED' },
    })
    if (completedCount >= 5) {
      await transaction.bucketBadgeAward.upsert({
        where: { listId_code: { listId: list.id, code: 'FIRST_5' } },
        create: { listId: list.id, code: 'FIRST_5', milestone: 5 },
        update: {},
      })
    }

    const shortChallenge = await transaction.bucketChallenge.findFirst({
      where: { listId: list.id, title: '[Mẫu] 7 ngày thử điều mới' },
      select: { id: true },
    })
    if (!shortChallenge) {
      await transaction.bucketChallenge.create({
        data: {
          listId: list.id,
          coupleId,
          createdById: firstUser.id,
          title: '[Mẫu] 7 ngày thử điều mới',
          durationDays: 7,
          targetCompletions: 3,
          startsOn: recentDate(2),
        },
      })
    }
    const longChallenge = await transaction.bucketChallenge.findFirst({
      where: { listId: list.id, title: '[Mẫu] 30 ngày tạo kỷ niệm' },
      select: { id: true },
    })
    if (!longChallenge) {
      await transaction.bucketChallenge.create({
        data: {
          listId: list.id,
          coupleId,
          createdById: secondUser.id,
          title: '[Mẫu] 30 ngày tạo kỷ niệm',
          durationDays: 30,
          targetCompletions: 3,
          startsOn: recentDate(22),
        },
      })
    }
  })

  console.log(
    'Seeded a shared bucket list with active/completed goals, photo evidence, a badge, and 7/30-day challenges.',
  )
  await prisma.$disconnect()
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Demo bucket-list seed failed.',
  )
  process.exitCode = 1
})
