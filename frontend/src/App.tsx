import { MotionConfig } from 'framer-motion'
import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { CartProvider } from './cart/CartContext'
import { Layout } from './components/Layout'
import { Account } from './pages/Account'
import { CartPage } from './pages/Cart'
import { AuthPage } from './pages/AuthPage'
import { Credits } from './pages/Credits'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { ProductDetail } from './pages/ProductDetail'
import { Shop } from './pages/Shop'
import { WishlistPage } from './pages/Wishlist'
import { WishlistProvider } from './wishlist/WishlistContext'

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
                <Route path="cart" element={<><title>Cart · Bloom &amp; Grace</title><CartPage /></>} />
                <Route path="wishlist" element={<><title>Wishlist · Bloom &amp; Grace</title><WishlistPage /></>} />
                <Route path="credits" element={<><title>Credits · Bloom &amp; Grace</title><Credits /></>} />
                <Route path="sign-in" element={<><title>Sign in · Bloom &amp; Grace</title><AuthPage key="sign-in" mode="sign-in" /></>} />
                <Route path="register" element={<><title>Create account · Bloom &amp; Grace</title><AuthPage key="register" mode="register" /></>} />
                <Route path="account" element={<><title>My account · Bloom &amp; Grace</title><Account /></>} />
                <Route path="*" element={<><title>Page not found · Bloom &amp; Grace</title><NotFound /></>} />
              </Route>
            </Routes>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </MotionConfig>
  )
}
