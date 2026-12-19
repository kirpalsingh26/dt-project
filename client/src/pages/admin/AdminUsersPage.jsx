import { useCallback, useEffect, useState } from 'react';
import { Search, Shield, UserPlus, Users } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  EmptyState,
  Modal,
  PageTransition,
  PrimaryButton,
  SecondaryButton,
} from '../../components/MotionPrimitives';

export const AdminUsersPage = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
    phone: '',
    department: 'Kitchen Operations',
  });
  const [creating, setCreating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== 'all') params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/admin/users?${params.toString()}`);
      setUsers(res.data.data.users);
    } catch (err) {
      showToast({ title: 'Load error', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 180);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/admin/users', form);
      showToast({
        title: 'Account created',
        message: `${form.role} account created for ${form.name}`,
        type: 'success',
      });
      setModalOpen(false);
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'staff',
        phone: '',
        department: 'Kitchen Operations',
      });
      await loadUsers();
    } catch (err) {
      showToast({ title: 'Create failed', message: err.message, type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateUser = async (userId, updates) => {
    try {
      const res = await api.put(`/admin/users/${userId}`, updates);
      const updated = res.data.data.user;
      setUsers((prev) => prev.map((u) => (u._id === userId ? updated : u)));
      showToast({ title: 'User updated', type: 'success', duration: 2200 });
    } catch (err) {
      showToast({ title: 'Update failed', message: err.message, type: 'error' });
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Users &amp; Staff</h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Manage student accounts, staff access, and roles
          </p>
        </div>

        <PrimaryButton onClick={() => setModalOpen(true)}>
          <UserPlus className="h-4 w-4" /> Add staff / user
        </PrimaryButton>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or student ID..."
            className="w-full rounded-lg border border-[#DDD4C6] bg-[#FAF7F2] py-2 pr-4 pl-10 text-sm outline-none focus:border-[#C84B18] focus:bg-white"
          />
        </div>

        <div className="flex gap-1.5">
          {['all', 'student', 'staff', 'admin'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize transition-colors ${
                roleFilter === r
                  ? 'bg-[#1C1917] text-[#FAF7F2]'
                  : 'border border-[#DDD4C6] bg-white text-[#57534E] hover:bg-[#F3EDE3]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Try clearing the search query or changing the role filter."
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {users.map((u) => {
              const isSelf = u._id === currentUser?._id;
              return (
                <div
                  key={u._id}
                  className="space-y-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1C1917]">{u.name}</p>
                      <p className="truncate text-xs text-[#78716C]">{u.email}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        u.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[#EFE8DC] pt-2.5">
                    <select
                      disabled={isSelf}
                      value={u.role}
                      onChange={(e) => handleUpdateUser(u._id, { role: e.target.value })}
                      className="rounded-lg border border-[#DDD4C6] bg-white px-2.5 py-1.5 text-xs font-semibold capitalize"
                    >
                      <option value="student">Student</option>
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => handleUpdateUser(u._id, { isActive: !u.isActive })}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-40 ${
                        u.isActive
                          ? 'border-rose-200 text-rose-700'
                          : 'border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">ID / Dept</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {users.map((u) => {
                    const isSelf = u._id === currentUser?._id;
                    return (
                      <tr key={u._id} className="hover:bg-[#FAF7F2]/80">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-[#1C1917]">
                            {u.name}{' '}
                            {isSelf && (
                              <span className="ml-1 rounded bg-[#FCECE4] px-1.5 py-0.5 text-[10px] font-bold text-[#9A3412]">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#78716C]">{u.email}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#57534E]">
                          <p className="font-mono font-medium text-[#1C1917]">
                            {u.studentId || 'Staff/Admin'}
                          </p>
                          <p className="text-[#78716C]">{u.department || '—'}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            disabled={isSelf}
                            value={u.role}
                            onChange={(e) => handleUpdateUser(u._id, { role: e.target.value })}
                            className="rounded-lg border border-[#DDD4C6] bg-white px-2.5 py-1.5 text-xs font-semibold capitalize outline-none focus:border-[#C84B18] disabled:bg-[#FAF7F2]"
                          >
                            <option value="student">Student</option>
                            <option value="staff">Staff</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${
                              u.isActive
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                u.isActive ? 'bg-emerald-600' : 'bg-rose-600'
                              }`}
                            />
                            {u.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleUpdateUser(u._id, { isActive: !u.isActive })}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                              u.isActive
                                ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                : 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
                            }`}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add staff or user account"
        subtitle="Create an account for kitchen staff or another admin."
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Full name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Suresh Kumar"
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Role</label>
              <div className="relative">
                <Shield className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <select
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#C84B18]"
                >
                  <option value="staff">Kitchen Staff</option>
                  <option value="admin">Administrator</option>
                  <option value="student">Student</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="staff2@canteen.edu"
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Min. 6 characters"
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="9876543210"
                className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">Department</label>
            <input
              value={form.department}
              onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
              className="w-full rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#C84B18]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create account'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
