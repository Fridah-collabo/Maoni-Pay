import { User, Survey } from '@prisma/client';

export const publicUser = (u: User) => ({
  id: u.id, email: u.email, fullName: u.fullName, phoneNumber: u.phoneNumber, country: u.country,
  role: u.role, walletBalanceKes: u.walletBalanceKes, walletBalanceUsd: Number(u.walletBalanceUsd),
  createdAt: u.createdAt,
});

export const publicSurvey = <T extends Survey>(s: T) => ({ ...s, rewardUsd: Number(s.rewardUsd) });
