import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react';
import api from '../services/api';
import { BrandLogo } from '../components/BrandLogo';
import { PageTransition, PrimaryButton } from '../components/MotionPrimitives';

export const ForgotPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [step, setStep] = useState(initialToken ? 'reset' : 'request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [devTokenNotice, setDevTokenNotice] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.devResetToken) {
        setDevTokenNotice(res.data.devResetToken);
        setToken(res.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { token, password });
      setMessage(res.data.message);
      setStep('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#FAF7F2] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-7 sm:p-8">
        <div className="mb-6">
          <BrandLogo to="/" />
          <h1 className="mt-6 font-display text-2xl font-bold text-[#1C1917]">
            {step === 'done' ? 'Password updated' : 'Reset password'}
          </h1>
          <p className="mt-1 text-sm text-[#78716C]">
            {step === 'request'
              ? 'Enter your email to get a reset token.'
              : step === 'reset'
                ? 'Paste your reset token and enter a new password.'
                : 'You can sign in with your new password now.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            {message}
          </div>
        )}

        {devTokenNotice && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span className="font-semibold">Dev reset token:</span>{' '}
            <code className="break-all font-mono">{devTokenNotice}</code>
          </div>
        )}

        {step === 'request' && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                Registered email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@canteen.edu"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
            <PrimaryButton type="submit" disabled={loading} className="w-full py-3">
              {loading ? 'Sending...' : 'Send reset token'}
            </PrimaryButton>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                Reset token
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste token"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-4 pl-10 font-mono text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                New password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg border border-[#DDD4C6] bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
                />
              </div>
            </div>
            <PrimaryButton type="submit" disabled={loading} className="w-full py-3">
              {loading ? 'Updating...' : 'Update password'}
            </PrimaryButton>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center">
            <CheckCircle2 className="mx-auto mb-4 h-11 w-11 text-emerald-700" />
            <PrimaryButton onClick={() => navigate('/login')} className="w-full py-3">
              Back to sign in
            </PrimaryButton>
          </div>
        )}

        <div className="mt-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#C84B18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
          </Link>
        </div>
      </div>
    </PageTransition>
  );
};
