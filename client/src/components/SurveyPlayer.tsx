import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { api, errMsg, kes, Survey, usd } from '../api';

type Answers = Record<string, string | string[]>;

export default function SurveyPlayer({ surveyId, onExit }: { surveyId: string; onExit: () => void }) {
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reward, setReward] = useState<{ rewardKes: number; rewardUsd: number } | null>(null);

  useEffect(() => {
    api<{ survey: Survey }>(`/surveys/${surveyId}`).then((r) => setSurvey(r.survey)).catch((e) => setError(errMsg(e)));
  }, [surveyId]);

  if (reward) {
    return (
      <Shell onExit={onExit}>
        <div className="py-10 text-center">
          <CheckCircle2 className="mx-auto text-green-600" size={56} />
          <h2 className="mt-4 text-2xl font-extrabold">Survey complete</h2>
          <p className="mt-2 text-slate-600">We added {kes(reward.rewardKes)} and {usd(reward.rewardUsd)} to your wallet.</p>
          <button className="btn-gold mt-6" onClick={onExit}>Back to dashboard</button>
        </div>
      </Shell>
    );
  }
  if (!survey) return <Shell onExit={onExit}><p className={error ? 'text-red-700' : 'text-slate-500'}>{error || 'Loading survey…'}</p></Shell>;

  const qs = survey.questions ?? [];
  const q = qs[i];
  const a = answers[q.id];
  const answered = q.type === 'TEXT' ? typeof a === 'string' && a.trim().length > 0 : Array.isArray(a) ? a.length > 0 : !!a;
  const last = i === qs.length - 1;

  const toggle = (opt: string) => {
    if (q.type === 'SINGLE_CHOICE') return setAnswers({ ...answers, [q.id]: opt });
    const cur = (a as string[]) ?? [];
    setAnswers({ ...answers, [q.id]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt] });
  };

  async function submit() {
    setBusy(true); setError('');
    try { setReward(await api(`/surveys/${surveyId}/submit`, 'POST', { answers })); }
    catch (e) { setError(errMsg(e)); }
    finally { setBusy(false); }
  }

  return (
    <Shell onExit={onExit}>
      <div className="mb-6">
        <div className="flex justify-between text-sm font-semibold text-slate-500"><span>{survey.title}</span><span>{i + 1} / {qs.length}</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={i + 1} aria-valuemax={qs.length}>
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((i + (answered ? 1 : 0)) / qs.length) * 100}%` }} />
        </div>
      </div>

      <h2 className="text-2xl font-extrabold">{q.text}</h2>
      {q.type === 'MULTIPLE_CHOICE' && <p className="mt-1 text-sm text-slate-500">Select all that apply.</p>}

      {q.type === 'TEXT' ? (
        <textarea className="input mt-5 min-h-32" maxLength={1000} placeholder="Type your answer" value={(a as string) ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
      ) : (
        <div className="mt-5 grid gap-3">
          {q.options.map((o) => {
            const on = Array.isArray(a) ? a.includes(o) : a === o;
            return (
              <button key={o} onClick={() => toggle(o)} aria-pressed={on}
                className={`rounded-xl border px-4 py-3 text-left font-semibold transition ${on ? 'border-royal bg-royal/5 text-royal' : 'border-slate-200 hover:border-slate-400'}`}>{o}</button>
            );
          })}
        </div>
      )}

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-8 flex justify-between">
        <button className="btn-ghost" disabled={i === 0 || busy} onClick={() => setI(i - 1)}>Back</button>
        {last ? <button className="btn-gold" disabled={!answered || busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit and earn'}</button>
          : <button className="btn-gold" disabled={!answered} onClick={() => setI(i + 1)}>Next</button>}
      </div>
    </Shell>
  );
}

function Shell({ children, onExit }: { children: React.ReactNode; onExit: () => void }) {
  return (
    <div className="min-h-screen bg-slatebg px-5 py-8">
      <div className="mx-auto max-w-2xl">
        <button onClick={onExit} className="mb-4 flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-navy"><ArrowLeft size={16} />Back to dashboard</button>
        <div className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-slate-100">{children}</div>
      </div>
    </div>
  );
}
