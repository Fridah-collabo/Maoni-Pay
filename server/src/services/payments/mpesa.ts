// Safaricom Daraja: B2C payouts (withdrawals) and STK Push (deposits).
const base = () => (process.env.MPESA_ENV === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');

export const toMsisdn = (p: string) => p.replace(/^\+/, '').replace(/^0/, '254');

async function token() {
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString('base64');
  const r = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` } });
  if (!r.ok) throw new Error(`Daraja auth failed (${r.status})`);
  return ((await r.json()) as { access_token: string }).access_token;
}

export async function b2cPayout(phone: string, amountKes: number, payoutId: string) {
  const r = await fetch(`${base()}/mpesa/b2c/v1/paymentrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      OriginatorConversationID: payoutId,
      InitiatorName: process.env.MPESA_INITIATOR_NAME,
      SecurityCredential: process.env.MPESA_SECURITY_CREDENTIAL,
      CommandID: 'BusinessPayment',
      Amount: amountKes,
      PartyA: process.env.MPESA_SHORTCODE,
      PartyB: toMsisdn(phone),
      Remarks: 'Maoni Pay survey rewards',
      QueueTimeOutURL: process.env.MPESA_CALLBACK_URL,
      ResultURL: process.env.MPESA_CALLBACK_URL,
      Occasion: payoutId,
    }),
  });
  const body = (await r.json()) as { ResponseCode?: string; errorMessage?: string };
  if (!r.ok || body.ResponseCode !== '0') throw new Error(body.errorMessage ?? 'M-Pesa B2C request rejected');
  return body;
}

export async function stkPush(phone: string, amountKes: number, reference: string) {
  const ts = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const password = Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${ts}`).toString('base64');
  const r = await fetch(`${base()}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE, Password: password, Timestamp: ts,
      TransactionType: 'CustomerPayBillOnline', Amount: amountKes, PartyA: toMsisdn(phone),
      PartyB: process.env.MPESA_SHORTCODE, PhoneNumber: toMsisdn(phone),
      CallBackURL: process.env.MPESA_CALLBACK_URL, AccountReference: reference, TransactionDesc: 'Maoni Pay deposit',
    }),
  });
  if (!r.ok) throw new Error(`STK push failed (${r.status})`);
  return r.json();
}
