import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Sprig } from '../components/Sprig'

export function Home() {
  const { user } = useAuth()
  return (
    <section className="grid items-center gap-10 py-14 md:grid-cols-12 md:py-24">
      <div className="md:col-span-7">
        <p className="eyebrow">A florist&rsquo;s journal</p>
        <h1 className="mt-5 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
          Build a bouquet that feels like <em className="text-berry">you.</em>
        </h1>
        <p className="mt-7 max-w-md text-lg leading-relaxed">
          Our shelves are still being arranged. You can create an account today, and the flowers will follow.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-6">
          <Link to={user ? '/account' : '/register'} className="button-primary">
            {user ? 'Go to my account' : 'Create an account'}
          </Link>
          {!user && (
            <Link to="/sign-in" className="text-link py-3">
              Sign in
            </Link>
          )}
        </div>
      </div>
      <div className="bg-rose/40 flex justify-center py-10 md:col-span-5 md:py-16">
        <Sprig className="h-64 md:h-96" />
      </div>
    </section>
  )
}
