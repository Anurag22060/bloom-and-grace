import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { Link, useLocation, useOutlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { WakeNotice } from './WakeNotice'

export function Layout() {
  const { user, ready } = useAuth()
  const { pathname } = useLocation()
  const { count } = useCart()
  const outlet = useOutlet()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  // Move focus and scroll to the new page, so keyboard and screen reader users follow along.
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="bg-forest text-ivory sr-only px-4 py-3 focus:not-sr-only focus:absolute focus:z-20">
        Skip to content
      </a>
      <header className="border-forest/20 border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5 py-3 sm:px-8">
          <Link to="/" className="font-display py-2 text-2xl">
            Bloom <span className="text-berry italic">&amp;</span> Grace
          </Link>
          <nav aria-label="Main" className="flex min-h-11 w-full flex-wrap items-center gap-x-4 text-sm font-semibold sm:w-auto sm:gap-x-6">
            <Link to="/shop" className="hover:text-berry py-3">
              Shop
            </Link>
            <Link to="/studio" className="hover:text-berry py-3">
              Studio
            </Link>
            <Link to="/cart" className="hover:text-berry py-3">
              Cart{count > 0 && <span className="bg-forest text-ivory ml-1.5 rounded-full px-2 py-0.5 text-xs">{count}<span className="sr-only"> items</span></span>}
            </Link>
            {ready &&
              (user ? (
                <>
                  <Link to="/wishlist" className="hover:text-berry py-3">
                    Wishlist
                  </Link>
                  <Link to="/account" className="hover:text-berry py-3">
                    My account
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link to="/admin" className="hover:text-berry py-3">
                      Admin
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <Link to="/sign-in" className="hover:text-berry py-3">
                    Sign in
                  </Link>
                  <Link to="/register" className="hover:text-berry py-3">
                    Create account
                  </Link>
                </>
              ))}
          </nav>
        </div>
      </header>

      <main id="main" ref={main} tabIndex={-1} className="mx-auto min-h-dvh w-full max-w-6xl flex-1 px-5 sm:px-8">
        <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          {outlet}
        </motion.div>
      </main>

      <footer className="border-forest/20 border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-8 text-sm sm:px-8">
          <p>Bloom &amp; Grace is a portfolio demonstration. No flowers are sold or delivered.</p>
          <Link to="/credits" className="underline">
            Photo credits
          </Link>
        </div>
      </footer>
      <WakeNotice />
    </div>
  )
}
