import { MotionConfig } from 'framer-motion'
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RequireSignIn } from './auth/RequireSignIn'
import { CartProvider } from './cart/CartContext'
import { Layout } from './components/Layout'
import { Account } from './pages/Account'
import { CartPage } from './pages/Cart'
import { Checkout } from './pages/Checkout'
import { AuthPage } from './pages/AuthPage'
import { Credits } from './pages/Credits'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { OrderDetail } from './pages/OrderDetail'
import { Orders } from './pages/Orders'
import { ProductDetail } from './pages/ProductDetail'
import { Shop } from './pages/Shop'
import { Studio } from './pages/Studio'
import { WishlistPage } from './pages/Wishlist'
import { WishlistProvider } from './wishlist/WishlistContext'

// Most visitors never need these pages, so they are fetched only when opened.
const AdminArea = lazy(() => import('./admin/AdminArea'))

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<><title>Bloom &amp; Grace</title><Home /></>} />
                <Route path="shop" element={<><title>Shop · Bloom &amp; Grace</title><Shop /></>} />
                <Route path="shop/:slug" element={<ProductDetail />} />
                <Route path="studio" element={<><title>Bouquet Studio · Bloom &amp; Grace</title><Studio /></>} />
                <Route path="cart" element={<><title>Cart · Bloom &amp; Grace</title><CartPage /></>} />
                <Route path="checkout" element={<><title>Checkout · Bloom &amp; Grace</title><RequireSignIn><Checkout /></RequireSignIn></>} />
                <Route path="orders" element={<><title>My orders · Bloom &amp; Grace</title><RequireSignIn><Orders /></RequireSignIn></>} />
                <Route path="orders/:number" element={<><title>Order · Bloom &amp; Grace</title><RequireSignIn><OrderDetail /></RequireSignIn></>} />
                <Route path="wishlist" element={<><title>Wishlist · Bloom &amp; Grace</title><WishlistPage /></>} />
                <Route path="credits" element={<><title>Credits · Bloom &amp; Grace</title><Credits /></>} />
                <Route path="sign-in" element={<><title>Sign in · Bloom &amp; Grace</title><AuthPage key="sign-in" mode="sign-in" /></>} />
                <Route path="register" element={<><title>Create account · Bloom &amp; Grace</title><AuthPage key="register" mode="register" /></>} />
                <Route path="account" element={<><title>My account · Bloom &amp; Grace</title><Account /></>} />
                <Route path="admin/*" element={<Suspense fallback={<p role="status" className="py-20">Loading…</p>}><AdminArea /></Suspense>} />
                <Route path="*" element={<><title>Page not found · Bloom &amp; Grace</title><NotFound /></>} />
              </Route>
            </Routes>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </MotionConfig>
  )
}
