import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import EntryLayout from '../components/EntryLayout';
import { PrivacyNote } from '../components/DemoFooter';
import { useAuth } from '../context/AuthContext';
import useDocTitle from '../hooks/useDocTitle';

export default function StartPage() {
  useDocTitle('');
  const { login } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  // Whoever followed a link to a page stays on it.
  const open = async () => {
    setError('');
    try {
      await login();
      if (pathname === '/') navigate('/crop-prediction');
    } catch (err) {
      setError(err.response?.data?.message || 'The demo could not be loaded. Check your internet connection and try again.');
    }
  };

  return (
    <EntryLayout>
      <p className="page-kicker">Student project</p>
      <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
        Which crop suits your field?
      </h2>
      <p className="mt-2 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>
        Two small models suggest crops and fertilizer from soil values, right here in your browser. There is also the
        weather, a farm journal, a crop calendar and more.
      </p>

      <button className="btn-primary mt-6 w-full py-3 text-base" type="button" onClick={open}>
        Open the demo
      </button>
      {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}

      <p className="mt-5 text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>
        No account needed. <PrivacyNote />
      </p>
    </EntryLayout>
  );
}
