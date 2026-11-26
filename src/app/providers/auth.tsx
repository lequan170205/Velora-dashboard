import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { fetchApi, subscribeToSessionExpired } from '../../shared/api/client'

type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'

export type AuthUser = {
  id: string
  email?: string
  fullName?: string
  username?: string | null
  roles: string[]
}

type AuthContextValue = {
  status: AuthStatus
  user: AuthUser | null
  loginError: string | null
  loginPending: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)
const SESSION_RETRY_DELAY_MS = 3_000

const parseAdminUser = (raw: unknown): AuthUser | null => {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (typeof record.id !== 'string' || !Array.isArray(record.roles)) return null
  const roles = record.roles.filter((role): role is string => typeof role === 'string')
  if (!roles.includes('ADMIN')) return null
  return {
    id: record.id,
    email: typeof record.email === 'string' ? record.email : undefined,
    fullName: typeof record.fullName === 'string' ? record.fullName : undefined,
    username: typeof record.username === 'string' ? record.username : null,
    roles,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loginError, setLoginError] = useState<string | null>(null)
  const [loginPending, setLoginPending] = useState(false)

  useEffect(() => {
    let cancelled = false
    let retryTimer: ReturnType<typeof setTimeout> | null = null

    const scheduleRetry = () => {
      if (cancelled || retryTimer) return
      retryTimer = setTimeout(() => {
        retryTimer = null
        void verifySession()
      }, SESSION_RETRY_DELAY_MS)
    }

    const verifySession = async () => {
      try {
        const response = await fetchApi('/auth/me')
        if (cancelled) return

        if (response.status === 401 || response.status === 403) {
          setUser(null)
          setStatus('unauthenticated')
          return
        }

        if (!response.ok) {
          scheduleRetry()
          return
        }

        const profile = parseAdminUser(await response.json())
        if (cancelled) return
        setUser(profile)
        setStatus(profile ? 'authenticated' : 'unauthenticated')
      } catch {
        scheduleRetry()
      }
    }

    void verifySession()

    return () => {
      cancelled = true
      if (retryTimer) clearTimeout(retryTimer)
    }
  }, [])

  useEffect(() => {
    if (status !== 'authenticated') return

    return subscribeToSessionExpired(() => {
      setUser(null)
      setStatus('unauthenticated')
      setLoginError('Your admin session expired. Please sign in again.')
    })
  }, [status])

  const login = useCallback(async (email: string, password: string) => {
    setLoginError(null)
    setLoginPending(true)

    try {
      const response = await fetchApi('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!response.ok) {
        setLoginError('Sign-in failed')
        return
      }

      const profile = await fetchApi('/auth/me')
      if (!profile.ok) {
        setLoginError('Unable to verify the dashboard session')
        return
      }

      const rawProfile = (await profile.json()) as { roles?: string[] }
      const admin = parseAdminUser(rawProfile)
      if (!admin) {
        setUser(null)
        setLoginError('This account is not an administrator')
        return
      }

      setUser(admin)
      setStatus('authenticated')
    } catch {
      setLoginError('Unable to reach the Velora API. Please try again.')
    } finally {
      setLoginPending(false)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await fetchApi('/auth/logout', { method: 'POST' })
    } finally {
      setUser(null)
      setStatus('unauthenticated')
      setLoginError(null)
    }
  }, [])

  const value = useMemo(
    () => ({ status, user, loginError, loginPending, login, logout }),
    [status, user, loginError, loginPending, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
