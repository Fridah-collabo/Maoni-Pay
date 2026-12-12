import { useCallback, useEffect, useState } from 'react';
import { Download, LogOut, Plus, Trash2 } from 'lucide-react';
import { api, downloadFile, errMsg, kes, Payout, Survey, usd } from '../api';
import { useAuth } from '../auth';

type Tab = 'surveys' | 'builder' | 'payouts';
type QDraft = { text: string; type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TEXT'; options: string[] };
const emptyQ = (): QDraft => ({ text: '', type: 'SINGLE_CHOICE', options: ['', ''] });

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('surveys');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const flash = (ok: boolean, text: string) => setMsg({ ok, text });

  return (
    <div className="min-h-screen bg-slatebg">
      <header className="bg-midnight text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <span className="text-lg font-extrabold">MAONI PAY <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-xs text-navy">Admin</span></span>
          <div className="flex items-center gap-4 text-sm"><span className="hidden text-white/70 sm:inline">{user?.email}</span>
            <button onClick={logout} className="flex items-center gap-1 font-semibold hover:text-gold"><LogOut size={16} />Log out</button></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        <div role="tablist" className="inline-flex rounded-full bg-white p-1.5 ring-1 ring-slate-200">
          {([['surveys', 'Surveys'], ['builder', 'New survey'], ['payouts', 'Payouts']] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMsg(null); }}
              className={`rounded-full px-5 py-2 text-sm font-bold ${tab === k ? 'bg-royal text-white' : 'text-slate-600'}`}>{l}</button>
          ))}
        </div>
        {msg && <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${msg.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
        <div className="mt-6">
          {tab === 'surveys' && <SurveyList flash={flash} />}
          {tab === 'builder' && <Builder flash={flash} onCreated={() => setTab('surveys')} />}
          {tab === 'payouts' && <Payouts flash={flash} />}
        </div>
      </main>
    </div>
  );
}

type Flash = (ok: boolean, text: string) => void;

function SurveyList({ flash }: { flash: Flash }) {
  const [surveys, setSurveys] = useState<Survey[] | null>(null);
  const load = useCallback(() => api<{ surveys: Survey[] }>('/admin/surveys').then((r) => setSurveys(r.surveys)).catch((e) => flash(false, errMsg(e))), [flash]);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (id: string, status: string) => {
    try { await api(`/admin/surveys/${id}/status`, 'PATCH', { status }); load(); } catch (e) { flash(false, errMsg(e)); }
  };
  if (!surveys) return <p className="text-slate-500">Loading…</p>;
  if (!surveys.length) return <p className="rounded-2xl bg-white p-6 text-slate-600">No surveys yet. Use "New survey" to create one.</p>;

  return (
    <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-100">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-slate-100 text-slate-500"><tr>
          {['Survey', 'Reward', 'Responses', 'Status', ''].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {surveys.map((s) => (
            <tr key={s.id}>
              <td className="px-5 py-4 font-bold">{s.title}<p className="font-normal text-slate-500">{s._count?.questions} questions · {s.estimatedMinutes} min</p></td>
              <td className="px-5 py-4">{kes(s.rewardKes)} / {usd(s.rewardUsd)}</td>
              <td className="px-5 py-4">{s._count?.responses} / {s.targetResponses}</td>
              <td className="px-5 py-4">
                <select aria-label="Status" className="rounded-lg border border-slate-300 px-2 py-1" value={s.status} onChange={(e) => setStatus(s.id, e.target.value)}>
                  <option>DRAFT</option><option>ACTIVE</option><option>CLOSED</option></select></td>
              <td className="px-5 py-4 text-right">
                <button className="btn-ghost !px-4 !py-1.5" onClick={() => downloadFile(`/admin/surveys/${s.id}/export`, `${s.title.replace(/\W+/g, '-')}.csv`).catch((e) => flash(false, errMsg(e)))}>
                  <Download size={14} />Export CSV</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Builder({ flash, onCreated }: { flash: Flash; onCreated: () => void }) {
  const [f, setF] = useState({ title: '', description: '', rewardKes: 50, rewardUsd: 0.4, estimatedMinutes: 3, targetResponses: 100, status: 'ACTIVE' });
  const [qs, setQs] = useState<QDraft[]>([emptyQ()]);
  const [busy, setBusy] = useState(false);
  const upd = (i: number, p: Partial<QDraft>) => setQs(qs.map((q, j) => (j === i ? { ...q, ...p } : q)));

  async function save() {
    setBusy(true);
    try {
      await api('/admin/surveys', 'POST', {
        ...f,
        questions: qs.map((q) => ({ ...q, options: q.type === 'TEXT' ? [] : q.options.map((o) => o.trim()).filter(Boolean) })),
      });
      flash(true, 'Survey created.'); onCreated();
    } catch (e) { flash(false, errMsg(e)); }
    finally { setBusy(false); }
  }

  const num = (k: 'rewardKes' | 'rewardUsd' | 'estimatedMinutes' | 'targetResponses', label: string, step = '1') => (
    <label className="block text-sm font-semibold">{label}
      <input className="input mt-1" type="number" min="0" step={step} value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} /></label>
  );

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-slate-100">
        <input className="input" placeholder="Survey title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <textarea className="input" placeholder="Short description for respondents" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {num('rewardKes', 'Reward (KSh)')}{num('rewardUsd', 'Reward (USD)', '0.01')}{num('estimatedMinutes', 'Minutes')}{num('targetResponses', 'Target responses')}
        </div>
        <label className="block text-sm font-semibold">Publish as
          <select className="input mt-1 max-w-xs" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            <option value="ACTIVE">Active (visible to respondents)</option><option value="DRAFT">Draft</option></select></label>
      </section>

      {qs.map((q, i) => (
        <section key={i} className="space-y-3 rounded-2xl bg-white p-6 ring-1 ring-slate-100">
          <div className="flex gap-3">
            <input className="input" placeholder={`Question ${i + 1}`} value={q.text} onChange={(e) => upd(i, { text: e.target.value })} />
            <select aria-label="Question type" className="input w-48" value={q.type} onChange={(e) => upd(i, { type: e.target.value as QDraft['type'] })}>
              <option value="SINGLE_CHOICE">Single choice</option><option value="MULTIPLE_CHOICE">Multiple choice</option><option value="TEXT">Text answer</option></select>
            <button aria-label="Remove question" disabled={qs.length === 1} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30" onClick={() => setQs(qs.filter((_, j) => j !== i))}><Trash2 size={18} /></button>
          </div>
          {q.type !== 'TEXT' && (
            <div className="space-y-2 pl-2">
              {q.options.map((o, k) => (
                <div key={k} className="flex gap-2">
                  <input className="input !py-2" placeholder={`Option ${k + 1}`} value={o} onChange={(e) => upd(i, { options: q.options.map((x, y) => (y === k ? e.target.value : x)) })} />
                  <button aria-label="Remove option" disabled={q.options.length <= 2} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30" onClick={() => upd(i, { options: q.options.filter((_, y) => y !== k) })}><Trash2 size={16} /></button>
                </div>
              ))}
              <button className="text-sm font-bold text-royal" onClick={() => upd(i, { options: [...q.options, ''] })}>Add option</button>
            </div>
          )}
        </section>
      ))}

      <div className="flex gap-3">
        <button className="btn-ghost" onClick={() => setQs([...qs, emptyQ()])}><Plus size={16} />Add question</button>
        <button className="btn-gold" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save survey'}</button>
      </div>
    </div>
  );
}

function Payouts({ flash }: { flash: Flash }) {
  const [rows, setRows] = useState<Payout[] | null>(null);
  const [busyId, setBusyId] = useState('');
  const load = useCallback(() => api<{ payouts: Payout[] }>('/admin/payouts').then((r) => setRows(r.payouts)).catch((e) => flash(false, errMsg(e))), [flash]);
  useEffect(() => { load(); }, [load]);

  async function act(id: string, action: 'approve' | 'reject') {
    setBusyId(id);
    try { await api(`/admin/payouts/${id}/${action}`, 'POST'); flash(true, action === 'approve' ? 'Payout approved and sent.' : 'Payout rejected and refunded.'); }
    catch (e) { flash(false, errMsg(e)); }
    finally { setBusyId(''); load(); }
  }

  if (!rows) return <p className="text-slate-500">Loading…</p>;
  if (!rows.length) return <p className="rounded-2xl bg-white p-6 text-slate-600">No withdrawal requests yet.</p>;
  return (
    <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-100">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-slate-100 text-slate-500"><tr>{['User', 'Amount', 'Method', 'Account', 'Status', ''].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((p) => (
            <tr key={p.id}>
              <td className="px-5 py-4 font-bold">{p.user?.fullName}<p className="font-normal text-slate-500">{p.user?.email}</p></td>
              <td className="px-5 py-4">{p.method === 'PAYPAL' ? usd(p.amountUsd) : kes(p.amountKes)}</td>
              <td className="px-5 py-4">{p.method}</td>
              <td className="px-5 py-4">{p.accountDetails}</td>
              <td className="px-5 py-4 font-semibold">{p.status}</td>
              <td className="px-5 py-4 text-right">
                {p.status === 'PENDING' && (
                  <div className="flex justify-end gap-2">
                    <button className="btn-gold !px-4 !py-1.5" disabled={busyId === p.id} onClick={() => act(p.id, 'approve')}>Approve</button>
                    <button className="btn-ghost !px-4 !py-1.5" disabled={busyId === p.id} onClick={() => act(p.id, 'reject')}>Reject</button>
                  </div>)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
