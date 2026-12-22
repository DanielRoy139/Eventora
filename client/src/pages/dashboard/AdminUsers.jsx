import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom'
import { Users, MessageCircle } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const ROLE_META = {
  customers: { role: 'customer', title: 'Customers', hint: 'People who book halls on Eventora' },
  business: { role: 'business', title: 'Business Owners', hint: 'Hall owners and service partners' },
  admins: { role: 'admin', title: 'Admins', hint: 'Platform administrators' },
}

export default function AdminUsers() {
  const { roleKey } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { toastError, toastSuccess } = useToast()
  const meta = ROLE_META[roleKey] || { role: '', title: 'All Users', hint: 'Every account on Eventora' }
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [messagingId, setMessagingId] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError('')
    api.getAdminUsers(meta.role || undefined)
      .then((d) => setUsers(d.users || []))
      .catch((err) => {
        setUsers([])
        setError(err.message || 'Could not load users')
      })
      .finally(() => setLoading(false))
  }, [meta.role, roleKey])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) =>
      `${u.name} ${u.email} ${u.phone || ''}`.toLowerCase().includes(q)
    )
  }, [users, search])

  const messageUser = async (u) => {
    if (u.role === 'admin') return
    setMessagingId(u.id)
    try {
      const res = await api.startAdminChat(u.id, u.role, `Hello ${u.name}, this is Eventora admin.`)
      toastSuccess('Chat started', `Opened conversation with ${u.name}`)
      navigate(`/admin/messages?c=${res.conversation.id}`)
    } catch (err) {
      toastError('Could not start chat', err.message)
    } finally {
      setMessagingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">{meta.title}</h2>
          <p className="text-sm text-gray-500">{meta.hint} · {filtered.length} shown</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { to: '/admin/users', label: 'All' },
            { to: '/admin/users/customers', label: 'Customers' },
            { to: '/admin/users/business', label: 'Business' },
            { to: '/admin/users/admins', label: 'Admins' },
          ].map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              className={`inline-flex h-9 items-center justify-center rounded-full px-3.5 text-xs font-medium leading-none ${
                location.pathname === tab.to
                  ? 'bg-velvet-burgundy text-white'
                  : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="card-velvet p-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Users className="h-5 w-5 text-velvet-burgundy" />
          <input
            className="input-velvet max-w-sm"
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        {loading && <p className="text-gray-400">Loading users...</p>}

        {!loading && (
          <>
            <div className="space-y-3 md:hidden">
              {filtered.length === 0 && (
                <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">No users found.</p>
              )}
              {filtered.map((u) => (
                <div key={u.id} className="rounded-xl bg-velvet-cream p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{u.name}</p>
                      <p className="mt-1 break-all text-sm text-gray-500">{u.email}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {u.phone || 'No phone'} · Joined {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-velvet-burgundy/10 px-2 py-0.5 text-xs font-medium capitalize text-velvet-burgundy">
                      {u.role}
                    </span>
                  </div>
                  {u.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => messageUser(u)}
                      disabled={messagingId === u.id}
                      className="btn-secondary mt-3 w-full text-sm"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {messagingId === u.id ? 'Opening...' : 'Message'}
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-velvet-gold/20 text-left text-gray-500">
                    <th className="pb-2 pr-4">Name</th>
                    <th className="pb-2 pr-4">Email</th>
                    <th className="pb-2 pr-4">Role</th>
                    <th className="pb-2 pr-4">Phone</th>
                    <th className="pb-2 pr-4">Joined</th>
                    <th className="pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-500">No users found.</td>
                    </tr>
                  )}
                  {filtered.map((u) => (
                    <tr key={u.id} className="border-b border-velvet-gold/10">
                      <td className="py-2.5 pr-4 font-medium">{u.name}</td>
                      <td className="py-2.5 pr-4">{u.email}</td>
                      <td className="py-2.5 pr-4 capitalize">
                        <span className="rounded-full bg-velvet-burgundy/10 px-2 py-0.5 text-xs font-medium text-velvet-burgundy">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4">{u.phone || '—'}</td>
                      <td className="py-2.5 pr-4 text-gray-500">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-2.5">
                        {u.role !== 'admin' ? (
                          <button
                            type="button"
                            onClick={() => messageUser(u)}
                            disabled={messagingId === u.id}
                            className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-velvet-burgundy/10 px-3 py-2 text-xs font-medium text-velvet-burgundy hover:bg-velvet-burgundy/20 disabled:opacity-60"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            {messagingId === u.id ? 'Opening...' : 'Message'}
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
