import { useState } from 'react'
import { Star } from 'lucide-react'
import { api } from '../services/api'

export default function ReviewSection({ venueId, reviews: initial = [] }) {
  const [reviews, setReviews] = useState(initial)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [msg, setMsg] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    try {
      const { review } = await api.addReview({ venueId, rating, comment })
      setReviews([review, ...reviews])
      setComment('')
      setMsg('Review submitted!')
    } catch {
      setMsg('Please login to submit a review')
    }
  }

  return (
    <section className="card-velvet p-6">
      <h2 className="font-display text-xl font-semibold">Reviews & Ratings</h2>

      <form onSubmit={submit} className="mt-4 rounded-xl bg-velvet-cream p-4">
        <p className="text-sm font-medium">Write a Review</p>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)}>
              <Star className={`h-5 w-5 ${n <= rating ? 'fill-velvet-gold text-velvet-gold' : 'text-gray-300'}`} />
            </button>
          ))}
        </div>
        <textarea className="input-velvet mt-2" rows={2} placeholder="Share your experience..." value={comment} onChange={(e) => setComment(e.target.value)} />
        <button type="submit" className="btn-primary mt-2 text-sm">Submit Review</button>
        {msg && <p className="mt-2 text-sm text-velvet-sage">{msg}</p>}
      </form>

      <div className="mt-6 space-y-4">
        {reviews.map((r) => (
          <div key={r.id} className="border-b border-velvet-gold/10 pb-4 last:border-0">
            <div className="flex items-center gap-2">
              <span className="font-medium">{r.user_name}</span>
              <div className="flex">
                {Array.from({ length: r.rating }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-velvet-gold text-velvet-gold" />
                ))}
              </div>
            </div>
            <p className="mt-1 text-sm text-gray-600">{r.comment}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
