// PayPal Payouts API (USD).
const base = () => (process.env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');

async function token() {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
  const r = await fetch(`${base()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error(`PayPal auth failed (${r.status})`);
  return ((await r.json()) as { access_token: string }).access_token;
}

export async function sendPayout(email: string, amountUsd: number, payoutId: string) {
  const r = await fetch(`${base()}/v1/payments/payouts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': payoutId },
    body: JSON.stringify({
      sender_batch_header: { sender_batch_id: payoutId, email_subject: 'Your Maoni Pay reward' },
      items: [{
        recipient_type: 'EMAIL', receiver: email, sender_item_id: payoutId,
        amount: { value: amountUsd.toFixed(2), currency: 'USD' },
      }],
    }),
  });
  if (!r.ok) throw new Error(`PayPal payout failed (${r.status})`);
  return r.json();
}
