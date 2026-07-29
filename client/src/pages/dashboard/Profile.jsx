import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'

export default function Profile() {
  const { user, login } = useAuth()
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' })
  const [msg, setMsg] = useState('')

  const save = async (e) => {
    e.preventDefault()
    try {
      const updated = await api.updateProfile(form)
      login(updated, localStorage.getItem('eventora_token'))
      setMsg('Profile updated!')
    } catch {
      setMsg('Failed to update profile')
    }
  }

  return (
    <div className="card-velvet max-w-lg p-6">
      <h2 className="font-display text-lg font-semibold">My Profile</h2>
      <form onSubmit={save} className="mt-4 space-y-4">
        <div>
          <label className="text-sm font-medium">Full Name</label>
          <input className="input-velvet mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-medium">Email</label>
          <input className="input-velvet mt-1 bg-gray-50" value={user?.email || ''} disabled />
        </div>
        <div>
          <label className="text-sm font-medium">Phone</label>
          <input className="input-velvet mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary">Save Changes</button>
        {msg && <p className="text-sm text-velvet-sage">{msg}</p>}
      </form>
    </div>
  )
}
