import { Outlet } from 'react-router-dom'
import Navbar, { Footer } from '../components/Navbar'
import ChatWidget from '../components/ChatWidget'

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Navbar />
      <main className="min-w-0 flex-1 pb-20 sm:pb-0">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  )
}
