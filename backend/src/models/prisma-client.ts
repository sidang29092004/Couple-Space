import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'

let prismaClient: PrismaClient | undefined

export function getPrismaClient(): PrismaClient {
  if (prismaClient) return prismaClient

  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL must be set before using the database')
  }

  prismaClient = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  })

  return prismaClient
}
