import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { Field } from '../components/Field'
import { useLoad } from '../orders/useLoad'
import type { AdminCategory } from './types'
import { Loading, Problem, TextAreaField, useAction } from './ui'

export function AdminCategories() {
  const { data, error, reload } = useLoad<AdminCategory[]>('/admin/categories')
  // Clears the "add" form after each new category.
  const [added, setAdded] = useState(0)
  if (!data) return <Loading error={error} retry={reload} what="categories" />

  return (
    <div className="max-w-2xl">
      <ul className="space-y-10">
        {data.map((category) => (
          <li key={category.slug} className="border-forest/20 border-b pb-8">
            <CategoryForm category={category} changed={reload} />
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-5 text-2xl">Add a category</h2>
      <CategoryForm
        key={added}
        position={Math.max(0, ...data.map((c) => c.position)) + 1}
        changed={() => {
          setAdded((n) => n + 1)
          reload()
        }}
      />
    </div>
  )
}

function CategoryForm({ category, position, changed }: { category?: AdminCategory; position?: number; changed: () => void }) {
  const { working, error, run } = useAction()
  const [saved, setSaved] = useState(false)
  const [confirming, setConfirming] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = {
      name: String(form.get('name')),
      description: String(form.get('description')),
      position: Number(form.get('position')),
    }
    setSaved(false)
    void run(async () => {
      if (category) await api(`/admin/categories/${category.slug}`, 'PUT', body)
      else await api('/admin/categories', 'POST', body)
      setSaved(true)
      changed()
    })
  }

  const remove = () =>
    run(async () => {
      setConfirming(false)
      await api(`/admin/categories/${category!.slug}`, 'DELETE')
      changed()
    })

  return (
    <form onSubmit={submit} aria-label={category ? category.name : 'New category'} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field label="Name" name="name" required maxLength={80} defaultValue={category?.name} error={error?.fields.name} />
        <Field label="Order" name="position" type="number" min={0} max={1000} required defaultValue={category?.position ?? position} error={error?.fields.position} />
      </div>
      <TextAreaField label="Description" name="description" required maxLength={300} rows={2} defaultValue={category?.description} error={error?.fields.description} />
      <Problem error={error} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" disabled={working} className="button-primary">
          {category ? 'Save' : 'Add category'}
        </button>
        {category &&
          (confirming ? (
            <>
              <span className="font-semibold">Delete {category.name}?</span>
              <button type="button" disabled={working} onClick={remove} className="text-link min-h-11 cursor-pointer">
                Yes, delete
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="text-link min-h-11 cursor-pointer">
                Keep it
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="text-link min-h-11 cursor-pointer">
              Delete
            </button>
          ))}
        <span role="status" className="font-semibold">
          {saved && category && 'Saved.'}
        </span>
      </div>
    </form>
  )
}
