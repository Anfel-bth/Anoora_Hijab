import { useCallback, useEffect, useState } from 'react'
import { deleteCategory, fetchAdminCategories } from '../../api/admin'
import { imageUrl } from '../../utils/imageUrl'
import { tintFor } from '../../utils/tints'
import CategoryForm from './CategoryForm'
import ConfirmDialog from '../ui/ConfirmDialog'

function CategoriesTab() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')

  const [editing, setEditing] = useState(null) // null = "add" mode
  const [formKey, setFormKey] = useState(0) // changing it resets the form

  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      setCategories(await fetchAdminCategories())
      setError('')
    } catch {
      setError('Could not load categories. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  function resetForm(category = null) {
    setEditing(category)
    setFormKey((k) => k + 1)
  }

  async function handleSaved(saved, wasEdit) {
    setNotice(`"${saved.name}" ${wasEdit ? 'updated' : 'created'}.`)
    resetForm()
    await load()
  }

  function startEdit(category) {
    setNotice('')
    resetForm(category)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function confirmDelete() {
    setDeleting(true)
    try {
      await deleteCategory(toDelete.id)
      if (editing?.id === toDelete.id) resetForm()
      setNotice(`"${toDelete.name}" deleted.`)
      setToDelete(null)
      await load()
    } catch (err) {
      setToDelete(null)
      setError(err.response?.data?.message || 'Could not delete the category.')
    } finally {
      setDeleting(false)
    }
  }

  // Derived list: filtering never changes the stored data
  const visible = categories.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.trim().toLowerCase())
    const matchesStatus =
      status === 'all' || (status === 'active' ? c.is_active : !c.is_active)
    return matchesSearch && matchesStatus
  })

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          className="min-w-48 flex-1 rounded-2xl border border-line bg-white px-5 py-3 text-sm outline-none focus:border-blush"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-2xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-blush"
        >
          <option value="all">Status: All</option>
          <option value="active">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
        <button
          onClick={() => {
            setNotice('')
            resetForm()
          }}
          className="rounded-full bg-blush px-6 py-3 text-sm font-semibold"
        >
          + Add category
        </button>
      </div>

      {notice && (
        <p className="mt-4 rounded-xl bg-sage px-4 py-3 text-sm text-green-900">
          {notice}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-blush-soft px-4 py-3 text-sm text-wine">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Card grid */}
        <div>
          {loading ? (
            <p className="py-10 text-center">Loading...</p>
          ) : visible.length === 0 ? (
            <p className="py-10 text-center text-muted">
              {categories.length === 0
                ? 'No categories yet. Add your first one.'
                : 'No categories match your search.'}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((c) => {
                const image = imageUrl(c.image_url)
                return (
                  <div
                    key={c.id}
                    className={`rounded-3xl border bg-white p-3 ${
                      editing?.id === c.id
                        ? 'border-blush ring-1 ring-blush'
                        : 'border-line'
                    }`}
                  >
                    <div
                      className={`relative h-28 overflow-hidden rounded-2xl ${tintFor(c.id)}`}
                    >
                      {image && (
                        <img
                          src={image}
                          alt={c.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                      {!c.is_active && (
                        <span className="absolute top-2 left-2 rounded-full bg-white px-2.5 py-0.5 text-[11px]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-3 font-semibold">{c.name}</p>
                    <p className="text-sm text-muted">
                      {c.product_count} product{c.product_count === 1 ? '' : 's'}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => startEdit(c)}
                        className="rounded-full bg-blush-soft px-4 py-1.5 text-xs font-semibold text-wine hover:bg-blush"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setToDelete(c)}
                        className="rounded-full bg-blush-soft px-4 py-1.5 text-xs font-semibold text-wine hover:bg-blush"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Add / edit form */}
        <CategoryForm
          key={formKey}
          category={editing}
          onSaved={handleSaved}
          onCancel={() => resetForm()}
        />
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        danger
        busy={deleting}
        title="Delete category?"
        message={
          toDelete
            ? toDelete.product_count > 0
              ? `"${toDelete.name}" will be deleted. Its ${toDelete.product_count} product(s) will be kept but will have no category.`
              : `"${toDelete.name}" will be deleted. This cannot be undone.`
            : ''
        }
        confirmLabel="Yes, delete"
        cancelLabel="Keep it"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

export default CategoriesTab
