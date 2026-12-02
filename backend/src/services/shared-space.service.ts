import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { getActiveCouple } from './shared-space-access.js'

function annualDateInYear(month: number, day: number, year: number): Date {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1, Math.min(day, lastDay)))
}

function nextAnnualDate(month: number, day: number, today: Date): Date {
  const thisYear = annualDateInYear(month, day, today.getUTCFullYear())
  return thisYear < today
    ? annualDateInYear(month, day, today.getUTCFullYear() + 1)
    : thisYear
}

function nextMonthlyDate(day: number, today: Date): Date {
  let year = today.getUTCFullYear()
  let month = today.getUTCMonth()
  let lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  let candidate = new Date(Date.UTC(year, month, Math.min(day, lastDay)))
  if (candidate < today) {
    month += 1
    if (month > 11) {
      month = 0
      year += 1
    }
    lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    candidate = new Date(Date.UTC(year, month, Math.min(day, lastDay)))
  }
  return candidate
}

function daysUntil(date: Date, today: Date): number {
  return Math.round((date.getTime() - today.getTime()) / 86_400_000)
}

export class SharedSpaceService {
  async getDashboard(userId: string) {
    const membership = await getPrismaClient().coupleMember.findFirst({
      where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
      include: {
        couple: {
          include: {
            members: {
              where: { leftAt: null },
              orderBy: { joinedAt: 'asc' },
              select: {
                shareBirthDate: true,
                user: { select: { id: true, displayName: true, birthDate: true } },
              },
            },
          },
        },
      },
    })

    if (!membership) {
      return {
        couple: null,
        daysTogether: null,
        nextAnniversary: null,
        upcomingEvents: [],
        generatedDates: [],
        featuredPhotos: [],
      }
    }

    const { couple } = membership
    const today = new Date()
    const utcToday = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
    )
    const upcoming: Array<{
      id: string
      title: string
      kind: string
      startsAt: string
      daysUntil: number
      generated: boolean
    }> = []
    const generatedDates: typeof upcoming = []

    if (couple.relationshipStartDate) {
      const anniversary = nextAnnualDate(
        couple.relationshipStartDate.getUTCMonth() + 1,
        couple.relationshipStartDate.getUTCDate(),
        utcToday,
      )
      const anniversaryEvent = {
        id: `anniversary-${couple.id}`,
        title: 'Ngày kỷ niệm của hai bạn',
        kind: 'ANNIVERSARY',
        startsAt: anniversary.toISOString(),
        daysUntil: daysUntil(anniversary, utcToday),
        generated: true,
      }
      upcoming.push(anniversaryEvent)
      generatedDates.push(anniversaryEvent)

      const monthlyAnniversary = nextMonthlyDate(
        couple.relationshipStartDate.getUTCDate(),
        utcToday,
      )
      const monthlyEvent = {
        id: `monthly-anniversary-${couple.id}`,
        title: 'Kỷ niệm tháng của hai bạn',
        kind: 'MONTHLY_ANNIVERSARY',
        startsAt: monthlyAnniversary.toISOString(),
        daysUntil: daysUntil(monthlyAnniversary, utcToday),
        generated: true,
      }
      upcoming.push(monthlyEvent)
      generatedDates.push(monthlyEvent)
    }

    const commonHolidays = [
      { id: 'valentine', title: 'Valentine', month: 2, day: 14 },
      { id: 'womens-day', title: 'Ngày Quốc tế Phụ nữ', month: 3, day: 8 },
      {
        id: 'vietnamese-womens-day',
        title: 'Ngày Phụ nữ Việt Nam',
        month: 10,
        day: 20,
      },
      { id: 'christmas', title: 'Giáng sinh', month: 12, day: 25 },
    ]
    for (const holiday of commonHolidays) {
      const date = nextAnnualDate(holiday.month, holiday.day, utcToday)
      const holidayEvent = {
        id: `holiday-${holiday.id}-${couple.id}`,
        title: holiday.title,
        kind: 'HOLIDAY',
        startsAt: date.toISOString(),
        daysUntil: daysUntil(date, utcToday),
        generated: true,
      }
      upcoming.push(holidayEvent)
      generatedDates.push(holidayEvent)
    }

    for (const member of couple.members) {
      if (!member.shareBirthDate || !member.user.birthDate) continue
      const birthday = nextAnnualDate(
        member.user.birthDate.getUTCMonth() + 1,
        member.user.birthDate.getUTCDate(),
        utcToday,
      )
      const birthdayEvent = {
        id: `birthday-${member.user.id}`,
        title: `Sinh nhật ${member.user.displayName}`,
        kind: 'BIRTHDAY',
        startsAt: birthday.toISOString(),
        daysUntil: daysUntil(birthday, utcToday),
        generated: true,
      }
      upcoming.push(birthdayEvent)
      generatedDates.push(birthdayEvent)
    }

    const events = await getPrismaClient().calendarEvent.findMany({
      where: {
        coupleId: couple.id,
        startsAt: { gte: today },
        OR: [{ visibility: 'SHARED' }, { createdById: userId }],
      },
      orderBy: { startsAt: 'asc' },
      take: 8,
      select: {
        id: true,
        title: true,
        kind: true,
        startsAt: true,
        reminderMinutes: true,
      },
    })
    upcoming.push(
      ...events.map((event) => ({
        id: event.id,
        title: event.title,
        kind: event.kind,
        startsAt: event.startsAt.toISOString(),
        daysUntil: daysUntil(
          new Date(
            Date.UTC(
              event.startsAt.getUTCFullYear(),
              event.startsAt.getUTCMonth(),
              event.startsAt.getUTCDate(),
            ),
          ),
          utcToday,
        ),
        generated: false,
        reminderDue:
          event.reminderMinutes !== null &&
          event.startsAt.getTime() - today.getTime() <= event.reminderMinutes * 60_000,
      })),
    )
    upcoming.sort((a, b) => a.startsAt.localeCompare(b.startsAt))

    const photos = await getPrismaClient().photo.findMany({
      where: {
        isFavorite: true,
        album: {
          coupleId: couple.id,
          OR: [{ visibility: 'SHARED' }, { createdById: userId }],
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: { id: true, albumId: true, caption: true, createdAt: true },
    })

    return {
      couple: {
        id: couple.id,
        name: couple.name,
        relationshipStartDate:
          couple.relationshipStartDate?.toISOString().slice(0, 10) ?? null,
        members: couple.members.map(({ user: member }) => ({
          id: member.id,
          displayName: member.displayName,
        })),
      },
      daysTogether: couple.relationshipStartDate
        ? Math.max(
            0,
            daysUntil(
              utcToday,
              new Date(
                Date.UTC(
                  couple.relationshipStartDate.getUTCFullYear(),
                  couple.relationshipStartDate.getUTCMonth(),
                  couple.relationshipStartDate.getUTCDate(),
                ),
              ),
            ) + 1,
          )
        : null,
      nextAnniversary: upcoming.find((event) => event.kind === 'ANNIVERSARY') ?? null,
      upcomingEvents: upcoming.slice(0, 5),
      generatedDates,
      featuredPhotos: photos.map((photo) => ({
        ...photo,
        createdAt: photo.createdAt.toISOString(),
        imageUrl: `/api/v1/albums/${photo.albumId}/photos/${photo.id}/content`,
      })),
    }
  }

  async getPrivacy(userId: string) {
    const membership = await getPrismaClient().coupleMember.findFirst({
      where: { userId, leftAt: null, couple: { status: 'ACTIVE' } },
      select: { shareBirthDate: true },
    })
    return {
      birthdayShared: membership?.shareBirthDate ?? false,
      hasCouple: Boolean(membership),
    }
  }

  async updatePrivacy(userId: string, birthdayShared: unknown) {
    if (typeof birthdayShared !== 'boolean') {
      throw new AppError(
        400,
        'INVALID_PRIVACY_SETTING',
        'Hãy chọn trạng thái chia sẻ ngày sinh hợp lệ.',
      )
    }
    const coupleId = await getActiveCouple(userId)
    await getPrismaClient().coupleMember.update({
      where: { coupleId_userId: { coupleId, userId } },
      data: { shareBirthDate: birthdayShared },
    })
    return { birthdayShared }
  }
}
