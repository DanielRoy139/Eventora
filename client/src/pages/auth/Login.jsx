import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'

function isPublicSitePath(path) {
  if (!path || typeof path !== 'string' || !path.startsWith('/')) return false
  return !path.startsWith('/dashboard')
    && !path.startsWith('/business')
    && !path.startsWith('/admin')
    && !path.startsWith('/login')
    && !path.startsWith('/register')
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = await api.login(email, password)
      login(data.user, data.token)
      if (data.user.role === 'admin') {
        navigate('/admin', { replace: true })
        return
      }
      const from = location.state?.from
      navigate(isPublicSitePath(from) ? from : '/', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-velvet-charcoal">Welcome Back</h1>
          <p className="mt-2 text-gray-500">Sign in to your Eventora account</p>
        </div>

        <form onSubmit={handleSubmit} className="card-velvet mt-8 p-8">
          {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Email</label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input type="email" className="input-velvet pl-11" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Password</label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input type={showPassword ? 'text' : 'password'} className="input-velvet pl-11 pr-11" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <p className="mt-6 text-center text-sm text-gray-500">
            Don't have an account? <Link to="/register" className="font-medium text-velvet-burgundy hover:underline">Register</Link>
          </p>

          <div className="mt-4 rounded-lg bg-velvet-cream p-3 text-xs text-gray-500">
            <p className="font-medium">Demo accounts (password: password123):</p>
            <p>customer@eventora.pk · business@eventora.pk · admin@eventora.pk</p>
          </div>
        </form>
      </div>
    </div>
  )
}
