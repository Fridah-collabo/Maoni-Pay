import { FormEvent, useState } from 'react';
import { CheckCircle2, LogIn, Mail, Smartphone, Wallet } from 'lucide-react';

type Props = { onOpen: (mode: 'login' | 'register', email?: string) => void };

const STEPS = [
  { key: 'Start', title: 'Create a free account', body: 'Sign up with your email in under a minute. Tell us a little about yourself so we can match you with the right surveys.' },
  { key: 'Qualify', title: 'See surveys made for you', body: 'Your dashboard shows open surveys with the reward and time shown up front. Pick the ones that fit your day.' },
  { key: 'Complete', title: 'Answer honestly, one question at a time', body: 'Each survey takes a few minutes. A progress bar shows how far you are, and every survey can be completed once.' },
  { key: 'Earn', title: 'Cash out your way', body: 'Rewards land in your wallet right away. Withdraw from KSh 500 to M-Pesa, Airtel Money or airtime, or to PayPal in USD.' },
];

const PAY_OPTIONS = ['M-Pesa', 'Airtel Money', 'PayPal', 'Airtime'];

export default function Landing({ onOpen }: Props) {
  const [email, setEmail] = useState('');
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState<string | null>(null);

  const join = (e: FormEvent) => { e.preventDefault(); onOpen('register', email); };

  return (
    <div>
      {/* Hero */}
      <header className="bg-[radial-gradient(ellipse_at_top,#1E40AF_0%,#1E1B4B_75%)] pb-44 text-white">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <span className="text-xl font-extrabold tracking-tight">MAONI PAY</span>
          <div className="hidden gap-8 text-sm font-semibold text-white/80 md:flex">
            <a href="#how" className="hover:text-white">About Us</a>
            <a href="#how" className="hover:text-white">How It Works</a>
            <a href="#rewards" className="hover:text-white">Help &amp; Support</a>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn-gold !px-5 !py-2" onClick={() => onOpen('register')}>Sign Up</button>
            <button aria-label="Log in" onClick={() => onOpen('login')} className="grid h-10 w-10 place-items-center rounded-full border border-white/30 hover:bg-white/10"><LogIn size={18} /></button>
          </div>
        </nav>

        <div className="mx-auto max-w-3xl px-5 pt-16 text-center md:pt-24">
          <h1 className="text-4xl font-extrabold leading-tight md:text-6xl">Earn money with your opinions</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-white/80">Answer short surveys, get paid in KSh or USD, and withdraw to M-Pesa, Airtel Money, airtime or PayPal.</p>
          <form onSubmit={join} className="mx-auto mt-9 flex max-w-xl flex-col gap-3 rounded-[2rem] bg-white p-2 sm:flex-row sm:rounded-full">
            <label className="sr-only" htmlFor="hero-email">Email</label>
            <input id="hero-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" className="min-w-0 flex-1 rounded-full bg-transparent px-5 py-3 text-navy placeholder:text-slate-400 focus:outline-none" />
            <button className="btn-gold">Join Maoni Pay</button>
          </form>
          <div className="mt-7 flex flex-wrap justify-center gap-3 text-left">
            {[['Get it on', 'Google Play'], ['Download on the', 'App Store']].map(([a, b]) => (
              <span key={b} className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-black/30 px-4 py-2">
                <Smartphone size={20} /><span className="leading-tight"><span className="block text-[10px] text-white/70">{a}</span><span className="text-sm font-bold">{b}</span></span>
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Overlapping showcase */}
      <section className="relative z-10 mx-auto -mt-32 max-w-5xl px-5">
        <div className="rounded-3xl bg-white p-4 shadow-glow md:p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Panel label="Landing preview">
              <div className="rounded-xl bg-gradient-to-b from-royal to-midnight p-4 text-center text-white">
                <p className="text-sm font-extrabold leading-tight">Earn money with your opinions</p>
                <div className="mx-auto mt-3 h-6 w-3/4 rounded-full bg-white" />
                <div className="mx-auto mt-2 h-6 w-1/2 rounded-full bg-gold" />
              </div>
            </Panel>
            <Panel label="Registration form">
              <div className="space-y-2">
                {['Full name', 'Email', 'Phone (07…)'].map((p) => <div key={p} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-400">{p}</div>)}
                <div className="rounded-full bg-gold py-2 text-center text-xs font-bold">Create account</div>
              </div>
            </Panel>
            <Panel label="Email confirmation">
              <div className="grid place-items-center gap-2 py-3 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-green-100 text-green-600"><Mail size={22} /></span>
                <p className="text-sm font-bold">You're in!</p>
                <p className="text-xs text-slate-500">Your first survey is waiting.</p>
              </div>
            </Panel>
          </div>
        </div>
      </section>

      {/* 4-step switcher */}
      <section id="how" className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h2 className="text-3xl font-extrabold md:text-4xl">How it works</h2>
        <div role="tablist" className="mx-auto mt-8 inline-flex rounded-full bg-slatebg p-1.5 ring-1 ring-slate-200">
          {STEPS.map((s, i) => (
            <button key={s.key} role="tab" aria-selected={step === i} onClick={() => setStep(i)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition sm:px-6 ${step === i ? 'bg-royal text-white shadow' : 'text-slate-600 hover:text-navy'}`}>{s.key}</button>
          ))}
        </div>
        <div role="tabpanel" className="mx-auto mt-8 max-w-xl rounded-3xl bg-slatebg p-8">
          <h3 className="text-xl font-bold">{STEPS[step].title}</h3>
          <p className="mt-3 text-slate-600">{STEPS[step].body}</p>
        </div>
      </section>

      {/* Rewards + sample survey */}
      <section id="rewards" className="bg-slatebg px-5 py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold md:text-4xl">Rewards you can actually spend</h2>
            <p className="mt-4 max-w-md text-slate-600">Every survey pays in both KSh and USD. Withdraw when you reach KSh 500, straight to the account you already use.</p>
            <ul className="mt-6 space-y-3">
              {['M-Pesa and Airtel Money payouts in KSh', 'Airtime top-ups for any Kenyan network', 'PayPal payouts in USD for global members'].map((t) => (
                <li key={t} className="flex items-center gap-3 font-semibold"><CheckCircle2 className="text-royal" size={20} />{t}</li>
              ))}
            </ul>
            <button className="btn-gold mt-8" onClick={() => onOpen('register')}>Start earning</button>
          </div>

          <div className="rounded-3xl bg-white p-7 shadow-xl ring-1 ring-slate-100">
            <div className="flex items-center justify-between text-sm text-slate-500"><span>Sample survey</span><span className="rounded-full bg-gold/30 px-3 py-1 font-bold text-navy">+ KSh 50</span></div>
            <h3 className="mt-4 text-xl font-bold">What is your preferred payment method?</h3>
            <div className="mt-5 grid gap-3">
              {PAY_OPTIONS.map((o) => (
                <button key={o} onClick={() => setPick(o)} aria-pressed={pick === o}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left font-semibold transition ${pick === o ? 'border-royal bg-royal/5 text-royal' : 'border-slate-200 hover:border-slate-400'}`}>
                  {o}{pick === o && <CheckCircle2 size={18} />}
                </button>
              ))}
            </div>
            {pick ? (
              <div className="mt-5 flex items-center gap-3 rounded-xl bg-green-50 p-4 text-sm text-green-800">
                <Wallet size={18} /><span>Nice, {pick} it is. Sign up to earn KSh 50 for real surveys like this.</span>
                <button className="ml-auto font-bold underline" onClick={() => onOpen('register')}>Sign up</button>
              </div>
            ) : <p className="mt-5 text-sm text-slate-500">Tap an option to try it.</p>}
          </div>
        </div>
      </section>

      <footer className="bg-midnight px-5 py-8 text-center text-sm text-white/60">© {new Date().getFullYear()} Maoni Pay. All rights reserved.</footer>
    </div>
  );
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-slatebg p-4">
      <p className="mb-3 text-xs font-semibold text-slate-500">{label}</p>
      {children}
    </div>
  );
}
