import { randomInt } from 'node:crypto'
import type { DatePlaceCategory, DatePlanStatus } from '../generated/prisma/enums.js'
import type { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../models/prisma-client.js'
import { AppError } from '../utils/app-error.js'
import { createIdempotently } from './idempotency.service.js'
import { getActiveCouple } from './shared-space-access.js'
import type {
  CreateDatePlanInput,
  CreateDatePlaceInput,
  DatePlaceFilters,
  UpdateDatePlanInput,
  UpdateDatePlaceInput,
} from '../validators/dates.validators.js'

const placeInclude = {
  createdBy: { select: { id: true, displayName: true } },
  saves: { select: { userId: true } },
  reviews: {
    orderBy: { updatedAt: 'desc' as const },
    include: { createdBy: { select: { id: true, displayName: true } } },
  },
  plans: { where: { status: 'COMPLETED' as const }, select: { id: true } },
} as const

type DatePlaceView = Prisma.DatePlaceGetPayload<{ include: typeof placeInclude }>

const planInclude = {
  createdBy: { select: { id: true, displayName: true } },
  place: {
    select: {
      id: true,
      name: true,
      category: true,
      area: true,
      latitude: true,
      longitude: true,
    },
  },
} as const

interface Coordinate {
  latitude: number
  longitude: number
}

function toNumber(value: { toString(): string } | null): number | null {
  return value === null ? null : Number(value.toString())
}

function distanceKm(from: Coordinate, to: Coordinate): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180
  const latitudeDelta = radians(to.latitude - from.latitude)
  const longitudeDelta = radians(to.longitude - from.longitude)
  const originLatitude = radians(from.latitude)
  const targetLatitude = radians(to.latitude)
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(targetLatitude) *
      Math.sin(longitudeDelta / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function mapUrl(latitude: number | null, longitude: number | null): string | null {
  if (latitude === null || longitude === null) return null
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`
}

function placeResponse(
  place: DatePlaceView,
  userId: string,
  origin: Coordinate | null = null,
) {
  const latitude = toNumber(place.latitude)
  const longitude = toNumber(place.longitude)
  const calculatedDistance =
    origin && latitude !== null && longitude !== null
      ? distanceKm(origin, { latitude, longitude })
      : null
  const ratingAverage = place.reviews.length
    ? place.reviews.reduce((total, review) => total + review.rating, 0) /
      place.reviews.length
    : null
  return {
    id: place.id,
    name: place.name,
    category: place.category,
    area: place.area,
    address: place.address,
    description: place.description,
    minBudgetVnd: place.minBudgetVnd,
    maxBudgetVnd: place.maxBudgetVnd,
    latitude,
    longitude,
    mapUrl: mapUrl(latitude, longitude),
    distanceKm:
      calculatedDistance === null ? null : Math.round(calculatedDistance * 10) / 10,
    savedByMe: place.saves.some((save) => save.userId === userId),
    savedCount: place.saves.length,
    completedDateCount: place.plans.length,
    ratingAverage: ratingAverage === null ? null : Math.round(ratingAverage * 10) / 10,
    reviewCount: place.reviews.length,
    myRating:
      place.reviews.find((review) => review.createdById === userId)?.rating ?? null,
    reviews: place.reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      updatedAt: review.updatedAt.toISOString(),
      createdBy: review.createdBy,
    })),
    createdAt: place.createdAt.toISOString(),
    updatedAt: place.updatedAt.toISOString(),
    createdBy: place.createdBy,
  }
}

function budgetRangeError(): AppError {
  return new AppError(
    400,
    'INVALID_BUDGET_RANGE',
    'Ngân sách tối đa phải bằng hoặc lớn hơn mức tối thiểu.',
  )
}

export class DatesService {
  async listPlaces(userId: string, filters: DatePlaceFilters = {}) {
    const coupleId = await getActiveCouple(userId)
    const places = await getPrismaClient().datePlace.findMany({
      where: {
        coupleId,
        archivedAt: null,
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.area
          ? { area: { contains: filters.area, mode: 'insensitive' as const } }
          : {}),
        ...(filters.maxBudgetVnd !== undefined
          ? {
              OR: [
                { minBudgetVnd: null },
                { minBudgetVnd: { lte: filters.maxBudgetVnd } },
              ],
            }
          : {}),
        ...(filters.savedOnly ? { saves: { some: { userId } } } : {}),
      },
      orderBy: { name: 'asc' },
      take: 200,
      include: placeInclude,
    })

    const origin =
      filters.originLatitude !== undefined && filters.originLongitude !== undefined
        ? {
            latitude: filters.originLatitude,
            longitude: filters.originLongitude,
          }
        : null

    const mapped = places.map((place) => placeResponse(place, userId, origin))

    const withinDistance = mapped.filter(
      (place) =>
        filters.maxDistanceKm === undefined ||
        (place.distanceKm !== null && place.distanceKm <= filters.maxDistanceKm),
    )
    if (origin)
      withinDistance.sort(
        (first, second) =>
          (first.distanceKm ?? Infinity) - (second.distanceKm ?? Infinity),
      )
    return withinDistance
  }

  async listSavedPlaces(userId: string) {
    return this.listPlaces(userId, { savedOnly: true })
  }

  async getPlace(userId: string, placeId: string) {
    const coupleId = await getActiveCouple(userId)
    const place = await getPrismaClient().datePlace.findFirst({
      where: { id: placeId, coupleId, archivedAt: null },
      include: placeInclude,
    })
    if (!place)
      throw new AppError(404, 'PLACE_NOT_FOUND', 'Không tìm thấy địa điểm này.')
    return placeResponse(place, userId)
  }

  async createPlace(
    userId: string,
    input: CreateDatePlaceInput,
    idempotencyKey: string,
  ) {
    const coupleId = await getActiveCouple(userId)
    const created = await createIdempotently({
      userId,
      scope: 'date-places:create',
      key: idempotencyKey,
      payload: input,
      create: (transaction) =>
        transaction.datePlace.create({
          data: { ...input, coupleId, createdById: userId },
        }),
      find: (transaction, id) =>
        transaction.datePlace.findFirst({
          where: { id, coupleId, createdById: userId },
        }),
    })
    return this.getPlace(userId, created.id)
  }

  async updatePlace(userId: string, placeId: string, input: UpdateDatePlaceInput) {
    const coupleId = await getActiveCouple(userId)
    const prisma = getPrismaClient()
    const existing = await prisma.datePlace.findFirst({
      where: { id: placeId, coupleId, archivedAt: null },
    })
    if (!existing)
      throw new AppError(404, 'PLACE_NOT_FOUND', 'Không tìm thấy địa điểm này.')
    if (existing.createdById !== userId) {
      throw new AppError(
        403,
        'PLACE_EDIT_FORBIDDEN',
        'Chỉ người tạo mới có thể sửa địa điểm này.',
      )
    }
    const minBudgetVnd = Object.hasOwn(input, 'minBudgetVnd')
      ? input.minBudgetVnd!
      : existing.minBudgetVnd
    const maxBudgetVnd = Object.hasOwn(input, 'maxBudgetVnd')
      ? input.maxBudgetVnd!
      : existing.maxBudgetVnd
    if (minBudgetVnd !== null && maxBudgetVnd !== null && maxBudgetVnd < minBudgetVnd) {
      throw budgetRangeError()
    }
    const latitude = Object.hasOwn(input, 'latitude')
      ? input.latitude!
      : toNumber(existing.latitude)
    const longitude = Object.hasOwn(input, 'longitude')
      ? input.longitude!
      : toNumber(existing.longitude)
    if ((latitude === null) !== (longitude === null)) {
      throw new AppError(400, 'INCOMPLETE_COORDINATES', 'Hãy nhập cả vĩ độ và kinh độ.')
    }
    await prisma.datePlace.update({
      where: { id: existing.id },
      data: {
        ...input,
        ...(Object.hasOwn(input, 'latitude') ? { latitude: input.latitude } : {}),
        ...(Object.hasOwn(input, 'longitude') ? { longitude: input.longitude } : {}),
      },
    })
    return this.getPlace(userId, existing.id)
  }

  async archivePlace(userId: string, placeId: string) {
    const coupleId = await getActiveCouple(userId)
    const result = await getPrismaClient().datePlace.updateMany({
      where: { id: placeId, coupleId, createdById: userId, archivedAt: null },
      data: { archivedAt: new Date() },
    })
    if (result.count !== 1) {
      throw new AppError(404, 'PLACE_NOT_FOUND', 'Không tìm thấy địa điểm của bạn.')
    }
  }

  async savePlace(userId: string, placeId: string) {
    const coupleId = await getActiveCouple(userId)
    const place = await getPrismaClient().datePlace.findFirst({
      where: { id: placeId, coupleId, archivedAt: null },
      select: { id: true },
    })
    if (!place)
      throw new AppError(404, 'PLACE_NOT_FOUND', 'Không tìm thấy địa điểm này.')
    await getPrismaClient().datePlaceSave.upsert({
      where: { placeId_userId: { placeId, userId } },
      create: { placeId, userId },
      update: {},
    })
  }

  async removeSavedPlace(userId: string, placeId: string) {
    const coupleId = await getActiveCouple(userId)
    await getPrismaClient().datePlaceSave.deleteMany({
      where: { placeId, userId, place: { coupleId } },
    })
  }

  async saveReview(
    userId: string,
    placeId: string,
    input: { rating: number; comment: string | null },
  ) {
    const coupleId = await getActiveCouple(userId)
    const place = await getPrismaClient().datePlace.findFirst({
      where: { id: placeId, coupleId, archivedAt: null },
      select: { id: true },
    })
    if (!place)
      throw new AppError(404, 'PLACE_NOT_FOUND', 'Không tìm thấy địa điểm này.')
    return getPrismaClient().datePlaceReview.upsert({
      where: { placeId_createdById: { placeId, createdById: userId } },
      create: {
        placeId,
        createdById: userId,
        rating: input.rating,
        comment: input.comment,
      },
      update: { rating: input.rating, comment: input.comment },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  }

  async getRecommendations(userId: string) {
    const places = await this.listPlaces(userId)
    if (places.length === 0) return []
    const categoryRatings = new Map<DatePlaceCategory, number[]>()
    for (const place of places) {
      if (place.myRating === null) continue
      categoryRatings.set(place.category, [
        ...(categoryRatings.get(place.category) ?? []),
        place.myRating,
      ])
    }
    return places
      .map((place) => {
        const ratings = categoryRatings.get(place.category) ?? []
        const preference = ratings.length
          ? ratings.reduce((total, rating) => total + rating, 0) / ratings.length
          : 0
        const popularity =
          (place.ratingAverage ?? 0) +
          Math.log2(place.savedCount + 1) +
          Math.log2(place.completedDateCount + 1)
        const score = preference * 2 + popularity
        const reason =
          preference > 0
            ? 'Dựa trên đánh giá trước đây của bạn'
            : place.savedCount > 0 || place.completedDateCount > 0
              ? 'Được hai bạn lưu hoặc chọn cho buổi hẹn'
              : 'Gợi ý từ danh sách địa điểm của hai bạn'
        return { ...place, score, reason }
      })
      .sort((first, second) => second.score - first.score)
      .slice(0, 10)
  }

  async chooseRandomPlace(userId: string, filters: DatePlaceFilters = {}) {
    const places = await this.listPlaces(userId, filters)
    if (places.length === 0) {
      throw new AppError(404, 'NO_MATCHING_PLACE', 'Chưa có địa điểm nào khớp bộ lọc.')
    }
    return places[randomInt(places.length)]
  }

  async listPlans(userId: string, status?: DatePlanStatus) {
    const coupleId = await getActiveCouple(userId)
    const plans = await getPrismaClient().datePlan.findMany({
      where: { coupleId, ...(status ? { status } : {}) },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
      take: 200,
      include: planInclude,
    })
    return plans.map((plan) => ({
      ...plan,
      scheduledAt: plan.scheduledAt.toISOString(),
      completedAt: plan.completedAt?.toISOString() ?? null,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
      place: plan.place
        ? {
            ...plan.place,
            latitude: toNumber(plan.place.latitude),
            longitude: toNumber(plan.place.longitude),
            mapUrl: mapUrl(
              toNumber(plan.place.latitude),
              toNumber(plan.place.longitude),
            ),
          }
        : null,
    }))
  }

  async createPlan(userId: string, input: CreateDatePlanInput, idempotencyKey: string) {
    const coupleId = await getActiveCouple(userId)
    const plan = await createIdempotently({
      userId,
      scope: 'date-plans:create',
      key: idempotencyKey,
      payload: input,
      create: async (transaction) => {
        if (input.placeId) {
          const place = await transaction.datePlace.findFirst({
            where: { id: input.placeId, coupleId, archivedAt: null },
            select: { id: true },
          })
          if (!place) {
            throw new AppError(
              404,
              'PLACE_NOT_FOUND',
              'Không tìm thấy địa điểm đang hoạt động trong không gian này.',
            )
          }
        }
        return transaction.datePlan.create({
          data: { ...input, coupleId, createdById: userId },
        })
      },
      find: (transaction, id) =>
        transaction.datePlan.findFirst({ where: { id, coupleId } }),
    })
    return (await this.getPlan(userId, plan.id))!
  }

  async updatePlan(userId: string, planId: string, input: UpdateDatePlanInput) {
    const coupleId = await getActiveCouple(userId)
    const prisma = getPrismaClient()
    const existing = await prisma.datePlan.findFirst({
      where: { id: planId, coupleId },
    })
    if (!existing)
      throw new AppError(404, 'DATE_PLAN_NOT_FOUND', 'Không tìm thấy kế hoạch này.')
    if (Object.hasOwn(input, 'placeId') && input.placeId) {
      await this.assertPlaceAvailable(coupleId, input.placeId)
    }
    const completedAt =
      input.status === 'COMPLETED'
        ? existing.status === 'COMPLETED' && existing.completedAt
          ? existing.completedAt
          : new Date()
        : input.status !== undefined
          ? null
          : undefined
    const result = await prisma.datePlan.updateMany({
      where: { id: planId, coupleId },
      data: { ...input, ...(completedAt !== undefined ? { completedAt } : {}) },
    })
    if (result.count !== 1)
      throw new AppError(404, 'DATE_PLAN_NOT_FOUND', 'Không tìm thấy kế hoạch này.')
    return (await this.getPlan(userId, planId))!
  }

  async removePlan(userId: string, planId: string) {
    const coupleId = await getActiveCouple(userId)
    const plan = await getPrismaClient().datePlan.findFirst({
      where: { id: planId, coupleId },
      select: { id: true, status: true, createdById: true },
    })
    if (!plan)
      throw new AppError(404, 'DATE_PLAN_NOT_FOUND', 'Không tìm thấy kế hoạch này.')
    if (plan.createdById !== userId) {
      throw new AppError(
        403,
        'DATE_PLAN_DELETE_FORBIDDEN',
        'Chỉ người tạo mới có thể xóa kế hoạch này.',
      )
    }
    if (plan.status === 'COMPLETED') {
      throw new AppError(
        409,
        'COMPLETED_PLAN_PROTECTED',
        'Kế hoạch đã hoàn thành được giữ trong lịch sử; hãy đổi trạng thái nếu cần điều chỉnh.',
      )
    }
    await getPrismaClient().datePlan.delete({ where: { id: plan.id } })
  }

  private async getPlan(userId: string, planId: string) {
    const coupleId = await getActiveCouple(userId)
    const plan = await getPrismaClient().datePlan.findFirst({
      where: { id: planId, coupleId },
      include: planInclude,
    })
    if (!plan)
      throw new AppError(404, 'DATE_PLAN_NOT_FOUND', 'Không tìm thấy kế hoạch này.')
    return {
      ...plan,
      scheduledAt: plan.scheduledAt.toISOString(),
      completedAt: plan.completedAt?.toISOString() ?? null,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
      place: plan.place
        ? {
            ...plan.place,
            latitude: toNumber(plan.place.latitude),
            longitude: toNumber(plan.place.longitude),
            mapUrl: mapUrl(
              toNumber(plan.place.latitude),
              toNumber(plan.place.longitude),
            ),
          }
        : null,
    }
  }

  private async assertPlaceAvailable(coupleId: string, placeId: string) {
    const place = await getPrismaClient().datePlace.findFirst({
      where: { id: placeId, coupleId, archivedAt: null },
      select: { id: true },
    })
    if (!place)
      throw new AppError(
        404,
        'PLACE_NOT_FOUND',
        'Không tìm thấy địa điểm đang hoạt động trong không gian này.',
      )
  }
}
