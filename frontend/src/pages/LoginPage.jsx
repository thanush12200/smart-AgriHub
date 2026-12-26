import { useState } from 'react';
import useDocTitle from '../hooks/useDocTitle';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import EntryLayout from '../components/EntryLayout';

export default function LoginPage() {
  useDocTitle('Sign In');
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(form);
      navigate(data.user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <EntryLayout>
      {/* Icon accent */}
      <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-5" style={{ background: 'rgba(26,122,76,0.1)', border: '1px solid rgba(26,122,76,0.2)' }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-500">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
          <polyline points="10 17 15 12 10 7"/>
          <line x1="15" y1="12" x2="3" y2="12"/>
        </svg>
      </div>

      <p className="page-kicker">Secure Access</p>
      <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
        Welcome back
      </h2>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
        Sign in to continue your farm workflow.
      </p>

      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="field-label" htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            className="input"
            placeholder="you@example.com"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="login-password">Password</label>
          <div className="relative">
            <input
              id="login-password"
              className="input pr-12"
              placeholder="Enter your password"
              type={showPass ? 'text' : 'password'}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="button"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm"
              style={{ color: 'var(--text-muted)' }}
              onClick={() => setShowPass(!showPass)}
              tabIndex={-1}
            >
              {showPass ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {error && (
          <motion.p
            className="rounded-xl border px-3 py-2.5 text-sm"
            style={{ background: 'rgba(220,38,38,0.08)', borderColor: 'rgba(220,38,38,0.2)', color: '#dc2626' }}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            {error}
          </motion.p>
        )}

        <button
          className="btn-primary w-full py-3 text-base mt-1"
          disabled={loading}
          type="submit"
        >
          {loading ? (
            <span className="flex items-center gap-2 justify-center">
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" opacity="0.25"/>
                <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"/>
              </svg>
              Signing in…
            </span>
          ) : 'Sign in'}
        </button>

        {import.meta.env.VITE_SHOW_DEMO_LOGIN === 'true' && (
          <>
            <div className="relative my-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full" style={{ borderTop: '1px solid var(--border-light)' }} />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2" style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}>or continue with</span>
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary w-full"
              disabled={loading}
              onClick={() => setForm({ email: 'demo@agrihub.com', password: 'DemoPassword123!' })}
            >
              Use Demo Account
            </button>
          </>
        )}
      </form>

      <p className="mt-5 text-sm text-center" style={{ color: 'var(--text-muted)' }}>
        New here?{' '}
        <Link
          className="font-semibold transition-colors"
          style={{ color: 'var(--brand-500)' }}
          to="/signup"
        >
          Create an account
        </Link>
      </p>
    </EntryLayout>
  );
}
