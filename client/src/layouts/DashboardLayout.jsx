import { NavLink, Outlet, Link, useLocation, Navigate } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import {
  LayoutDashboard, Heart, Calendar, Bell, User, Building2,
  BarChart3, Settings, Shield, Users, FileCheck, LogOut, Clock,
  ChevronDown, MessageCircle, Sparkles, Menu, X, Palette, ChefHat,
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
    { to: '/business/catering', label: 'My Catering', icon: ChefHat },
    { to: '/business/availability', label: 'Availability', icon: Clock },
    { to: '/business/bookings', label: 'Booking Requests', icon: Calendar },
    { to: '/business/notifications', label: 'Notifications', icon: Bell },
    { to: '/business/messages', label: 'Messages', icon: MessageCircle, badgeKey: 'messages' },
    { to: '/business/settings', label: 'Settings', icon: Settings },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/venues', label: 'Venues', icon: Building2 },
    { to: '/admin/decoration', label: 'Decoration', icon: Palette },
    {
      label: 'Users',
      icon: Users,
      children: [
        { to: '/admin/users/customers', label: 'Customers' },
        { to: '/admin/users/business', label: 'Business' },
        { to: '/admin/users/admins', label: 'Admins' },
      ],
    },
    { to: '/admin/pending-verifications', label: 'Pending Verifications', icon: FileCheck },
    { to: '/admin/verified-businesses', label: 'Verified Businesses', icon: FileCheck },
    { to: '/admin/bookings', label: 'Bookings', icon: Calendar },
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

function NavItem({ item, badgeCount = 0, collapsed = false, onExpand, onNavigate }) {
  const location = useLocation()
  const hasChildren = Array.isArray(item.children) && item.children.length > 0
  const childActive = hasChildren && item.children.some((c) => location.pathname.startsWith(c.to))
  const [open, setOpen] = useState(childActive)

  if (!hasChildren) {
    return (
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          `group relative flex items-center rounded-xl py-3 text-sm font-medium transition-all duration-300 ${
            collapsed ? 'lg:justify-center lg:px-2' : 'gap-3 px-4'
          } ${
            isActive
              ? 'bg-velvet-burgundy text-white shadow-lg shadow-velvet-burgundy/20'
              : 'text-gray-400 hover:bg-white/5 hover:text-white'
          }`
        }
      >
        <item.icon className="h-5 w-5 shrink-0" />
        <span className={`flex-1 whitespace-nowrap transition-opacity duration-200 ${collapsed ? 'lg:hidden' : ''}`}>
          {item.label}
        </span>
        {badgeCount > 0 && (
          <span className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-velvet-gold px-1.5 text-[10px] font-bold text-velvet-charcoal ${collapsed ? 'lg:absolute lg:right-1 lg:top-1 lg:h-2.5 lg:min-w-2.5 lg:p-0 lg:text-[0px]' : ''}`}>
            {badgeCount > 9 ? '9+' : badgeCount}
          </span>
        )}
        {collapsed && (
          <span className="pointer-events-none absolute left-full z-[70] ml-3 hidden whitespace-nowrap rounded-lg bg-velvet-charcoal px-3 py-2 text-xs font-medium text-white opacity-0 shadow-xl ring-1 ring-white/10 transition group-hover:opacity-100 lg:group-hover:block">
            {item.label}
            <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-velvet-charcoal" />
          </span>
        )}
      </NavLink>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (collapsed) onExpand?.()
          setOpen((v) => !v)
        }}
        title={collapsed ? item.label : undefined}
        className={`group relative flex w-full items-center rounded-xl py-3 text-sm font-medium transition-all duration-300 ${
          collapsed ? 'lg:justify-center lg:px-2' : 'gap-3 px-4'
        } ${
          childActive
            ? 'bg-white/10 text-white'
            : 'text-gray-400 hover:bg-white/5 hover:text-white'
        }`}
      >
        <item.icon className="h-5 w-5 shrink-0" />
        <span className={`flex-1 whitespace-nowrap text-left ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''} ${collapsed ? 'lg:hidden' : ''}`} />
        {collapsed && (
          <span className="pointer-events-none absolute left-full z-[70] ml-3 hidden whitespace-nowrap rounded-lg bg-velvet-charcoal px-3 py-2 text-xs font-medium text-white opacity-0 shadow-xl ring-1 ring-white/10 transition group-hover:opacity-100 lg:group-hover:block">
            {item.label}
            <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-velvet-charcoal" />
          </span>
        )}
      </button>
      {open && (
        <div className={`ml-4 mt-1 space-y-1 border-l border-white/10 pl-3 ${collapsed ? 'lg:hidden' : ''}`}>
          {item.children.map((child) => (
            <NavLink
              key={child.to}
              to={child.to}
              onClick={onNavigate}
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
  const { user, loading, logout } = useAuth()
  const items = menus[role] || menus.customer

  if (!loading && role === 'admin' && user?.role !== 'admin') {
    return <Navigate to="/login" replace />
  }
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [collapsed, setCollapsed] = useState(false) 
  const [mobileOpen, setMobileOpen] = useState(false)
  const onCountChange = useCallback((n) => setUnreadMessages(n), [])

  const messagesHref =
    role === 'business' ? '/business/messages' : role === 'admin' ? '/admin/messages' : '/dashboard/messages'

  useEffect(() => {
    if (!mobileOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [mobileOpen])

  return (
    <div className="flex min-h-screen bg-velvet-cream">
      <UnreadMessagesTracker onCountChange={onCountChange} />
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-velvet-charcoal/60 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-shrink-0 flex-col bg-velvet-charcoal text-white shadow-2xl transition-all duration-300 ease-out lg:shadow-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'}`}
      >
        <div className={`flex h-[73px] shrink-0 items-center border-b border-white/10 transition-all duration-300 ${collapsed ? 'px-4 lg:justify-center' : 'px-6'}`}>
          <Link to={role === 'admin' ? '/admin' : '/'} onClick={() => setMobileOpen(false)} className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-velvet-burgundy">
              <span className="font-display font-bold text-velvet-gold">E</span>
            </div>
            <div className={`min-w-0 whitespace-nowrap transition-all duration-200 ${collapsed ? 'lg:hidden' : ''}`}>
              <span className="block font-display text-xl font-semibold">Eventora</span>
              <span className="block text-[10px] text-gray-500">{titles[role]}</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="ml-auto rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className={`min-h-0 flex-1 space-y-1 overflow-x-hidden overflow-y-auto py-4 transition-all duration-300 [scrollbar-color:rgba(255,255,255,0.18)_transparent] [scrollbar-width:thin] ${
          collapsed ? 'lg:overflow-visible lg:px-3' : 'px-4'
        }`}>
          {items.map((item) => (
            <NavItem
              key={item.label + (item.to || '')}
              item={item}
              badgeCount={item.badgeKey === 'messages' ? unreadMessages : 0}
              collapsed={collapsed}
              onExpand={() => setCollapsed(false)}
              onNavigate={() => setMobileOpen(false)}
            />
          ))}
        </nav>

        <div className={`shrink-0 border-t border-white/10 bg-velvet-charcoal p-4 shadow-[0_-12px_30px_rgba(0,0,0,0.12)] ${collapsed ? 'lg:px-3' : ''}`}>
          <div className={`mb-3 flex items-center gap-3 px-2 ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-velvet-burgundy text-sm font-semibold">
              {user?.name?.[0] || 'U'}
            </div>
            <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="truncate text-sm font-medium">{user?.name || 'Guest User'}</p>
              <p className="truncate text-xs text-gray-400">{user?.email || 'demo@eventora.pk'}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title={collapsed ? 'Logout' : undefined}
            className={`group relative flex w-full items-center rounded-xl py-2.5 text-sm text-gray-400 transition-colors hover:bg-white/5 hover:text-white ${collapsed ? 'lg:justify-center lg:px-2' : 'gap-3 px-4'}`}
          >
            <LogOut className="h-4 w-4" />
            <span className={collapsed ? 'lg:hidden' : ''}>Logout</span>
            {collapsed && (
              <span className="pointer-events-none absolute left-full z-[70] ml-3 hidden whitespace-nowrap rounded-lg bg-velvet-charcoal px-3 py-2 text-xs font-medium text-white opacity-0 shadow-xl ring-1 ring-white/10 transition group-hover:opacity-100 lg:group-hover:block">
                Logout
                <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-velvet-charcoal" />
              </span>
            )}
          </button>
        </div>
      </aside>

      <div className={`flex min-w-0 flex-1 flex-col transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <header className="border-b border-velvet-gold/20 bg-white px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-velvet-gold/20 p-2.5 text-velvet-charcoal transition hover:bg-velvet-cream hover:text-velvet-burgundy lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((value) => !value)}
                className="hidden rounded-xl border border-velvet-gold/20 p-2.5 text-velvet-charcoal transition hover:bg-velvet-cream hover:text-velvet-burgundy lg:inline-flex"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="truncate font-display text-lg font-semibold text-velvet-charcoal sm:text-2xl">
                {titles[role]}
              </h1>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to={messagesHref}
                className="relative flex h-11 w-11 items-center justify-center rounded-xl text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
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
              {role !== 'admin' && (
                <Link to="/" className="btn-ghost min-h-11 px-3 text-sm" aria-label="Back to Site">
                  <span className="sm:hidden">←</span>
                  <span className="hidden sm:inline">← Back to Site</span>
                </Link>
              )}
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
