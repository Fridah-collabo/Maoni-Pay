const BASE = import.meta.env.VITE_API_URL ?? '/api';
export const TOKEN_KEY = 'maoni_token';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const headers = (json = false): HeadersInit => {
  const t = localStorage.getItem(TOKEN_KEY);
  return { ...(json ? { 'Content-Type': 'application/json' } : {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) };
};

export async function api<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch(`${BASE}${path}`, { method, headers: headers(body !== undefined), body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, (data as { error?: string }).error ?? 'Request failed');
  return data as T;
}

export async function downloadFile(path: string, filename: string) {
  const r = await fetch(`${BASE}${path}`, { headers: headers() });
  if (!r.ok) throw new ApiError(r.status, 'Download failed');
  const url = URL.createObjectURL(await r.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
export const kes = (n: number) => `KSh ${n.toLocaleString('en-KE')}`;
export const usd = (n: number) => `$${n.toFixed(2)}`;

export type User = {
  id: string; email: string; fullName: string; role: 'RESPONDENT' | 'ADMIN'; country: string;
  walletBalanceKes: number; walletBalanceUsd: number;
};
export type Survey = {
  id: string; title: string; description: string; rewardKes: number; rewardUsd: number;
  estimatedMinutes: number; status: 'DRAFT' | 'ACTIVE' | 'CLOSED'; targetResponses: number;
  _count?: { questions: number; responses: number };
  questions?: { id: string; text: string; type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TEXT'; options: string[] }[];
};
export type Payout = {
  id: string; amountKes: number; amountUsd: number; method: 'MPESA' | 'AIRTEL' | 'PAYPAL' | 'AIRTIME';
  accountDetails: string; status: 'PENDING' | 'COMPLETED' | 'REJECTED'; createdAt: string;
  user?: { email: string; fullName: string };
};
