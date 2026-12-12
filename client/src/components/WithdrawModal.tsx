import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { api, errMsg, kes, usd } from '../api';
import type { WalletInfo } from './Dashboard';

const METHODS = [
  { id: 'MPESA', label: 'M-Pesa', hint: 'Phone number (07…)' },
  { id: 'AIRTEL', label: 'Airtel Money', hint: 'Phone number (07…)' },
  { id: 'AIRTIME', label: 'Airtime', hint: 'Phone number (07…)' },
  { id: 'PAYPAL', label: 'PayPal (USD)', hint: 'PayPal email' },
] as const;

export default function WithdrawModal({ wallet, onClose, onDone }: { wallet: WalletInfo; onClose: () => void; onDone: () => void }) {
  const [method, setMethod] = useState<(typeof METHODS)[number]['id']>('MPESA');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isUsd = method === 'PAYPAL';
  const balance = isUsd ? usd(wallet.walletBalanceUsd) : kes(wallet.walletBalanceKes);
  const min = isUsd ? usd(wallet.minWithdrawUsd) : kes(wallet.minWithdrawKes);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await api('/wallet/withdraw', 'POST', { method, amount: Number(amount), accountDetails: account }); onDone(); }
    catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-midnight/70 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-7 shadow-2xl">
        <div className="flex items-start justify-between">
          <div><h2 className="text-2xl font-extrabold">Withdraw funds</h2><p className="text-sm text-slate-500">Available: {balance} · Minimum: {min}</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-slate-100"><X size={20} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {METHODS.map((m) => (
            <button type="button" key={m.id} aria-pressed={method === m.id} onClick={() => setMethod(m.id)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${method === m.id ? 'border-royal bg-royal/5 text-royal' : 'border-slate-200'}`}>{m.label}</button>
          ))}
        </div>
        <input className="input" type="number" required min={isUsd ? wallet.minWithdrawUsd : wallet.minWithdrawKes} step={isUsd ? '0.01' : '1'} placeholder={isUsd ? 'Amount in USD' : 'Amount in KSh'} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <input className="input" required type={isUsd ? 'email' : 'tel'} placeholder={METHODS.find((m) => m.id === method)!.hint} value={account} onChange={(e) => setAccount(e.target.value)} />
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="btn-gold w-full" disabled={busy}>{busy ? 'Sending request…' : 'Request withdrawal'}</button>
        <p className="text-center text-xs text-slate-500">The amount is held from your wallet until an admin approves. Rejected requests are refunded.</p>
      </form>
    </div>
  );
}
