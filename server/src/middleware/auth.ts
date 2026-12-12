import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export type AuthUser = { id: string; role: 'RESPONDENT' | 'ADMIN' };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express { interface Request { user?: AuthUser } }
}

export const signToken = (u: AuthUser) =>
  jwt.sign({ sub: u.id, role: u.role }, process.env.JWT_SECRET!, { expiresIn: '1d' });

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return res.status(401).json({ error: 'Please log in' });
  try {
    const p = jwt.verify(h.slice(7), process.env.JWT_SECRET!) as jwt.JwtPayload;
    req.user = { id: String(p.sub), role: p.role };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

export const requireRole = (role: AuthUser['role']) => (req: Request, res: Response, next: NextFunction) =>
  req.user?.role === role ? next() : res.status(403).json({ error: 'Not allowed' });
