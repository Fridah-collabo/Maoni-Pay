import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../auth';
import { errMsg } from '../api';

export default function AuthModal({ initialMode, initialEmail = '', onClose }: { initialMode: 'login' | 'register'; initialEmail?: string; onClose: () => void }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ email: initialEmail, password: '', fullName: '', phoneNumber: '', country: 'KE' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      if (mode === 'login') await login(f.email, f.password);
      else await register({ ...f, phoneNumber: f.phoneNumber || undefined });
      onClose();
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-midnight/70 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-7 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-extrabold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <p className="text-sm text-slate-500">{mode === 'login' ? 'Log in to see your surveys.' : 'Start earning in minutes.'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-slate-100"><X size={20} /></button>
        </div>

        {mode === 'register' && (
          <>
            <input className="input" placeholder="Full name" required value={f.fullName} onChange={set('fullName')} autoComplete="name" />
            <div className="flex gap-3">
              <select className="input w-28" value={f.country} onChange={set('country')} aria-label="Country">
                <option value="KE">Kenya</option><option value="UG">Uganda</option><option value="TZ">Tanzania</option>
                <option value="NG">Nigeria</option><option value="US">USA</option><option value="GB">UK</option><option value="ZA">S. Africa</option>
              </select>
              <input className="input" placeholder="Phone (07…) optional" value={f.phoneNumber} onChange={set('phoneNumber')} autoComplete="tel" />
            </div>
          </>
        )}
        <input className="input" type="email" placeholder="Email" required value={f.email} onChange={set('email')} autoComplete="email" />
        <input className="input" type="password" placeholder="Password (8+ characters)" required minLength={mode === 'register' ? 8 : 1} value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />

        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="btn-gold w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        <p className="text-center text-sm text-slate-500">
          {mode === 'login' ? 'New here? ' : 'Already have an account? '}
          <button type="button" className="font-bold text-royal underline" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </form>
    </div>
  );
}
