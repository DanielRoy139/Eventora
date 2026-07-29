import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-8xl font-bold text-velvet-burgundy/20">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold">Page Not Found</h1>
      <p className="mt-2 text-gray-500">The page you're looking for doesn't exist.</p>
      <Link to="/" className="btn-primary mt-6">Go Home</Link>
    </div>
  )
}
