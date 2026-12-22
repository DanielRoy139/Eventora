import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, Building2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import PasswordInput from '../../components/PasswordInput'

export default function Register() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'customer', businessName: '', businessType: 'venue',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const data = await api.register(form)
      login(data.user, data.token)
    } catch {
      setError('Registration failed')
      setLoading(false)
      return
    }

    navigate('/', { replace: true })
    setLoading(false)
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold">Create Account</h1>
          <p className="mt-2 text-gray-500">Join Eventora to plan or list your events</p>
          {form.role === 'business' && (
            <p className="mt-2 text-sm text-amber-700">
              Business accounts need admin approval before venues or catering can be listed.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="card-velvet mt-8 p-8">
          {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
          <div className="mb-6 flex rounded-xl bg-velvet-cream p-1">
            {[
              { value: 'customer', label: 'Customer', icon: User },
              { value: 'business', label: 'Business', icon: Building2 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, role: opt.value })}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-all ${
                  form.role === opt.value
                    ? 'bg-velvet-burgundy text-white shadow-velvet'
                    : 'text-gray-500 hover:text-velvet-charcoal'
                }`}
              >
                <opt.icon className="h-4 w-4" />
                {opt.label}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Full Name</label>
              <input
                type="text"
                className="input-velvet mt-1"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            {form.role === 'business' && (
              <div>
                <label className="text-sm font-medium text-gray-600">Business Name</label>
                <input
                  type="text"
                  className="input-velvet mt-1"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  required
                />
              </div>
            )}

            {form.role === 'business' && (
              <div>
                <label className="text-sm font-medium text-gray-600">Business Type</label>
                <select
                  className="input-velvet mt-1"
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                >
                  <option value="venue">Venue / Hall</option>
                  <option value="caterer">Caterer</option>
                  <option value="decorator">Decorator</option>
                  <option value="photographer">Photographer</option>
                </select>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-gray-600">Email</label>
              <input
                type="email"
                className="input-velvet mt-1"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600">Password</label>
              <PasswordInput
                className="mt-1"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                minLength={6}
                required
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full">
            {loading ? 'Creating...' : 'Create Account'}
          </button>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-velvet-burgundy hover:underline">
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
