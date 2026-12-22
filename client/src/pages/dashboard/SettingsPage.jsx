import { useEffect, useState } from 'react'
import {
  User, Lock, Bell, Shield, Save, Building2,
  Eye, Globe, CheckCircle2,
} from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

function prefsKey(userId, role) {
  return `eventora_settings_${role}_${userId}`
}

function loadPrefs(userId, role, defaults) {
  try {
    const raw = localStorage.getItem(prefsKey(userId, role))
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults
  } catch {
    return defaults
  }
}

function savePrefs(userId, role, prefs) {
  localStorage.setItem(prefsKey(userId, role), JSON.stringify(prefs))
}

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="card-velvet p-6">
      <div className="mb-5 flex items-start gap-3 border-b border-velvet-gold/15 pb-4">
        <div className="rounded-xl bg-velvet-burgundy/10 p-2.5 text-velvet-burgundy">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-velvet-charcoal">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl bg-velvet-cream/80 px-4 py-3">
      <div>
        <p className="text-sm font-medium text-velvet-charcoal">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-velvet-burgundy' : 'bg-gray-300'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  )
}

function AccountForm({ user, login }) {
  const { toastSuccess, toastError } = useToast()
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({ name: user?.name || '', phone: user?.phone || '' })
  }, [user])

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await api.updateProfile(form)
      login(updated, localStorage.getItem('eventora_token'))
      toastSuccess('Profile saved', 'Your account details were updated.')
    } catch (err) {
      toastError('Save failed', err.message || 'Could not update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Full Name</label>
        <input className="input-velvet" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
        <input className="input-velvet bg-gray-50" value={user?.email || ''} disabled />
        <p className="mt-1 text-xs text-gray-400">Email cannot be changed</p>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Phone</label>
        <input className="input-velvet" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+92 300 0000000" />
      </div>
      <button type="submit" disabled={saving} className="btn-primary text-sm">
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Account'}
      </button>
    </form>
  )
}

function PasswordForm() {
  const { toastSuccess, toastError } = useToast()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (form.newPassword !== form.confirm) {
      toastError('Passwords do not match', 'Confirm password must match the new password.')
      return
    }
    setSaving(true)
    try {
      await api.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      setForm({ currentPassword: '', newPassword: '', confirm: '' })
      toastSuccess('Password updated', 'Use your new password next time you login.')
    } catch (err) {
      toastError('Password change failed', err.message || 'Could not update password')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Current Password</label>
        <input
          type="password"
          className="input-velvet"
          value={form.currentPassword}
          onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          required
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">New Password</label>
        <input
          type="password"
          className="input-velvet"
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          required
          minLength={6}
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Confirm New Password</label>
        <input
          type="password"
          className="input-velvet"
          value={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          required
          minLength={6}
        />
      </div>
      <button type="submit" disabled={saving} className="btn-primary text-sm">
        <Lock className="h-4 w-4" />
        {saving ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  )
}

const CUSTOMER_DEFAULTS = {
  emailBookingUpdates: true,
  emailPromotions: false,
  pushBookingStatus: true,
  pushWishlistAlerts: true,
  showProfilePublic: false,
}

export function CustomerSettings() {
  const { user, login } = useAuth()
  const { toastSuccess } = useToast()
  const [prefs, setPrefs] = useState(CUSTOMER_DEFAULTS)

  useEffect(() => {
    if (user?.id) setPrefs(loadPrefs(user.id, 'customer', CUSTOMER_DEFAULTS))
  }, [user?.id])

  const setPref = (key, value) => {
    const next = { ...prefs, [key]: value }
    setPrefs(next)
    if (user?.id) {
      savePrefs(user.id, 'customer', next)
      toastSuccess('Preference saved', 'Your customer settings were updated.')
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-velvet-charcoal">Customer Settings</h2>
        <p className="mt-1 text-sm text-gray-500">Manage your account, password, and booking preferences</p>
      </div>

      <Section icon={User} title="Account" subtitle="Personal details used for bookings">
        <AccountForm user={user} login={login} />
      </Section>

      <Section icon={Lock} title="Security" subtitle="Change your login password">
        <PasswordForm />
      </Section>

      <Section icon={Bell} title="Notifications" subtitle="Choose what alerts you receive">
        <div className="space-y-3">
          <Toggle
            checked={prefs.emailBookingUpdates}
            onChange={(v) => setPref('emailBookingUpdates', v)}
            label="Booking status emails"
            hint="Accepted, rejected, and visit updates"
          />
          <Toggle
            checked={prefs.pushBookingStatus}
            onChange={(v) => setPref('pushBookingStatus', v)}
            label="In-app booking alerts"
            hint="Show updates in the notification bell"
          />
          <Toggle
            checked={prefs.pushWishlistAlerts}
            onChange={(v) => setPref('pushWishlistAlerts', v)}
            label="Wishlist reminders"
            hint="Reminders about halls you saved"
          />
          <Toggle
            checked={prefs.emailPromotions}
            onChange={(v) => setPref('emailPromotions', v)}
            label="Offers & promotions"
            hint="Occasional deals from Eventora"
          />
        </div>
      </Section>

      <Section icon={Eye} title="Privacy" subtitle="Control how your profile appears">
        <Toggle
          checked={prefs.showProfilePublic}
          onChange={(v) => setPref('showProfilePublic', v)}
          label="Show name on public reviews"
          hint="When off, reviews may show as Anonymous"
        />
      </Section>
    </div>
  )
}

const BUSINESS_DEFAULTS = {
  notifyNewBookings: true,
  notifyCancellations: true,
  autoMarkContacted: false,
  showPhoneOnListings: true,
  acceptOnlineRequests: true,
}

export function BusinessSettings() {
  const { user, login } = useAuth()
  const { toastSuccess, toastError } = useToast()
  const [prefs, setPrefs] = useState(BUSINESS_DEFAULTS)
  const [biz, setBiz] = useState({
    business_name: '',
    business_type: 'venue',
    description: '',
    phone: '',
    email: '',
    address: '',
    city: 'Karachi',
    area: '',
  })
  const [verified, setVerified] = useState(false)
  const [savingBiz, setSavingBiz] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.id) setPrefs(loadPrefs(user.id, 'business', BUSINESS_DEFAULTS))
  }, [user?.id])

  useEffect(() => {
    api.getBusinessDashboard()
      .then((d) => {
        const b = d.business || {}
        setBiz({
          business_name: b.business_name || '',
          business_type: b.business_type || 'venue',
          description: b.description || '',
          phone: b.phone || user?.phone || '',
          email: b.email || user?.email || '',
          address: b.address || '',
          city: b.city || 'Karachi',
          area: b.area || '',
        })
        setVerified(!!b.verified)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [user])

  const setPref = (key, value) => {
    const next = { ...prefs, [key]: value }
    setPrefs(next)
    if (user?.id) {
      savePrefs(user.id, 'business', next)
      toastSuccess('Preference saved', 'Business settings updated.')
    }
  }

  const saveBusiness = async (e) => {
    e.preventDefault()
    setSavingBiz(true)
    try {
      const res = await api.updateBusinessProfile(biz)
      setBiz((prev) => ({ ...prev, ...res.business }))
      setVerified(!!res.business?.verified)
      toastSuccess('Business profile saved', 'Your public business details were updated.')
    } catch (err) {
      toastError('Save failed', err.message || 'Could not update business profile')
    } finally {
      setSavingBiz(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-velvet-charcoal">Business Settings</h2>
        <p className="mt-1 text-sm text-gray-500">Manage your hall business profile and booking preferences</p>
      </div>

      <Section icon={Building2} title="Business Profile" subtitle="Shown to customers on your listings">
        {loading ? (
          <p className="text-sm text-gray-400">Loading business profile...</p>
        ) : (
          <form onSubmit={saveBusiness} className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl bg-velvet-cream px-3 py-2 text-sm">
              {verified ? (
                <span className="inline-flex items-center gap-1 font-medium text-velvet-sage">
                  <CheckCircle2 className="h-4 w-4" /> Verified business
                </span>
              ) : (
                <span className="text-amber-700">Pending admin verification</span>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Business Name</label>
                <input
                  className="input-velvet"
                  value={biz.business_name}
                  onChange={(e) => setBiz({ ...biz, business_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Business Type</label>
                <select
                  className="input-velvet"
                  value={biz.business_type}
                  onChange={(e) => setBiz({ ...biz, business_type: e.target.value })}
                >
                  <option disabled>Business Type</option>
                  <option value="venue">Venue / Hall</option>
                  <option value="caterer">Caterer</option>
                  <option value="decorator">Decorator</option>
                  <option value="photographer">Photographer</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">Choose Caterer to add packages on My Catering after admin approval.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">City</label>
                <input className="input-velvet" value={biz.city} onChange={(e) => setBiz({ ...biz, city: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Area</label>
                <input className="input-velvet" value={biz.area} onChange={(e) => setBiz({ ...biz, area: e.target.value })} placeholder="e.g. Gulshan-e-Iqbal" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Business Phone</label>
                <input className="input-velvet" value={biz.phone} onChange={(e) => setBiz({ ...biz, phone: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Business Email</label>
                <input type="email" className="input-velvet" value={biz.email} onChange={(e) => setBiz({ ...biz, email: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Address</label>
                <input className="input-velvet" value={biz.address} onChange={(e) => setBiz({ ...biz, address: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">About Business</label>
                <textarea
                  className="input-velvet"
                  rows={3}
                  value={biz.description}
                  onChange={(e) => setBiz({ ...biz, description: e.target.value })}
                  placeholder="Tell customers about your halls and services..."
                />
              </div>
            </div>
            <button type="submit" disabled={savingBiz} className="btn-primary text-sm">
              <Save className="h-4 w-4" />
              {savingBiz ? 'Saving...' : 'Save Business Profile'}
            </button>
          </form>
        )}
      </Section>

      <Section icon={User} title="Owner Account" subtitle="Your personal login details">
        <AccountForm user={user} login={login} />
      </Section>

      <Section icon={Lock} title="Security" subtitle="Change your login password">
        <PasswordForm />
      </Section>

      <Section icon={Bell} title="Booking Alerts" subtitle="How you get notified about requests">
        <div className="space-y-3">
          <Toggle
            checked={prefs.notifyNewBookings}
            onChange={(v) => setPref('notifyNewBookings', v)}
            label="New booking requests"
            hint="Alert when a customer sends a hall request"
          />
          <Toggle
            checked={prefs.notifyCancellations}
            onChange={(v) => setPref('notifyCancellations', v)}
            label="Cancellations & changes"
            hint="When a customer cancels or updates a request"
          />
          <Toggle
            checked={prefs.acceptOnlineRequests}
            onChange={(v) => setPref('acceptOnlineRequests', v)}
            label="Accept online booking requests"
            hint="Turn off to pause new requests temporarily"
          />
          <Toggle
            checked={prefs.showPhoneOnListings}
            onChange={(v) => setPref('showPhoneOnListings', v)}
            label="Show business phone on listings"
            hint="Customers can see your contact number"
          />
        </div>
      </Section>
    </div>
  )
}

const ADMIN_DEFAULTS = {
  notifyNewBusinesses: true,
  notifyReports: true,
  requireVerification: true,
  maintenanceMode: false,
  allowNewRegistrations: true,
}

export function AdminSettings() {
  const { user, login } = useAuth()
  const { toastSuccess, toastInfo } = useToast()
  const [prefs, setPrefs] = useState(ADMIN_DEFAULTS)

  useEffect(() => {
    if (user?.id) setPrefs(loadPrefs(user.id, 'admin', ADMIN_DEFAULTS))
  }, [user?.id])

  const setPref = (key, value) => {
    const next = { ...prefs, [key]: value }
    setPrefs(next)
    if (user?.id) {
      savePrefs(user.id, 'admin', next)
      toastSuccess('Admin setting saved', 'Platform preference updated.')
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-velvet-charcoal">Admin Settings</h2>
        <p className="mt-1 text-sm text-gray-500">Platform controls and your admin account</p>
      </div>

      <Section icon={Globe} title="Platform Controls" subtitle="System-wide Eventora preferences">
        <div className="space-y-3">
          <Toggle
            checked={prefs.requireVerification}
            onChange={(v) => setPref('requireVerification', v)}
            label="Require business verification"
            hint="New businesses need approval before Verified badge"
          />
          <Toggle
            checked={prefs.allowNewRegistrations}
            onChange={(v) => setPref('allowNewRegistrations', v)}
            label="Allow new user registrations"
            hint="Turn off to pause customer/business signups"
          />
          <Toggle
            checked={prefs.maintenanceMode}
            onChange={(v) => {
              setPref('maintenanceMode', v)
              if (v) toastInfo('Maintenance mode', 'Remember to turn this off when the site is ready.')
            }}
            label="Maintenance mode"
            hint="Show a maintenance notice to public visitors (demo flag)"
          />
        </div>
      </Section>

      <Section icon={Bell} title="Admin Alerts" subtitle="What you get notified about">
        <div className="space-y-3">
          <Toggle
            checked={prefs.notifyNewBusinesses}
            onChange={(v) => setPref('notifyNewBusinesses', v)}
            label="New business registrations"
            hint="When a hall owner signs up for verification"
          />
          <Toggle
            checked={prefs.notifyReports}
            onChange={(v) => setPref('notifyReports', v)}
            label="Report & abuse alerts"
            hint="Flagged listings or user reports"
          />
        </div>
      </Section>

      <Section icon={Shield} title="Admin Account" subtitle="Your personal admin login">
        <AccountForm user={user} login={login} />
      </Section>

      <Section icon={Lock} title="Security" subtitle="Change your admin password">
        <PasswordForm />
      </Section>
    </div>
  )
}

export default function SettingsPage({ role = 'customer' }) {
  if (role === 'business') return <BusinessSettings />
  if (role === 'admin') return <AdminSettings />
  return <CustomerSettings />
}
