import { useCallback, useEffect, useState } from 'react';
import { Clock, LogOut, Wallet } from 'lucide-react';
import { api, errMsg, kes, Payout, Survey, usd } from '../api';
import { useAuth } from '../auth';
import SurveyPlayer from './SurveyPlayer';
import WithdrawModal from './WithdrawModal';

export type WalletInfo = { walletBalanceKes: number; walletBalanceUsd: number; minWithdrawKes: number; minWithdrawUsd: number; payouts: Payout[] };

const statusStyle = { PENDING: 'bg-amber-100 text-amber-800', COMPLETED: 'bg-green-100 text-green-800', REJECTED: 'bg-red-100 text-red-800' };

export default function Dashboard() {
  const { user, logout, refresh } = useAuth();
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [surveys, setSurveys] = useState<Survey[] | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [w, s] = await Promise.all([api<WalletInfo>('/wallet'), api<{ surveys: Survey[] }>('/surveys')]);
      setWallet(w); setSurveys(s.surveys); setError('');
      refresh();
    } catch (e) { setError(errMsg(e)); }
  }, [refresh]);
  useEffect(() => { load(); }, [load]);

  if (playing) return <SurveyPlayer surveyId={playing} onExit={() => { setPlaying(null); load(); }} />;

  return (
    <div className="min-h-screen bg-slatebg">
      <header className="bg-midnight text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <span className="text-lg font-extrabold">MAONI PAY</span>
          <div className="flex items-center gap-4 text-sm"><span className="hidden sm:inline text-white/70">{user?.fullName}</span>
            <button onClick={logout} className="flex items-center gap-1 font-semibold hover:text-gold"><LogOut size={16} />Log out</button></div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-8">
        {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-red-700">{error}</p>}

        <section className="rounded-3xl bg-[radial-gradient(ellipse_at_top_left,#1E40AF,#1E1B4B)] p-7 text-white">
          <p className="flex items-center gap-2 text-sm text-white/70"><Wallet size={16} />Your wallet</p>
          <div className="mt-3 flex flex-wrap items-end gap-x-10 gap-y-3">
            <div><p className="text-4xl font-extrabold">{kes(wallet?.walletBalanceKes ?? user?.walletBalanceKes ?? 0)}</p><p className="text-sm text-white/60">Kenyan shillings</p></div>
            <div><p className="text-4xl font-extrabold">{usd(wallet?.walletBalanceUsd ?? user?.walletBalanceUsd ?? 0)}</p><p className="text-sm text-white/60">US dollars</p></div>
            <button className="btn-gold ml-auto" onClick={() => setWithdrawing(true)}>Withdraw funds</button>
          </div>
          <p className="mt-4 text-xs text-white/60">Withdrawals start at KSh {wallet?.minWithdrawKes ?? 500} (about {usd(wallet?.minWithdrawUsd ?? 3.88)} for PayPal).</p>
        </section>

        <section>
          <h2 className="text-xl font-extrabold">Available surveys</h2>
          {!surveys ? <p className="mt-4 text-slate-500">Loading surveys…</p> : surveys.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white p-6 text-slate-600">You've completed every open survey. New ones are added often, so check back soon.</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {surveys.map((s) => (
                <article key={s.id} className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="rounded-full bg-gold px-3 py-1 text-navy">{kes(s.rewardKes)}</span>
                    <span className="rounded-full bg-royal/10 px-3 py-1 text-royal">{usd(s.rewardUsd)}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                  <p className="mt-1 flex-1 text-sm text-slate-600">{s.description}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-sm text-slate-500"><Clock size={14} />{s.estimatedMinutes} min · {s._count?.questions} questions</span>
                    <button className="btn-gold !px-5 !py-2" onClick={() => setPlaying(s.id)}>Start</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {wallet && wallet.payouts.length > 0 && (
          <section>
            <h2 className="text-xl font-extrabold">Withdrawal history</h2>
            <ul className="mt-4 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-100">
              {wallet.payouts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-4 text-sm">
                  <div><p className="font-bold">{p.method === 'PAYPAL' ? usd(p.amountUsd) : kes(p.amountKes)} via {p.method}</p><p className="text-slate-500">{p.accountDetails} · {new Date(p.createdAt).toLocaleDateString()}</p></div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle[p.status]}`}>{p.status}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      {withdrawing && wallet && <WithdrawModal wallet={wallet} onClose={() => setWithdrawing(false)} onDone={() => { setWithdrawing(false); load(); }} />}
    </div>
  );
}
