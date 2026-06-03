import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { apiFetch, getToken, setToken, clearToken } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function hydrate() {
      if (!getToken()) {
        setLoading(false)
        return
      }
      try {
        const data = await apiFetch('/me')
        if (!cancelled) setUser(data?.data ?? data)
      } catch {
        clearToken()
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    hydrate()
    return () => { cancelled = true }
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await apiFetch('/login', {
      method: 'POST',
      auth: false,
      body: { email, password },
    })
    setToken(res.token)
    setUser(res.user?.data ?? res.user)
    return res.user?.data ?? res.user
  }, [])

  const logout = useCallback(async () => {
    try { await apiFetch('/logout', { method: 'POST' }) } catch { /* ignore */ }
    clearToken()
    setUser(null)
  }, [])

  const changePassword = useCallback(async (current, next) => {
    const res = await apiFetch('/change-password', {
      method: 'POST',
      body: {
        current_password: current,
        password: next,
        password_confirmation: next,
      },
    })
    setUser(res.user?.data ?? res.user)
    return res.user?.data ?? res.user
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, changePassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
