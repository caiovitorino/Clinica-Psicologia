import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { configureApiToken, setUnauthorizedHandler } from '../../../shared/api/client'
import { loginRequest, logoutRequest } from '../api/authApi'
import type { AuthResult, AuthSession, AuthUser, LoginCredentials } from '../types/auth'
import { clearSession, readSession, saveSession } from '../utils/session'

export interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  isLoggingOut: boolean
  login: (credentials: LoginCredentials) => Promise<AuthUser>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const currentPathRef = useRef(`${location.pathname}${location.search}`)

  useEffect(() => {
    currentPathRef.current = `${location.pathname}${location.search}`
  }, [location.pathname, location.search])

  const clearLocalSession = useCallback(() => {
    clearSession()
    configureApiToken(null)
    setSession(null)
  }, [])

  useEffect(() => {
    const restored = readSession()

    if (restored) {
      configureApiToken(restored.token)
      setSession(restored)
    } else {
      clearSession()
      configureApiToken(null)
    }

    setIsLoading(false)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearLocalSession()
      const current = currentPathRef.current
      if (!current.startsWith('/login')) {
        navigate('/login', { replace: true, state: { from: current } })
      }
    })

    return () => setUnauthorizedHandler(null)
  }, [clearLocalSession, navigate])

  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthUser> => {
    const result: AuthResult = await loginRequest(credentials)
    const nextSession: AuthSession = { token: result.token, usuario: result.usuario }

    saveSession(nextSession)
    configureApiToken(nextSession.token)
    setSession(nextSession)

    return result.usuario
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    setIsLoggingOut(true)

    try {
      if (session?.token) {
        try {
          await logoutRequest()
        } catch {
          // O logout é stateless: a sessão local é removida mesmo se a API falhar.
        }
      }

      clearLocalSession()
      if (!currentPathRef.current.startsWith('/login')) {
        navigate('/login', { replace: true })
      }
    } finally {
      setIsLoggingOut(false)
    }
  }, [session?.token, clearLocalSession, navigate])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.usuario ?? null,
      token: session?.token ?? null,
      isLoading,
      isAuthenticated: Boolean(session),
      isLoggingOut,
      login,
      logout,
    }),
    [session, isLoading, isLoggingOut, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
