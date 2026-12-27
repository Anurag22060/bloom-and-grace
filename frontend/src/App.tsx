import { MotionConfig } from 'framer-motion'
import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { Layout } from './components/Layout'
import { Account } from './pages/Account'
import { AuthPage } from './pages/AuthPage'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<><title>Bloom &amp; Grace</title><Home /></>} />
            <Route path="sign-in" element={<><title>Sign in · Bloom &amp; Grace</title><AuthPage key="sign-in" mode="sign-in" /></>} />
            <Route path="register" element={<><title>Create account · Bloom &amp; Grace</title><AuthPage key="register" mode="register" /></>} />
            <Route path="account" element={<><title>My account · Bloom &amp; Grace</title><Account /></>} />
            <Route path="*" element={<><title>Page not found · Bloom &amp; Grace</title><NotFound /></>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MotionConfig>
  )
}
