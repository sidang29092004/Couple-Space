import type { User } from '../generated/prisma/client.js'
import type { SafeUser } from '../interfaces/auth.interfaces.js'

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    birthDate: user.birthDate?.toISOString().slice(0, 10) ?? null,
    createdAt: user.createdAt.toISOString(),
  }
}
