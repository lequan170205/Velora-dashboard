export const BAN_REASON_MIN_LENGTH = 3
export const BAN_REASON_MAX_LENGTH = 500
export const USERS_PAGE_LIMIT = 10

export type UserStatus = 'ACTIVE' | 'BANNED'

export type AdminUser = {
  id: string
  email: string
  fullName: string
  username: string | null
  picture: string | null
  createdAt: string
  status: UserStatus
  bannedAt: string | null
  banReason: string | null
  bannedBy: string | null
  roles: string[] | null
}

export type UsersPaginationMeta = {
  total: number
  page: number
  limit: number
  lastPage: number
}

export type UsersPage = {
  data: AdminUser[]
  meta: UsersPaginationMeta
}

export type BanActionResponse = {
  id: string
  status: UserStatus
  message: string
}

export type UserBanOverlay = {
  status: UserStatus
  banReason: string | null
  bannedAt: string | null
  bannedBy: string | null
}

export type BanReasonValidation = {
  valid: boolean
  reason: string
  error: string | null
}

export type BanRestriction = {
  disabled: boolean
  reason: string | null
}

const optionalString = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

const normalizeUserStatus = (value: unknown): UserStatus =>
  typeof value === 'string' && value.toUpperCase() === 'BANNED' ? 'BANNED' : 'ACTIVE'

const normalizeRoles = (value: unknown): string[] | null => {
  if (!Array.isArray(value)) return null
  const roles = value
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean)
  return roles.length > 0 ? roles : []
}

/** Normalize one user record from GET /users while keeping optional ban/role fields nullable. */
export const mapUserRecord = (raw: unknown): AdminUser => {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Malformed user record in API response')
  }

  const record = raw as Record<string, unknown>
  if (typeof record.id !== 'string' || !record.id) {
    throw new Error('User record is missing an id')
  }

  return {
    id: record.id,
    email: typeof record.email === 'string' ? record.email : '',
    fullName: typeof record.fullName === 'string' ? record.fullName : '',
    username: optionalString(record.username),
    picture: optionalString(record.picture),
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : '',
    status: normalizeUserStatus(record.status),
    bannedAt: optionalString(record.bannedAt),
    banReason: optionalString(record.banReason),
    bannedBy: optionalString(record.bannedBy),
    roles: normalizeRoles(record.roles),
  }
}

const finitePositiveInt = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : fallback

/** Map the paginated GET /users payload into typed records and pagination metadata. */
export const mapUsersResponse = (
  raw: unknown,
  fallback: { page?: number; limit?: number } = {},
): UsersPage => {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Malformed users list response')
  }

  const payload = raw as Record<string, unknown>
  if (!Array.isArray(payload.data)) {
    throw new Error('Users response is missing data array')
  }

  const data = payload.data.map(mapUserRecord)
  const rawMeta =
    payload.meta && typeof payload.meta === 'object'
      ? (payload.meta as Record<string, unknown>)
      : {}

  const limit = Math.max(1, finitePositiveInt(rawMeta.limit, fallback.limit ?? USERS_PAGE_LIMIT))
  const page = Math.max(1, finitePositiveInt(rawMeta.page, fallback.page ?? 1))
  const total = finitePositiveInt(rawMeta.total, data.length)
  const computedLastPage = Math.ceil(total / limit)
  const lastPage = finitePositiveInt(rawMeta.lastPage, computedLastPage)

  return {
    data,
    meta: { total, page, limit, lastPage },
  }
}

/** Merge in-session ban/unban updates without overriding fields returned by the API. */
export const applyUserBanOverlay = (
  user: AdminUser,
  overlay?: UserBanOverlay | null,
): AdminUser => {
  if (!overlay) return user

  if (overlay.status === 'ACTIVE') {
    return {
      ...user,
      status: 'ACTIVE',
      banReason: null,
      bannedAt: null,
      bannedBy: null,
    }
  }

  return {
    ...user,
    status: 'BANNED',
    banReason: user.banReason ?? overlay.banReason,
    bannedAt: user.bannedAt ?? overlay.bannedAt,
    bannedBy: user.bannedBy ?? overlay.bannedBy,
  }
}

/** Validate a ban reason against required non-empty and length bounds (3..500 chars). */
export const validateBanReason = (value: string): BanReasonValidation => {
  const reason = value.trim()
  if (reason.length === 0) {
    return { valid: false, reason, error: 'Enter a ban reason.' }
  }
  if (reason.length < BAN_REASON_MIN_LENGTH) {
    return {
      valid: false,
      reason,
      error: `Ban reason must be at least ${BAN_REASON_MIN_LENGTH} characters.`,
    }
  }
  if (reason.length > BAN_REASON_MAX_LENGTH) {
    return {
      valid: false,
      reason,
      error: `Ban reason must be ${BAN_REASON_MAX_LENGTH} characters or fewer.`,
    }
  }
  return { valid: true, reason, error: null }
}

/** Determine whether banning a user must be disabled in the UI (self or exposed ADMIN role). */
export const getUserBanRestriction = (
  user: Pick<AdminUser, 'id' | 'roles'>,
  currentAdmin?: { id?: string | null } | null,
): BanRestriction => {
  if (currentAdmin?.id && user.id === currentAdmin.id) {
    return { disabled: true, reason: 'You cannot ban your own account.' }
  }
  if (user.roles?.some((role) => role.toUpperCase() === 'ADMIN')) {
    return { disabled: true, reason: 'Administrator accounts cannot be banned.' }
  }
  return { disabled: false, reason: null }
}

/** Derive a single uppercase avatar initial from full name, username, or email. */
export const getAvatarInitial = (
  user: Pick<AdminUser, 'fullName' | 'username' | 'email'>,
): string => {
  const source =
    user.fullName.trim() ||
    (user.username ?? '').trim() ||
    user.email.trim()
  if (!source) return '?'
  return Array.from(source)[0].toUpperCase()
}

/** Extract a readable message from NestJS/Zod JSON error payloads or plain-text bodies. */
export const extractServerErrorMessage = (
  bodyText: string,
  status: number,
  fallback: string,
): string => {
  const trimmed = bodyText.trim()
  if (!trimmed) return `${fallback} (${status})`

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>
    if (Array.isArray(parsed.errors)) {
      const details = parsed.errors
        .map((item) =>
          item && typeof item === 'object' && typeof (item as { message?: unknown }).message === 'string'
            ? (item as { message: string }).message.trim()
            : '',
        )
        .filter(Boolean)
      if (details.length > 0) return details.join(' · ')
    }

    if (Array.isArray(parsed.message)) {
      const messages = parsed.message
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
      if (messages.length > 0) return messages.join(' · ')
    }

    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message.trim()
    }

    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error.trim()
    }
  } catch {
    // Body is plain text; fall through.
  }

  if (trimmed.startsWith('<')) {
    return `${fallback} (${status})`
  }

  return trimmed
}
