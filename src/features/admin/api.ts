import { fetchApi } from '../../shared/api/client'
import {
  extractServerErrorMessage,
  mapUsersResponse,
  USERS_PAGE_LIMIT,
  type BanActionResponse,
  type UsersPage,
} from './model'

export type FetchUsersParams = {
  page: number
  limit?: number
  search?: string
  signal?: AbortSignal
}

/** Fetch paginated users for the Admin Users view, using server-side search when provided. */
export const fetchUsers = async ({
  page,
  limit = USERS_PAGE_LIMIT,
  search = '',
  signal,
}: FetchUsersParams): Promise<UsersPage> => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  const trimmedSearch = search.trim()
  if (trimmedSearch) {
    params.set('search', trimmedSearch)
  }

  const response = await fetchApi(`/users?${params.toString()}`, { signal })
  if (!response.ok) {
    const bodyText = await response.text()
    throw new Error(extractServerErrorMessage(bodyText, response.status, 'Unable to load users'))
  }

  const json: unknown = await response.json()
  return mapUsersResponse(json, { page, limit })
}

/** Ban a user account with a reason; surfaces gateway/auth-service error messages cleanly. */
export const banUser = async ({
  id,
  reason,
}: {
  id: string
  reason: string
}): Promise<BanActionResponse> => {
  const response = await fetchApi(`/users/${encodeURIComponent(id)}/ban`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  })

  if (!response.ok) {
    const bodyText = await response.text()
    throw new Error(extractServerErrorMessage(bodyText, response.status, 'Unable to ban user'))
  }

  return (await response.json()) as BanActionResponse
}

/** Unban a previously banned user account. */
export const unbanUser = async (id: string): Promise<BanActionResponse> => {
  const response = await fetchApi(`/users/${encodeURIComponent(id)}/unban`, {
    method: 'POST',
  })

  if (!response.ok) {
    const bodyText = await response.text()
    throw new Error(extractServerErrorMessage(bodyText, response.status, 'Unable to unban user'))
  }

  return (await response.json()) as BanActionResponse
}
