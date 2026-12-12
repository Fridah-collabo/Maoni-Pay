import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { HttpError, wrap } from '../lib/http';
import { publicSurvey } from '../lib/serialize';
import { requireAuth, requireRole } from '../middleware/auth';
import { processPayout } from '../services/payments';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

const surveySchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(3).max(500),
  rewardKes: z.number().int().min(0).max(100000),
  rewardUsd: z.number().min(0).max(1000),
  estimatedMinutes: z.number().int().min(1).max(120),
  targetResponses: z.number().int().min(1).max(1_000_000),
  status: z.enum(['DRAFT', 'ACTIVE']).default('DRAFT'),
  questions: z.array(z.object({
    text: z.string().trim().min(3).max(300),
    type: z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT']),
    options: z.array(z.string().trim().min(1).max(100)).max(12).default([]),
  }).refine((q) => q.type === 'TEXT' || q.options.length >= 2, { message: 'Choice questions need at least 2 options' })).min(1).max(50),
});

router.post('/surveys', wrap(async (req, res) => {
  const d = surveySchema.parse(req.body);
  const survey = await prisma.survey.create({
    data: {
      ...d,
      questions: { create: d.questions.map((q, i) => ({ text: q.text, type: q.type, options: q.type === 'TEXT' ? [] : q.options, orderIndex: i })) },
    },
  });
  res.status(201).json({ survey: publicSurvey(survey) });
}));

router.get('/surveys', wrap(async (_req, res) => {
  const surveys = await prisma.survey.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { responses: true, questions: true } } },
  });
  res.json({ surveys: surveys.map(publicSurvey) });
}));

router.patch('/surveys/:id/status', wrap(async (req, res) => {
  const { status } = z.object({ status: z.enum(['DRAFT', 'ACTIVE', 'CLOSED']) }).parse(req.body);
  const survey = await prisma.survey.update({ where: { id: req.params.id }, data: { status } });
  res.json({ survey: publicSurvey(survey) });
}));

// Neutralise spreadsheet formula injection and quote every cell.
const cell = (v: unknown) => {
  let s = Array.isArray(v) ? v.join('; ') : String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

router.get('/surveys/:id/export', wrap(async (req, res) => {
  const survey = await prisma.survey.findUnique({
    where: { id: req.params.id },
    include: { questions: { orderBy: { orderIndex: 'asc' } }, responses: { include: { user: true }, orderBy: { completedAt: 'asc' } } },
  });
  if (!survey) throw new HttpError(404, 'Survey not found');
  const header = ['Respondent email', 'Name', 'Country', 'Completed at', ...survey.questions.map((q) => q.text)];
  const rows = survey.responses.map((r) => {
    const a = r.answers as Record<string, string | string[]>;
    return [r.user.email, r.user.fullName, r.user.country, r.completedAt.toISOString(), ...survey.questions.map((q) => a[q.id])];
  });
  const csv = [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="survey-${survey.id}.csv"`);
  res.send('\uFEFF' + csv);
}));

router.get('/payouts', wrap(async (_req, res) => {
  const payouts = await prisma.payoutRequest.findMany({
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], take: 200,
    include: { user: { select: { email: true, fullName: true } } },
  });
  res.json({ payouts: payouts.map((p) => ({ ...p, amountUsd: Number(p.amountUsd) })) });
}));

router.post('/payouts/:id/approve', wrap(async (req, res) => {
  const p = await prisma.payoutRequest.findUnique({ where: { id: req.params.id } });
  if (!p || p.status !== 'PENDING') throw new HttpError(409, 'Payout is not pending');
  try {
    await processPayout(p);
  } catch (e) {
    throw new HttpError(502, `Payout provider error: ${(e as Error).message}. Request left pending.`);
  }
  const r = await prisma.payoutRequest.updateMany({ where: { id: p.id, status: 'PENDING' }, data: { status: 'COMPLETED' } });
  if (r.count === 0) throw new HttpError(409, 'Payout was already processed');
  res.json({ ok: true });
}));

router.post('/payouts/:id/reject', wrap(async (req, res) => {
  await prisma.$transaction(async (tx) => {
    const p = await tx.payoutRequest.findUnique({ where: { id: req.params.id } });
    if (!p) throw new HttpError(404, 'Payout not found');
    const r = await tx.payoutRequest.updateMany({ where: { id: p.id, status: 'PENDING' }, data: { status: 'REJECTED' } });
    if (r.count === 0) throw new HttpError(409, 'Payout is not pending');
    // Refund the held funds to the wallet they were taken from.
    await tx.user.update({
      where: { id: p.userId },
      data: p.method === 'PAYPAL' ? { walletBalanceUsd: { increment: p.amountUsd } } : { walletBalanceKes: { increment: p.amountKes } },
    });
  });
  res.json({ ok: true });
}));

export default router;
