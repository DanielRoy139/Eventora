export default function FAQSection({ faqs = [] }) {
  if (!faqs.length) return null

  return (
    <section className="card-velvet p-6">
      <h2 className="font-display text-xl font-semibold">Frequently Asked Questions</h2>
      <div className="mt-4 space-y-3">
        {faqs.map((faq, i) => (
          <details key={i} className="group rounded-xl border border-velvet-gold/20 p-4">
            <summary className="cursor-pointer font-medium text-velvet-charcoal group-open:text-velvet-burgundy">
              {faq.question}
            </summary>
            <p className="mt-2 text-sm text-gray-600">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
