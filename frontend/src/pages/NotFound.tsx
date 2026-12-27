import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <section className="py-20">
      <p className="eyebrow">Page not found</p>
      <h1 className="mt-4 text-4xl sm:text-5xl">Nothing is growing here.</h1>
      <p className="mt-8">
        <Link to="/" className="text-link">
          Back to the front page
        </Link>
      </p>
    </section>
  )
}
