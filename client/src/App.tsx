import { useState } from 'react';
import { useAuth } from './auth';
import Landing from './components/Landing';
import AuthModal from './components/AuthModal';
import Dashboard from './components/Dashboard';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const { user, loading } = useAuth();
  const [modal, setModal] = useState<null | { mode: 'login' | 'register'; email?: string }>(null);

  if (loading) return <div className="grid min-h-screen place-items-center text-slate-500">Loading…</div>;
  if (user) return user.role === 'ADMIN' ? <AdminDashboard /> : <Dashboard />;

  return (
    <>
      <Landing onOpen={(mode, email) => setModal({ mode, email })} />
      {modal && <AuthModal initialMode={modal.mode} initialEmail={modal.email} onClose={() => setModal(null)} />}
    </>
  );
}
