import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Building2, Lock, Mail, Phone, User } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PageTransition, PrimaryButton } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    studentId: '',
    phone: '',
    department: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        studentId: form.studentId,
        phone: form.phone,
        department: form.department,
        password: form.password,
      });
      showToast({
        title: 'Account created',
        message: 'You can start ordering from the menu now.',
        type: 'success',
      });
      navigate('/student', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#FAF7F2] px-4 py-12">
      <div className="w-full max-w-lg rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-7 sm:p-8">
        <div className="mb-6">
          <BrandLogo to="/" />
          <h1 className="mt-6 font-display text-2xl font-bold text-[#1C1917]">
            Create student account
          </h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Order meals ahead and track your pickup token on campus.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Full name</label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Arjun Sharma"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                Roll / Student ID
              </label>
              <div className="relative">
                <BadgeCheck className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  name="studentId"
                  required
                  value={form.studentId}
                  onChange={handleChange}
                  placeholder="CS2026045"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 font-mono text-sm uppercase outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
              College email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="arjun@college.edu"
                className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Phone</label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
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
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Computer Science"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  type="password"
                  name="confirmPassword"
                  required
                  minLength={6}
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
          </div>

          <PrimaryButton type="submit" disabled={submitting} className="mt-2 w-full py-3">
            {submitting ? 'Creating account...' : 'Create account'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </PrimaryButton>
        </form>

        <p className="mt-6 text-center text-sm text-[#78716C]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#C84B18] hover:text-[#A93D12]">
            Sign in
          </Link>
        </p>
      </div>
    </PageTransition>
  );
};
