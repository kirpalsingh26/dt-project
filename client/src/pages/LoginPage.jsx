import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PageTransition, PrimaryButton } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getRoleHomePath } from '../utils/format';

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'student@canteen.edu', password: 'Password123!' },
  { label: 'Staff', email: 'staff@canteen.edu', password: 'Password123!' },
  { label: 'Admin', email: 'admin@canteen.edu', password: 'Password123!' },
];

export const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      showToast({
        title: `Signed in as ${user.name.split(' ')[0]}`,
        message: 'Welcome back.',
        type: 'success',
      });
      const redirectTo = location.state?.from || getRoleHomePath(user.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#FAF7F2] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-7 sm:p-8">
        <div className="mb-6">
          <BrandLogo to="/" />
          <h1 className="mt-6 font-display text-2xl font-bold text-[#1C1917]">Sign in</h1>
          <p className="mt-1 text-sm text-[#78716C]">Use your campus email and password.</p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#292524]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@college.edu"
                className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-4 pl-10 text-sm text-[#1C1917] outline-none transition-colors focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#292524]">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#C84B18] hover:text-[#A93D12]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-10 pl-10 text-sm text-[#1C1917] outline-none transition-colors focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8A8178] hover:text-[#1C1917]"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <PrimaryButton type="submit" disabled={submitting} className="w-full py-3">
            {submitting ? 'Signing in...' : 'Sign in'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </PrimaryButton>
        </form>

        <div className="mt-6 rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] p-3.5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
            Test accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
                className="rounded-md border border-[#DDD4C6] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#292524] transition-colors hover:border-[#C84B18] hover:text-[#C84B18]"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-[#78716C]">
          No account yet?{' '}
          <Link to="/register" className="font-semibold text-[#C84B18] hover:text-[#A93D12]">
            Register as a student
          </Link>
        </p>
      </div>
    </PageTransition>
  );
};
