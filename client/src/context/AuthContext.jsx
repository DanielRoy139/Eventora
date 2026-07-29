import { createContext, useContext, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const stored = localStorage.getItem('eventora_user')
    const token = localStorage.getItem('eventora_token')
    if (stored && token) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem('eventora_user')
        localStorage.removeItem('eventora_token')
      }
    } else {
      localStorage.removeItem('eventora_user')
      localStorage.removeItem('eventora_token')
    }
    setLoading(false)
  }, [])

  const login = (userData, token) => {
    setUser(userData)
    localStorage.setItem('eventora_user', JSON.stringify(userData))
    localStorage.setItem('eventora_token', token)
    // Allow dashboard alerts to show again for this login session
    try {
      sessionStorage.removeItem(`eventora_alerted_${userData.id}`)
      sessionStorage.removeItem(`eventora_msg_toast_${userData.id}`)
    } catch {
      /* ignore */
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('eventora_user')
    localStorage.removeItem('eventora_token')
    navigate('/login', { replace: true })
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
