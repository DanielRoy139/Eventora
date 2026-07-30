import { Link, NavLink } from 'react-router-dom'
import { Menu, X, User, Building2, LogOut, Heart, Bell } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'
import WishlistDropdown from './WishlistDropdown'

const navLinks = [
  { to: '/venues', label: 'Venues' },
  { to: '/catering', label: 'Catering' },
  { to: '/decoration', label: 'Decoration' },
  { to: '/budget-planner', label: 'Budget' },
  { to: '/package-builder', label: 'Packages' },
  { to: '/compare', label: 'Compare' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()

  const dashboardPath =
    user?.role === 'business' ? '/business' : user?.role === 'admin' ? '/admin' : '/dashboard'

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <header className="sticky top-0 z-50 border-b border-velvet-gold/20 bg-velvet-cream/95 backdrop-blur-md">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center px-4 lg:px-6">
        <Link to="/" className="group relative z-10 flex shrink-0 items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-velvet-burgundy shadow-velvet">
            <span className="font-display text-base font-bold text-velvet-gold">E</span>
          </div>
          <span className="font-display text-xl font-semibold text-velvet-burgundy max-[370px]:hidden">
            Eventora
          </span>
        </Link>

        <nav className="pointer-events-none absolute inset-0 hidden items-center justify-center lg:flex">
          <div className="pointer-events-auto flex items-center gap-5">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                title={link.to === '/budget-planner' ? 'Budget Planner' : link.to === '/package-builder' ? 'Package Builder' : link.label}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-velvet-burgundy/10 text-velvet-burgundy'
                      : 'text-velvet-charcoal hover:bg-velvet-burgundy/5'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="relative z-10 ml-auto hidden items-center gap-0.5 lg:flex">
          {user ? (
            <>
              <WishlistDropdown />
              <NotificationBell />
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
                title="Dashboard"
              >
                <User className="h-4 w-4 shrink-0" />
                <span className="max-w-[5.5rem] truncate">{user.name?.split(' ')[0] || 'Account'}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-velvet-charcoal hover:bg-velvet-burgundy/5"
              >
                Login
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2 text-sm">
                Get Started
              </Link>
            </>
          )}
        </div>

        <div className="ml-auto flex items-center lg:hidden">
          {user?.role === 'customer' && (
            <Link
              to="/wishlist"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <Heart className="h-5 w-5" />
            </Link>
          )}
          {user && (
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
            </Link>
          )}
          {user && (
            <Link
              to={dashboardPath}
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
              aria-label="Dashboard"
              title="Dashboard"
            >
              <User className="h-5 w-5" />
            </Link>
          )}
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-velvet-burgundy/5"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            <span className="relative block h-6 w-6">
              <Menu
                className={`absolute inset-0 h-6 w-6 transition-all duration-300 ${
                  open ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'
                }`}
              />
              <X
                className={`absolute inset-0 h-6 w-6 transition-all duration-300 ${
                  open ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      <div
        className={`overflow-hidden bg-white shadow-xl transition-all duration-500 ease-out lg:hidden ${
          open
            ? 'max-h-[calc(100dvh-4rem)] translate-y-0 border-t border-velvet-gold/20 opacity-100'
            : 'pointer-events-none max-h-0 -translate-y-2 border-t border-transparent opacity-0'
        }`}
      >
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 py-4">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-3 font-medium hover:bg-velvet-burgundy/5"
              >
                {link.to === '/budget-planner' ? 'Budget Planner' : link.to === '/package-builder' ? 'Package Builder' : link.label}
              </NavLink>
            ))}
            <hr className="my-2 border-velvet-gold/20" />
            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout()
                  setOpen(false)
                }}
                className="flex min-h-11 items-center gap-2 rounded-lg px-4 py-3 text-left text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="rounded-lg px-4 py-3">
                  Login
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="btn-primary mt-2">
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-velvet-gold/20 bg-velvet-charcoal text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-velvet-burgundy">
                <span className="font-display text-lg font-bold text-velvet-gold">E</span>
              </div>
              <span className="font-display text-2xl font-semibold">Eventora</span>
            </div>
            <p className="mt-4 max-w-md text-sm text-gray-400">
              Smart Event Venue Booking & Management System. Plan your perfect wedding, corporate event, or celebration — all in one place.
            </p>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-velvet-gold">Explore</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/venues" className="hover:text-white">Venues</Link></li>
              <li><Link to="/catering" className="hover:text-white">Catering</Link></li>
              <li><Link to="/decoration" className="hover:text-white">Decoration</Link></li>
              <li><Link to="/budget-planner" className="hover:text-white">Budget Planner</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-velvet-gold">For Business</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/register" className="hover:text-white">List Your Venue</Link></li>
              <li><Link to="/business" className="hover:text-white">Business Dashboard</Link></li>
              <li>
                <Link to="/register" className="flex items-center gap-1 hover:text-white">
                  <Building2 className="h-3 w-3" /> Partner With Us
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-white/10 pt-6 text-center text-sm text-gray-500">
          © 2026 Eventora FYP — Federal Urdu University of Arts, Science & Technology
        </div>
      </div>
    </footer>
  )
}
