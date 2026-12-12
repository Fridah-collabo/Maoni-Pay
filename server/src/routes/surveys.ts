import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { HttpError, wrap } from '../lib/http';
import { publicSurvey } from '../lib/serialize';
import { submitLimiter } from '../lib/limiters';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

// Surveys the respondent has not completed yet.
router.get('/', wrap(async (req, res) => {
  const done = await prisma.surveyResponse.findMany({ where: { userId: req.user!.id }, select: { surveyId: true } });
  const surveys = await prisma.survey.findMany({
    where: { status: 'ACTIVE', id: { notIn: done.map((d) => d.surveyId) } },
    include: { _count: { select: { questions: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ surveys: surveys.map(publicSurvey) });
}));

router.get('/:id', wrap(async (req, res) => {
  const survey = await prisma.survey.findFirst({
    where: { id: req.params.id, status: 'ACTIVE' },
    include: { questions: { orderBy: { orderIndex: 'asc' } } },
  });
  if (!survey) throw new HttpError(404, 'Survey not found or closed');
  if (await prisma.surveyResponse.findUnique({ where: { surveyId_userId: { surveyId: survey.id, userId: req.user!.id } } }))
    throw new HttpError(409, 'You already completed this survey');
  res.json({ survey: publicSurvey(survey) });
}));

const submitSchema = z.object({
  answers: z.record(z.union([z.string().max(1000), z.array(z.string().max(200)).max(20)])),
});

router.post('/:id/submit', submitLimiter, wrap(async (req, res) => {
  const { answers } = submitSchema.parse(req.body);
  const userId = req.user!.id;
  const survey = await prisma.survey.findUnique({ where: { id: req.params.id }, include: { questions: true } });
  if (!survey || survey.status !== 'ACTIVE') throw new HttpError(404, 'Survey not found or closed');

  // Validate every answer against the stored question definition.
  const clean: Record<string, string | string[]> = {};
  for (const q of survey.questions) {
    const a = answers[q.id];
    const opts = (q.options as string[]) ?? [];
    if (q.type === 'TEXT') {
      if (typeof a !== 'string' || !a.trim()) throw new HttpError(400, `Answer required: ${q.text}`);
      clean[q.id] = a.trim();
    } else if (q.type === 'SINGLE_CHOICE') {
      if (typeof a !== 'string' || !opts.includes(a)) throw new HttpError(400, `Invalid answer: ${q.text}`);
      clean[q.id] = a;
    } else {
      if (!Array.isArray(a) || a.length === 0 || !a.every((x) => opts.includes(x))) throw new HttpError(400, `Invalid answer: ${q.text}`);
      clean[q.id] = [...new Set(a)];
    }
  }

  try {
    // Reward comes from the DB row, never from the request body.
    await prisma.$transaction(async (tx) => {
      const count = await tx.surveyResponse.count({ where: { surveyId: survey.id } });
      if (count >= survey.targetResponses) throw new HttpError(409, 'This survey has reached its response limit');
      await tx.surveyResponse.create({ data: { surveyId: survey.id, userId, answers: clean as Prisma.InputJsonValue } });
      await tx.user.update({
        where: { id: userId },
        data: { walletBalanceKes: { increment: survey.rewardKes }, walletBalanceUsd: { increment: survey.rewardUsd } },
      });
      if (count + 1 >= survey.targetResponses) await tx.survey.update({ where: { id: survey.id }, data: { status: 'CLOSED' } });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new HttpError(409, 'You already completed this survey');
    throw e;
  }
  res.json({ rewardKes: survey.rewardKes, rewardUsd: Number(survey.rewardUsd) });
}));

export default router;
