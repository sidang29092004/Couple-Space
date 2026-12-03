import { getPrismaClient } from '../models/prisma-client.js'
import { getActiveCouple } from './shared-space-access.js'

const dayMilliseconds = 86_400_000

function daysTogether(startedOn: Date | null, today = new Date()): number | null {
  if (!startedOn) return null

  const start = Date.UTC(
    startedOn.getUTCFullYear(),
    startedOn.getUTCMonth(),
    startedOn.getUTCDate(),
  )
  const current = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  return Math.max(0, Math.floor((current - start) / dayMilliseconds) + 1)
}

export class StatisticsService {
  async getSummary(userId: string) {
    const coupleId = await getActiveCouple(userId)
    const prisma = getPrismaClient()
    const [couple, completedDatesCount, visitedPlaces, sharedPhotoCount, completedGoalsCount] =
      await Promise.all([
        prisma.couple.findUnique({
          where: { id: coupleId },
          select: { relationshipStartDate: true },
        }),
        prisma.datePlan.count({ where: { coupleId, status: 'COMPLETED' } }),
        prisma.datePlan.findMany({
          where: { coupleId, status: 'COMPLETED', placeId: { not: null } },
          distinct: ['placeId'],
          select: { placeId: true },
        }),
        prisma.photo.count({
          where: { album: { coupleId, visibility: 'SHARED' } },
        }),
        prisma.bucketItem.count({
          where: { list: { coupleId }, status: 'COMPLETED' },
        }),
      ])

    return {
      statistics: {
        relationshipStartDate:
          couple?.relationshipStartDate?.toISOString().slice(0, 10) ?? null,
        daysTogether: daysTogether(couple?.relationshipStartDate ?? null),
        completedDatesCount,
        visitedPlacesCount: visitedPlaces.length,
        sharedPhotoCount,
        completedGoalsCount,
      },
    }
  }
}
