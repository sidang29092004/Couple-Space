import { getPrismaClient } from '../models/prisma-client.js'

async function main() {
  const [emailOne, emailTwo] = process.argv.slice(2)
  if (!emailOne || !emailTwo) {
    throw new Error(
      'Usage: tsx src/scripts/seed-fun-demo.ts <test-user-email-a> <test-user-email-b>',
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
  const coupleId = firstMembership.coupleId
  const definitions = [
    {
      title: '[Mẫu] Một buổi tối không màn hình',
      description: 'Cùng chọn một khoảng thời gian để trò chuyện và cất điện thoại.',
      createdById: firstUser.id,
      status: 'ACTIVE' as const,
    },
    {
      title: '[Mẫu] Cùng thử một quán mới',
      description: 'Chọn một địa điểm trong danh sách hẹn hò và kể lại món yêu thích.',
      createdById: secondUser.id,
      status: 'COMPLETED' as const,
    },
    {
      title: '[Mẫu] Gửi nhau một lời khen',
      description: 'Nói một điều cụ thể mà bạn trân trọng ở người kia.',
      createdById: firstUser.id,
      status: 'ACTIVE' as const,
    },
  ]

  for (const [index, definition] of definitions.entries()) {
    const existing = await prisma.funChallenge.findFirst({
      where: { coupleId, title: definition.title },
      select: { id: true },
    })
    if (existing) continue
    await prisma.funChallenge.create({
      data: {
        ...definition,
        coupleId,
        ...(definition.status === 'COMPLETED'
          ? {
              completedAt: new Date(Date.now() - (index + 1) * 86_400_000),
              completedById: secondUser.id,
            }
          : {}),
      },
    })
  }

  console.log('Seeded demo couple fun challenges (active and completed).')
  await prisma.$disconnect()
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Demo fun seed failed.')
  process.exitCode = 1
})
