import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, Utensils } from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  EmptyState,
  Modal,
  PageTransition,
  PrimaryButton,
  SecondaryButton,
} from '../../components/MotionPrimitives';
import { formatCurrency } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  category: '',
  image: '',
  preparationTime: '10',
  isAvailable: true,
  isFeatured: false,
  isTodaysSpecial: false,
  isVegetarian: true,
};

export const AdminFoodManagementPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [foodRes, catRes] = await Promise.all([
        api.get('/food?sort=newest'),
        api.get('/categories?includeInactive=true'),
      ]);
      setItems(foodRes.data.data.items);
      setCategories(catRes.data.data.categories);
    } catch (err) {
      showToast({ title: 'Load error', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?._id || '',
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
      category: item.category?._id || item.category || '',
      image: item.image || '',
      preparationTime: String(item.preparationTime || 10),
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
      isTodaysSpecial: item.isTodaysSpecial,
      isVegetarian: item.isVegetarian,
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!imageFile && !form.image.trim()) {
      showToast({
        title: 'Image required',
        message: 'Upload an image or paste an image URL.',
        type: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('name', form.name);
      payload.append('description', form.description);
      payload.append('price', form.price);
      payload.append('category', form.category);
      payload.append('preparationTime', form.preparationTime);
      payload.append('isAvailable', String(form.isAvailable));
      payload.append('isFeatured', String(form.isFeatured));
      payload.append('isTodaysSpecial', String(form.isTodaysSpecial));
      payload.append('isVegetarian', String(form.isVegetarian));
      if (imageFile) {
        payload.append('imageFile', imageFile);
      } else {
        payload.append('image', form.image);
      }

      if (editingItem) {
        await api.put(`/food/${editingItem._id}`, payload);
        showToast({ title: 'Item updated', type: 'success' });
      } else {
        await api.post('/food', payload);
        showToast({ title: 'Item added', type: 'success' });
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast({ title: 'Save failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/food/${deleteTarget._id}`);
      setItems((prev) => prev.filter((i) => i._id !== deleteTarget._id));
      showToast({ title: 'Item deleted', type: 'info' });
    } catch (err) {
      showToast({ title: 'Delete failed', message: err.message, type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  const filtered = items.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Menu Items</h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Add dishes, update prices, and manage stock
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className="w-full rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#C84B18] sm:w-56"
            />
          </div>
          <PrimaryButton onClick={openCreateModal} className="shrink-0">
            <Plus className="h-4 w-4" /> Add item
          </PrimaryButton>
        </div>
      </div>

      {loading ? (
        <div className="h-72 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No items found"
          description="Add a dish to show it on the menu."
          action={
            <PrimaryButton onClick={openCreateModal}>
              <Plus className="h-4 w-4" /> Add item
            </PrimaryButton>
          }
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1C1917]">{item.name}</p>
                    <p className="font-mono text-xs text-[#78716C] tabular-nums">
                      {item.category?.name} · {formatCurrency(item.price)}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        item.isAvailable
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {item.isAvailable ? 'In stock' : 'Sold out'}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="rounded-lg border border-[#DDD4C6] p-2.5 text-[#57534E] hover:bg-[#F3EDE3]"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="rounded-lg border border-[#DDD4C6] p-2.5 text-rose-700 hover:bg-rose-50"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                  <tr>
                    <th className="px-5 py-3.5">Dish</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Tags</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {filtered.map((item) => (
                    <tr key={item._id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(item.image)}
                            alt={item.name}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover"
                          />
                          <div>
                            <p className="font-semibold text-[#1C1917]">{item.name}</p>
                            <p className="font-mono text-xs text-[#78716C]">
                              {item.preparationTime}m · {item.orderCount || 0} sold
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#57534E]">{item.category?.name || '—'}</td>
                      <td className="px-5 py-3.5 font-mono font-bold tabular-nums text-[#1C1917]">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {item.isFeatured && (
                            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                              Featured
                            </span>
                          )}
                          {item.isTodaysSpecial && (
                            <span className="rounded-md bg-[#FCECE4] px-2 py-0.5 text-[11px] font-semibold text-[#9A3412]">
                              Special
                            </span>
                          )}
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              item.isVegetarian
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {item.isVegetarian ? 'Veg' : 'Non-Veg'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${
                            item.isAvailable
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.isAvailable ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                          {item.isAvailable ? 'In stock' : 'Sold out'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="rounded-lg border border-[#DDD4C6] p-2 text-[#57534E] hover:bg-[#F3EDE3] hover:text-[#C84B18]"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="rounded-lg border border-[#DDD4C6] p-2 text-[#57534E] hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit ${editingItem.name}` : 'New menu item'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Masala Dosa"
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Category</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">Description</label>
            <textarea
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-[#DDD4C6] bg-white p-3 text-sm outline-none focus:border-[#C84B18]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Price (₹)</label>
              <input
                type="number"
                required
                min="0"
                step="0.5"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 font-mono text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Prep time (min)
              </label>
              <input
                type="number"
                min="1"
                max="120"
                value={form.preparationTime}
                onChange={(e) => setForm((f) => ({ ...f, preparationTime: e.target.value }))}
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 font-mono text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#292524]">
              Image (upload or paste URL)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={form.image}
                onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
              />
              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#DDD4C6] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#292524] hover:bg-[#F3EDE3]">
                <Upload className="h-4 w-4" />
                {imageFile ? imageFile.name.slice(0, 14) : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3.5 sm:grid-cols-4">
            {[
              { key: 'isAvailable', label: 'In stock' },
              { key: 'isVegetarian', label: 'Veg' },
              { key: 'isFeatured', label: 'Featured' },
              { key: 'isTodaysSpecial', label: "Today's special" },
            ].map((flag) => (
              <label
                key={flag.key}
                className="flex items-center gap-2 text-xs font-medium text-[#292524]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(form[flag.key])}
                  onChange={(e) => setForm((f) => ({ ...f, [flag.key]: e.target.checked }))}
                  className="accent-[#C84B18]"
                />
                {flag.label}
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingItem ? 'Update' : 'Add item'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete item?"
      >
        <p className="text-sm text-[#57534E]">
          Permanently remove <strong>{deleteTarget?.name}</strong> from the menu?
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <SecondaryButton onClick={() => setDeleteTarget(null)}>Cancel</SecondaryButton>
          <button
            type="button"
            onClick={confirmDelete}
            className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </PageTransition>
  );
};
