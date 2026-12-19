import { useState } from 'react';
import { Building2, Lock, Mail, Phone, Save, User } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageTransition, PrimaryButton } from '../../components/MotionPrimitives';

export const ProfilePage = () => {
  const { user, updateUserLocal } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    department: user?.department || '',
  });

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', form);
      updateUserLocal(res.data.data.user);
      showToast({
        title: 'Profile saved',
        message: 'Your details have been updated.',
        type: 'success',
      });
    } catch (err) {
      showToast({ title: 'Update failed', message: err.message, type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      showToast({
        title: 'Mismatch',
        message: 'New password and confirmation do not match.',
        type: 'error',
      });
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/profile', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast({
        title: 'Password updated',
        message: 'Your password has been changed.',
        type: 'success',
      });
    } catch (err) {
      showToast({ title: 'Password error', message: err.message, type: 'error' });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1C1917]">Profile</h1>
        <p className="mt-1 text-sm text-[#78716C]">Update your contact info or password</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 lg:col-span-7"
        >
          <h2 className="font-display text-base font-bold text-[#1C1917]">Account details</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Full name</label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                Student ID
              </label>
              <input
                disabled
                value={user?.studentId || '—'}
                className="w-full rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 font-mono text-sm text-[#78716C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
              <input
                disabled
                value={user?.email || ''}
                className="w-full rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] py-2.5 pr-3 pl-10 text-sm text-[#78716C]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Phone</label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                Department
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18]"
                />
              </div>
            </div>
          </div>

          <PrimaryButton type="submit" disabled={savingProfile} className="mt-2">
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save changes'}
          </PrimaryButton>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 lg:col-span-5"
        >
          <h2 className="font-display text-base font-bold text-[#1C1917]">Change password</h2>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
              Current password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
                }
                className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
              New password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C84B18]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
              Confirm new password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C84B18]"
            />
          </div>

          <PrimaryButton type="submit" disabled={savingPassword} className="w-full">
            {savingPassword ? 'Updating...' : 'Update password'}
          </PrimaryButton>
        </form>
      </div>
    </PageTransition>
  );
};
