import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { fetchUsers } from '../api'
import {
  applyUserBanOverlay,
  USERS_PAGE_LIMIT,
  type AdminUser,
  type UserBanOverlay,
  type UsersPage,
} from '../model'

const SEARCH_DEBOUNCE_MS = 250

export function useUsersQuery() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [banOverlays, setBanOverlays] = useState<Record<string, UserBanOverlay>>({})

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = searchInput.trim()
      setDebouncedSearch((prev) => {
        if (prev !== nextSearch) {
          setPage(1)
        }
        return nextSearch
      })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [searchInput])

  const updateSearch = useCallback((value: string) => {
    setSearchInput(value)
    if (value.trim() === '') {
      setDebouncedSearch('')
      setPage(1)
    }
  }, [])

  const applySearchImmediately = useCallback(() => {
    const nextSearch = searchInput.trim()
    setDebouncedSearch(nextSearch)
    setPage(1)
  }, [searchInput])

  const query = useQuery({
    queryKey: ['admin', 'users', page, USERS_PAGE_LIMIT, debouncedSearch],
    queryFn: ({ signal }) =>
      fetchUsers({
        page,
        limit: USERS_PAGE_LIMIT,
        search: debouncedSearch,
        signal,
      }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  })

  const users = useMemo<AdminUser[]>(() => {
    const raw = query.data?.data ?? []
    return raw.map((user) => applyUserBanOverlay(user, banOverlays[user.id]))
  }, [query.data?.data, banOverlays])

  const recordBanResult = useCallback(
    (userId: string, overlay: UserBanOverlay) => {
      setBanOverlays((prev) => ({ ...prev, [userId]: overlay }))
      queryClient.setQueriesData<UsersPage>(
        { queryKey: ['admin', 'users'] },
        (existing) => {
          if (!existing) return existing
          return {
            ...existing,
            data: existing.data.map((item) =>
              item.id === userId ? applyUserBanOverlay(item, overlay) : item,
            ),
          }
        },
      )
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
    [queryClient],
  )

  const hasUsableData = query.data !== undefined
  const searching = searchInput.trim() !== debouncedSearch

  return {
    page,
    setPage,
    searchInput,
    debouncedSearch,
    updateSearch,
    applySearchImmediately,
    users,
    meta: query.data?.meta ?? null,
    error: query.isError ? query.error.message : null,
    initialLoading: query.isPending,
    refreshing: (query.isFetching || query.isPlaceholderData) && hasUsableData,
    searching,
    hasUsableData,
    isStale: hasUsableData && query.isError,
    lastUpdatedAt: query.dataUpdatedAt || null,
    refreshNow: () => void query.refetch(),
    recordBanResult,
  }
}
