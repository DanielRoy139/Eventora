import { Navigate, Outlet } from 'react-router-dom'
import Navbar, { Footer } from '../components/Navbar'
import ChatWidget from '../components/ChatWidget'
import { useAuth } from '../context/AuthContext'

export default function MainLayout() {
  const { user, loading } = useAuth()
  if (!loading && user?.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Navbar />
      <main className="min-w-0 flex-1 pb-20 sm:pb-0">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  )
}
