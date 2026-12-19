import { useCallback, useEffect, useState } from 'react';
import { FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  EmptyState,
  Modal,
  PageTransition,
  PrimaryButton,
  SecondaryButton,
} from '../../components/MotionPrimitives';

export const AdminCategoriesPage = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    image: '',
    sortOrder: '0',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/categories?includeInactive=true');
      setCategories(res.data.data.categories);
    } catch (err) {
      showToast({ title: 'Error', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openModal = (cat = null) => {
    setEditing(cat);
    setForm(
      cat
        ? {
            name: cat.name,
            description: cat.description || '',
            image: cat.image || '',
            sortOrder: String(cat.sortOrder || 0),
            isActive: cat.isActive,
          }
        : { name: '', description: '', image: '', sortOrder: '0', isActive: true }
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, sortOrder: Number(form.sortOrder) || 0 };
      if (editing) {
        await api.put(`/categories/${editing._id}`, payload);
        showToast({ title: 'Category updated', type: 'success' });
      } else {
        await api.post('/categories', payload);
        showToast({ title: 'Category created', type: 'success' });
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      showToast({ title: 'Save failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    try {
      await api.delete(`/categories/${cat._id}`);
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
      showToast({ title: 'Category deleted', type: 'info' });
    } catch (err) {
      showToast({ title: 'Cannot delete', message: err.message, type: 'error' });
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Categories</h1>
          <p className="mt-1 text-sm text-[#78716C]">Menu sections shown to students</p>
        </div>
        <PrimaryButton onClick={() => openModal()}>
          <Plus className="h-4 w-4" /> Add category
        </PrimaryButton>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]"
            />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No categories"
          description="Add sections like Breakfast, Lunch, Snacks, and Beverages."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="flex flex-col justify-between rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-5"
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={resolveImageUrl(cat.image)}
                  alt={cat.name}
                  className="h-14 w-14 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-display text-base font-bold text-[#1C1917]">
                      {cat.name}
                    </h3>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        cat.isActive
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-[#F3EDE3] text-[#78716C]'
                      }`}
                    >
                      {cat.isActive ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C] line-clamp-2">
                    {cat.description || 'No description'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-end gap-2 border-t border-[#EFE8DC] pt-3">
                <button
                  type="button"
                  onClick={() => openModal(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4C6] px-3 py-1.5 text-xs font-semibold text-[#292524] hover:bg-[#F3EDE3]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'New category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Beverages"
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-[#DDD4C6] bg-white p-3 text-sm outline-none focus:border-[#C84B18]"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Image URL</label>
              <input
                value={form.image}
                onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                placeholder="https://..."
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Sort order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 font-mono text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#292524]">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="accent-[#C84B18]"
            />
            Show on menu
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
