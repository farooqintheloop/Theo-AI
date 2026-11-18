import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authApi, type AuthUserDto } from '@/services/auth'
import type { AuthUser } from '@/types/auth'

type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<string>
  setSessionUser: (dto: AuthUserDto) => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toAuthUser(dto: AuthUserDto): AuthUser {
  const businessId = dto.businessId ?? null
  return {
    id: dto.id,
    email: dto.email,
    businessId,
    onboardingComplete: Boolean(dto.onboardingComplete ?? businessId),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    authApi
      .me()
      .then((response) => {
        if (!cancelled) setUser(toAuthUser(response.data.user))
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const setSessionUser = useCallback((dto: AuthUserDto) => {
    setUser(toAuthUser(dto))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await authApi.login({ email, password })
    setUser(toAuthUser(response.data.user))
  }, [])

  const register = useCallback(async (email: string, password: string) => {
    const response = await authApi.register({ email, password })
    return response.data.message ?? 'Account created. You can log in now.'
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, setSessionUser, logout }),
    [user, loading, login, register, setSessionUser, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
