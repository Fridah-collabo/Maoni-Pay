import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { HttpError, wrap } from '../lib/http';
import { withdrawLimiter } from '../lib/limiters';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

export const MIN_KES = 500;
export const rate = () => Number(process.env.USD_KES_RATE ?? 129);
const minUsd = () => Math.ceil((MIN_KES / rate()) * 100) / 100;

const withdrawSchema = z.object({
  method: z.enum(['MPESA', 'AIRTEL', 'PAYPAL', 'AIRTIME']),
  amount: z.number().positive().finite(),
  accountDetails: z.string().trim().min(3).max(120),
});
const phone = /^(\+?254|0)\d{9}$/;

router.get('/', wrap(async (req, res) => {
  const [user, payouts] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } }),
    prisma.payoutRequest.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
  ]);
  res.json({
    walletBalanceKes: user.walletBalanceKes,
    walletBalanceUsd: Number(user.walletBalanceUsd),
    minWithdrawKes: MIN_KES, minWithdrawUsd: minUsd(),
    payouts: payouts.map((p) => ({ ...p, amountUsd: Number(p.amountUsd) })),
  });
}));

router.post('/withdraw', withdrawLimiter, wrap(async (req, res) => {
  const { method, accountDetails } = withdrawSchema.parse(req.body);
  const isUsd = method === 'PAYPAL';
  const amount = isUsd ? Math.round(req.body.amount * 100) / 100 : req.body.amount;

  if (isUsd) {
    if (!z.string().email().safeParse(accountDetails).success) throw new HttpError(400, 'Enter a valid PayPal email');
    if (amount < minUsd()) throw new HttpError(400, `Minimum PayPal withdrawal is $${minUsd().toFixed(2)}`);
  } else {
    if (!phone.test(accountDetails)) throw new HttpError(400, 'Enter a valid Kenyan phone number');
    if (!Number.isInteger(amount) || amount < MIN_KES) throw new HttpError(400, `Minimum withdrawal is KSh ${MIN_KES}`);
  }

  const payout = await prisma.$transaction(async (tx) => {
    // Conditional debit: fails atomically if the balance is too low (no double spend).
    const debit = await tx.user.updateMany({
      where: { id: req.user!.id, ...(isUsd ? { walletBalanceUsd: { gte: amount } } : { walletBalanceKes: { gte: amount } }) },
      data: isUsd ? { walletBalanceUsd: { decrement: amount } } : { walletBalanceKes: { decrement: amount } },
    });
    if (debit.count === 0) throw new HttpError(400, 'Insufficient balance');
    return tx.payoutRequest.create({
      data: {
        userId: req.user!.id, method, accountDetails,
        amountKes: isUsd ? Math.round(amount * rate()) : amount,
        amountUsd: isUsd ? amount : 0,
      },
    });
  });
  res.status(201).json({ payout: { ...payout, amountUsd: Number(payout.amountUsd) } });
}));

export default router;
