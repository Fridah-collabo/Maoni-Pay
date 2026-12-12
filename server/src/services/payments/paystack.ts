// Paystack: card / mobile-money deposits in KES.
const call = async (path: string, init?: RequestInit) => {
  const r = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
  });
  const body = (await r.json()) as { status: boolean; message: string; data: unknown };
  if (!r.ok || !body.status) throw new Error(body.message);
  return body.data;
};

export const initializeDeposit = (email: string, amountKes: number, reference: string) =>
  call('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({ email, amount: amountKes * 100, currency: 'KES', reference }), // subunits
  });

export const verifyDeposit = (reference: string) => call(`/transaction/verify/${encodeURIComponent(reference)}`);
