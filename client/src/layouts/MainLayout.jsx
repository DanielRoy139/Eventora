import { Outlet } from 'react-router-dom'
import Navbar, { Footer } from '../components/Navbar'
import ChatWidget from '../components/ChatWidget'

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  )
}
