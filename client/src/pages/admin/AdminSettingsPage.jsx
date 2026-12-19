import { useEffect, useState } from 'react';
import { Save, Settings } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageTransition, PrimaryButton } from '../../components/MotionPrimitives';

export const AdminSettingsPage = () => {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    canteenName: 'Campus Canteen',
    isOpen: true,
    allowOrders: true,
    openingTime: '08:00',
    closingTime: '20:00',
    taxRate: 0,
    announcement: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/admin/settings')
      .then((res) => {
        const s = res.data.data.settings;
        setForm({
          canteenName: s.canteenName || 'Campus Canteen',
          isOpen: Boolean(s.isOpen),
          allowOrders: Boolean(s.allowOrders),
          openingTime: s.openingTime || '08:00',
          closingTime: s.closingTime || '20:00',
          taxRate: s.taxRate ?? 0,
          announcement: s.announcement || '',
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        ...form,
        taxRate: Number(form.taxRate),
      });
      showToast({
        title: 'Settings saved',
        message: 'Counter settings updated.',
        type: 'success',
      });
    } catch (err) {
      showToast({ title: 'Save failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />;
  }

  return (
    <PageTransition className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FCECE4] text-[#C84B18]">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Settings</h1>
          <p className="text-sm text-[#78716C]">
            Counter hours, ordering status, tax rate, and notice banner
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 sm:p-8"
      >
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Canteen name</label>
          <input
            required
            value={form.canteenName}
            onChange={(e) => setForm((f) => ({ ...f, canteenName: e.target.value }))}
            className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C84B18]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
              Opens at
            </label>
            <input
              type="time"
              value={form.openingTime}
              onChange={(e) => setForm((f) => ({ ...f, openingTime: e.target.value }))}
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#C84B18]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
              Closes at
            </label>
            <input
              type="time"
              value={form.closingTime}
              onChange={(e) => setForm((f) => ({ ...f, closingTime: e.target.value }))}
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#C84B18]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
              Tax rate (%)
            </label>
            <input
              type="number"
              min="0"
              max="30"
              step="0.5"
              value={form.taxRate}
              onChange={(e) => setForm((f) => ({ ...f, taxRate: e.target.value }))}
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#C84B18]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
            Notice banner
          </label>
          <textarea
            rows={2}
            value={form.announcement}
            onChange={(e) => setForm((f) => ({ ...f, announcement: e.target.value }))}
            className="w-full rounded-lg border border-[#DDD4C6] bg-white p-3 text-sm outline-none focus:border-[#C84B18]"
          />
        </div>

        <div className="grid gap-4 rounded-xl border border-[#EFE8DC] bg-[#FAF7F2] p-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#1C1917]">Counter open</p>
              <p className="text-xs text-[#78716C]">Display counter as open to students</p>
            </div>
            <input
              type="checkbox"
              checked={form.isOpen}
              onChange={(e) => setForm((f) => ({ ...f, isOpen: e.target.checked }))}
              className="h-4 w-4 accent-[#C84B18]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#1C1917]">Accept orders</p>
              <p className="text-xs text-[#78716C]">Allow checkout submissions</p>
            </div>
            <input
              type="checkbox"
              checked={form.allowOrders}
              onChange={(e) => setForm((f) => ({ ...f, allowOrders: e.target.checked }))}
              className="h-4 w-4 accent-[#C84B18]"
            />
          </label>
        </div>

        <PrimaryButton type="submit" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save settings'}
        </PrimaryButton>
      </form>
    </PageTransition>
  );
};
