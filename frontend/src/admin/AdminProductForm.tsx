import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { capitalise } from '../catalog/format'
import { COLOURS } from '../catalog/query'
import { Field } from '../components/Field'
import { useLoad } from '../orders/useLoad'
import type { AdminCategory, AdminProduct } from './types'
import { Loading, Problem, SelectField, TextAreaField, useAction } from './ui'

export function AdminProductForm() {
  const { slug } = useParams()
  const categories = useLoad<AdminCategory[]>('/admin/categories')
  const products = useLoad<AdminProduct[]>('/admin/products')
  const navigate = useNavigate()
  const { working, error, run } = useAction()
  const [saved, setSaved] = useState(false)

  if (!categories.data || !products.data) {
    return (
      <Loading
        error={categories.error ?? products.error}
        retry={() => {
          categories.reload()
          products.reload()
        }}
        what="the form"
      />
    )
  }
  const product = products.data.find((p) => p.slug === slug)
  if (slug && !product) return <p role="alert">We could not find that product.</p>

  // One entry per photograph, named after a product that already carries it.
  const photos = [...new Map(products.data.filter((p) => p.image).map((p) => [p.image, p])).values()]
  const currentPhoto = photos.find((p) => p.image === product?.image)
  // A new product's fields are nested one level down in the request.
  const problem = (name: string) => error?.fields[name] ?? error?.fields[`product.${name}`]

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '')
    const photoFrom = value('photoFrom')
    const body = {
      name: value('name'),
      category: value('category'),
      summary: value('summary'),
      description: value('description'),
      colour: value('colour'),
      pricePaise: Math.round(Number(value('price')) * 100),
      featured: form.has('featured'),
      active: form.has('active'),
      photoFrom: photoFrom && photoFrom !== currentPhoto?.slug ? photoFrom : null,
    }
    setSaved(false)
    void run(async () => {
      if (product) {
        const updated = await api<AdminProduct>(`/admin/products/${product.slug}`, 'PUT', body)
        products.set(products.data!.map((p) => (p.slug === updated.slug ? updated : p)))
        setSaved(true)
      } else {
        await api('/admin/products', 'POST', { stock: Number(value('stock')), product: body })
        navigate('/admin/products')
      }
    })
  }

  return (
    <div className="max-w-2xl">
      <Link to="/admin/products" className="text-link py-2">
        All products
      </Link>
      <h2 className="mt-5 mb-6 text-3xl break-words">{product ? product.name : 'Add a product'}</h2>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Name" name="name" required maxLength={120} defaultValue={product?.name} error={problem('name')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Category" name="category" required defaultValue={product?.category ?? ''} error={problem('category')}>
            <option value="" disabled>
              Choose…
            </option>
            {categories.data.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Colour" name="colour" required defaultValue={product?.colour ?? ''} error={problem('colour')}>
            <option value="" disabled>
              Choose…
            </option>
            {COLOURS.map((c) => (
              <option key={c} value={c}>
                {capitalise(c)}
              </option>
            ))}
          </SelectField>
          <Field
            label="Price in rupees"
            name="price"
            type="number"
            min={1}
            max={100000}
            step="0.01"
            required
            defaultValue={product ? product.pricePaise / 100 : undefined}
            error={problem('pricePaise')}
          />
          {!product && (
            <Field label="Starting stock" name="stock" type="number" min={0} max={100000} step={1} required defaultValue={0} error={error?.fields.stock} />
          )}
        </div>
        <Field label="Short summary" name="summary" required maxLength={200} defaultValue={product?.summary} error={problem('summary')} />
        <TextAreaField label="Description" name="description" required maxLength={2000} defaultValue={product?.description} error={problem('description')} />
        <SelectField label="Photo" name="photoFrom" defaultValue={currentPhoto?.slug ?? ''}>
          {!currentPhoto && <option value="">No photo</option>}
          {photos.map((p) => (
            <option key={p.slug} value={p.slug}>
              The photo of {p.name}
            </option>
          ))}
        </SelectField>
        <div className="flex flex-wrap gap-x-8">
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="accent-forest size-5" />
            Show in the shop
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="featured" defaultChecked={product?.featured} className="accent-forest size-5" />
            Feature on the home page
          </label>
        </div>
        <Problem error={error} />
        <p role="status" className="font-semibold">
          {saved && 'Saved.'}
        </p>
        <button type="submit" disabled={working} className="button-primary">
          {product ? 'Save changes' : 'Add product'}
        </button>
      </form>
    </div>
  )
}
