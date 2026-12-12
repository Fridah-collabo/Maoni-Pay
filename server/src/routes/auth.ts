import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { HttpError, wrap } from '../lib/http';
import { publicUser } from '../lib/serialize';
import { requireAuth, signToken } from '../middleware/auth';

const router = Router();

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8).max(100),
  fullName: z.string().trim().min(2).max(80),
  phoneNumber: z.string().trim().regex(/^(\+?254|0)\d{9}$/, 'Use a valid Kenyan phone number').optional().or(z.literal('')),
  country: z.string().trim().length(2).toUpperCase().default('KE'),
});
const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

router.post('/register', wrap(async (req, res) => {
  const d = registerSchema.parse(req.body);
  if (await prisma.user.findUnique({ where: { email: d.email } })) throw new HttpError(409, 'An account with this email already exists');
  // Role is never taken from the request: public sign-ups are always RESPONDENT.
  const user = await prisma.user.create({
    data: { email: d.email, fullName: d.fullName, country: d.country, phoneNumber: d.phoneNumber || null, passwordHash: await bcrypt.hash(d.password, 12) },
  });
  res.status(201).json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
}));

router.post('/login', wrap(async (req, res) => {
  const d = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: d.email } });
  const ok = user && (await bcrypt.compare(d.password, user.passwordHash));
  if (!user || !ok) throw new HttpError(401, 'Wrong email or password');
  res.json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
}));

router.get('/me', requireAuth, wrap(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) throw new HttpError(401, 'Account not found');
  res.json({ user: publicUser(user) });
}));

export default router;
