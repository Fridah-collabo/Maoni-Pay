# MAONI PAY

Survey rewards app: React + Vite + Tailwind (client) and Express + Prisma + Neon Postgres (server).

## Setup
```bash
# 1. Server
cd server
npm install
cp .env.example .env          # then fill in DATABASE_URL, DIRECT_URL (Neon) and JWT_SECRET
npx prisma generate
npx prisma db push            # creates the tables in Neon
npm run db:seed               # admin account + 3 sample surveys
npm run dev                   # API on http://localhost:4000

# 2. Client (new terminal)
cd client
npm install
npm run dev                   # app on http://localhost:5173
```
Admin login (from seed): `admin@maonipay.com` / `Admin@12345` (change via ADMIN_EMAIL / ADMIN_PASSWORD before seeding).
Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Payments
`PAYMENTS_MODE=sandbox` simulates payouts. Set `live` plus the Daraja / PayPal keys to move real money.
M-Pesa (B2C) and PayPal are wired in `server/src/services/payments/`. Airtel Money and Airtime need a provider added in `payments/index.ts`.
