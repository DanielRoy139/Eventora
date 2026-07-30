import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useCallback, useState } from 'react'
import {
  LayoutDashboard, Heart, Calendar, Bell, User, Building2,
  BarChart3, Settings, Shield, Users, FileCheck, LogOut, Clock,
  ChevronDown, MessageCircle, Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import NotificationBell from '../components/NotificationBell'
import UnreadMessagesTracker from '../components/UnreadMessagesTracker'

const menus = {
  customer: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/bookings', label: 'My Bookings', icon: Calendar },
    { to: '/dashboard/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
    { to: '/dashboard/messages', label: 'Messages', icon: MessageCircle, badgeKey: 'messages' },
    { to: '/dashboard/profile', label: 'Profile', icon: User },
    { to: '/dashboard/settings', label: 'Settings', icon: Settings },
  ],
  business: [
    { to: '/business', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/business/listings', label: 'My Listings', icon: Building2 },
    { to: '/business/add-ons', label: 'Add-on Services', icon: Sparkles },
    { to: '/business/availability', label: 'Availability', icon: Clock },
    { to: '/business/bookings', label: 'Booking Requests', icon: Calendar },
    { to: '/business/notifications', label: 'Notifications', icon: Bell },
    { to: '/business/messages', label: 'Messages', icon: MessageCircle, badgeKey: 'messages' },
    { to: '/business/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/business/settings', label: 'Settings', icon: Settings },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    {
      label: 'Users',
      icon: Users,
      children: [
        { to: '/admin/users/customers', label: 'Customers' },
        { to: '/admin/users/business', label: 'Business' },
        { to: '/admin/users/admins', label: 'Admins' },
      ],
    },
    {
      label: 'Verification',
      icon: FileCheck,
      children: [
        { to: '/admin/verification', label: 'Pending' },
        { to: '/admin/verified-businesses', label: 'Verified Businesses' },
      ],
    },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell },
    { to: '/admin/messages', label: 'Messages', icon: MessageCircle, badgeKey: 'messages' },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: Shield },
  ],
}

const titles = {
  customer: 'Customer Dashboard',
  business: 'Business Dashboard',
  admin: 'Admin Panel',
}

function NavItem({ item, badgeCount = 0 }) {
  const location = useLocation()
  const hasChildren = Array.isArray(item.children) && item.children.length > 0
  const childActive = hasChildren && item.children.some((c) => location.pathname.startsWith(c.to))
  const [open, setOpen] = useState(childActive)

  if (!hasChildren) {
    return (
      <NavLink
        to={item.to}
        end={item.end}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
            isActive
              ? 'bg-velvet-burgundy text-white'
              : 'text-gray-400 hover:bg-white/5 hover:text-white'
          }`
        }
      >
        <item.icon className="h-5 w-5" />
        <span className="flex-1">{item.label}</span>
        {badgeCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-velvet-gold px-1.5 text-[10px] font-bold text-velvet-charcoal">
            {badgeCount > 9 ? '9+' : badgeCount}
          </span>
        )}
      </NavLink>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
          childActive
            ? 'bg-white/10 text-white'
            : 'text-gray-400 hover:bg-white/5 hover:text-white'
        }`}
      >
        <item.icon className="h-5 w-5" />
        <span className="flex-1 text-left">{item.label}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="ml-4 mt-1 space-y-1 border-l border-white/10 pl-3">
          {item.children.map((child) => (
            <NavLink
              key={child.to}
              to={child.to}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-velvet-burgundy text-white'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {child.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}

export default function DashboardLayout({ role }) {
  const { user, logout } = useAuth()
  const items = menus[role] || menus.customer
  const [unreadMessages, setUnreadMessages] = useState(0)
  const onCountChange = useCallback((n) => setUnreadMessages(n), [])

  const messagesHref =
    role === 'business' ? '/business/messages' : role === 'admin' ? '/admin/messages' : '/dashboard/messages'

  return (
    <div className="flex min-h-screen bg-velvet-cream">
      <UnreadMessagesTracker onCountChange={onCountChange} />
      <aside className="hidden w-64 flex-shrink-0 flex-col bg-velvet-charcoal text-white lg:flex">
        <div className="border-b border-white/10 p-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-velvet-burgundy">
              <span className="font-display font-bold text-velvet-gold">E</span>
            </div>
            <span className="font-display text-xl font-semibold">Eventora</span>
          </Link>
          <p className="mt-2 text-xs text-gray-400">{titles[role]}</p>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {items.map((item) => (
            <NavItem
              key={item.label + (item.to || '')}
              item={item}
              badgeCount={item.badgeKey === 'messages' ? unreadMessages : 0}
            />
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-velvet-burgundy text-sm font-semibold">
              {user?.name?.[0] || 'U'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user?.name || 'Guest User'}</p>
              <p className="truncate text-xs text-gray-400">{user?.email || 'demo@eventora.pk'}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="border-b border-velvet-gold/20 bg-white px-6 py-4 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-semibold text-velvet-charcoal">
              {titles[role]}
            </h1>
            <div className="flex items-center gap-1">
              <Link
                to={messagesHref}
                className="relative rounded-lg p-2 text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
                title="Messages"
                aria-label="Messages"
              >
                <MessageCircle className="h-[18px] w-[18px]" />
                {unreadMessages > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-velvet-burgundy px-1 text-[10px] font-semibold text-white">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </Link>
              <NotificationBell />
              <Link to="/" className="btn-ghost text-sm">
                ← Back to Site
              </Link>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
