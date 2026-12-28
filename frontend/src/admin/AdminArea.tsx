import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { RequireSignIn } from '../auth/RequireSignIn'
import { NotFound } from '../pages/NotFound'
import { AdminCategories } from './AdminCategories'
import { AdminOrderDetail } from './AdminOrderDetail'
import { AdminOrders } from './AdminOrders'
import { AdminProductForm } from './AdminProductForm'
import { AdminProducts } from './AdminProducts'
import { AdminStems } from './AdminStems'

const SECTIONS = [
  ['orders', 'Orders'],
  ['products', 'Products'],
  ['categories', 'Categories'],
  ['stems', 'Studio stems'],
]

/** The server enforces the role on every request. This only decides what to draw. */
export default function AdminArea() {
  return (
    <RequireSignIn>
      <Admin />
    </RequireSignIn>
  )
}

function Admin() {
  const { user } = useAuth()
  if (user?.role !== 'ADMIN') return <NotFound />

  return (
    <section className="py-8 md:py-12">
      <title>Admin · Bloom &amp; Grace</title>
      <p className="eyebrow">Behind the counter</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Admin</h1>
      <nav aria-label="Admin" className="border-forest/20 mt-6 mb-8 flex flex-wrap gap-x-4 border-b sm:gap-x-6 text-sm font-semibold">
        {SECTIONS.map(([path, label]) => (
          <NavLink key={path} to={`/admin/${path}`} className="aria-[current=page]:border-berry aria-[current=page]:text-berry border-b-2 border-transparent py-3">
            {label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Navigate to="orders" replace />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:number" element={<AdminOrderDetail />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="products/new" element={<AdminProductForm />} />
        <Route path="products/:slug" element={<AdminProductForm />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="stems" element={<AdminStems />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </section>
  )
}
