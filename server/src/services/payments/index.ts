import { PayoutRequest } from '@prisma/client';
import { b2cPayout } from './mpesa';
import { sendPayout } from './paypal';

/**
 * Sends money for an approved payout. Throws on failure (the request stays PENDING).
 * PAYMENTS_MODE=sandbox simulates success so you can test the whole flow without real money.
 */
export async function processPayout(p: PayoutRequest) {
  if (process.env.PAYMENTS_MODE !== 'live') {
    console.log(`[payments:sandbox] ${p.method} -> ${p.accountDetails} (${p.id})`);
    return;
  }
  switch (p.method) {
    case 'MPESA':
      await b2cPayout(p.accountDetails, p.amountKes, p.id);
      return;
    case 'PAYPAL':
      await sendPayout(p.accountDetails, Number(p.amountUsd), p.id);
      return;
    case 'AIRTEL':
    case 'AIRTIME':
      // Not covered by Daraja/PayPal. Plug in Paystack transfers or an airtime aggregator here.
      throw new Error(`${p.method} provider is not configured yet`);
  }
}
