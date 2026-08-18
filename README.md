# Homemade Tiffin — Pre-Booking Platform

A production-ready web app for a homemade tiffin service. The core idea: customers **pre-book** future
lunches/dinners (date, delivery time slot, food, extras, address) instead of ordering for immediate delivery.
The business gets an admin panel that tells them exactly what to cook and where/when to deliver it.

## Tech Stack

- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **Tailwind CSS** for styling
- **PostgreSQL** + **Prisma ORM**
- **NextAuth** (credentials/password auth, JWT sessions, role-based access)
- **Razorpay** integration layer with a built-in **mock payment mode** for local development
- **Zod** for server-side input validation
- **Vitest** for unit tests on critical business logic

## Project Structure

```
prisma/
  schema.prisma       # Full data model
  seed.ts             # Realistic seed data (menu, slots, areas, admin, customer)
src/
  app/                # Routes: public pages, /customer/*, /admin/*, /api/*
  components/         # Reusable UI components
  lib/                # auth, prisma client, validation schemas, shared types
  server/             # Business logic: cutoffs, capacity, pricing, payments, notifications
  server/pure.ts       # DB-free pure logic (unit tested)
  server/__tests__/    # Vitest suites
```

## Core Business Logic (server-enforced, not just UI)

- **Booking cutoffs** — lunch bookings close the previous evening, dinner same day (both configurable in
  Admin → Settings). Enforced in `src/server/business-rules.ts`, never trusted from the client.
- **Delivery slot capacity** — a `SlotBookingCount` row per (slot, date) is updated with a conditional
  `updateMany ... WHERE count < capacity` inside a transaction, so two customers racing for the last slot
  can't both succeed (see `reserveSlotCapacity`, tested in `capacity.test.ts`).
- **Pricing** — always recomputed server-side from live menu-item prices at booking time
  (`src/server/pricing.ts`). The client only shows an estimate; the server total is authoritative.
- **Payments** — booking is created as `PENDING`, a payment order is issued, and the booking only flips to
  `CONFIRMED` after server-side payment verification (`src/server/payments.ts`, `/api/payments/verify`).
- **Service areas** — delivery address pincode is checked against active `DeliveryArea` records.
- **Modify/skip cutoff** — meals can only be modified/skipped while `isModifiable()` returns true.

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tiffin?schema=public"
AUTH_SECRET="generate a long random string, e.g. `openssl rand -base64 32`"
NEXTAUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
PAYMENT_MODE="mock"   # use "razorpay" once you have real credentials
```

### 3. Database setup

You need a running PostgreSQL server. On this machine PostgreSQL 18 is already installed
(`/Library/PostgreSQL/18`) as a system service. To use it:

```bash
# Start the service (macOS, requires admin once):
sudo launchctl start com.edb.launchd.postgresql-18

# Create the database (uses the postgres superuser password set at install time):
"/Library/PostgreSQL/18/bin/psql" -U postgres -h localhost -c "CREATE DATABASE tiffin;"
```

Or use any other Postgres instance (Docker, Supabase, Railway, Neon, etc.) — just point `DATABASE_URL` at it.

### 4. Run migrations + seed data

```bash
npx prisma migrate dev --name init
npm run db:seed
```

Seed creates:
- Menu categories & items (Roti, Sabji, Dal, Rice, Extras, etc.)
- A Standard Tiffin template
- Lunch/dinner delivery slots with capacity
- Delivery areas (Satellite, Vastrapur, Navrangpura, Bodakdev)
- A 7-day daily menu rotation
- A demo admin and demo customer account
- A sample coupon (`WELCOME50`)

### 5. Run the app

```bash
npm run dev
```

Visit `http://localhost:3000`.

**Demo accounts** (created by seed, override via `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` in `.env`):

- Admin: `admin@tiffin.local` / `Admin@12345`
- Customer: `customer@tiffin.local` / `Customer@123`

### 6. Run tests

```bash
npm run test
```

Covers booking cutoff math, slot-capacity race conditions, and coupon/tax total calculations.

### 7. Production build

```bash
npm run build
npm start
```

## Payment Configuration

The payment layer (`src/server/payments.ts`) supports two modes via `PAYMENT_MODE`:

- **`mock`** (default) — no credentials needed. A fake order is created and immediately "verified" against a
  synthetic payment ID, so you can exercise the full booking → payment → confirmation flow locally.
- **`razorpay`** — set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID`. Orders are
  created via the Razorpay SDK and payments are verified server-side using HMAC signature verification —
  the server never trusts a client-reported "payment succeeded" state. Wiring the actual Razorpay Checkout
  widget into `booking-wizard.tsx` is the one remaining step for a full production payment UI (the API side
  is complete).

## Notifications

`src/server/notifications.ts` always writes an in-app `Notification` row. External channels (SMS/WhatsApp/
Email) are stubbed behind `NOTIFICATIONS_MODE=mock` (logs only) vs `live` (wire real providers using
`SMS_API_KEY` / `WHATSAPP_API_KEY` / `EMAIL_API_KEY`).

## Authentication & Admin Setup

Auth uses NextAuth credentials provider with bcrypt-hashed passwords and JWT sessions carrying a `role`
(`CUSTOMER` | `ADMIN`). `requireUser()` / `requireAdmin()` in `src/lib/auth.ts` gate every API route and
server component — customers can only touch their own data, and `/admin/*` redirects non-admins away.

**To create the first production admin:** do NOT rely on seed data in production. Either:
1. Run `npx prisma studio` against your production database and manually set a user's `role` to `ADMIN`, or
2. Write a one-off script using `bcrypt.hash()` + `prisma.user.create()` with `role: 'ADMIN'`, run once, then delete it.

## Deployment

1. Provision a PostgreSQL database (Neon, Supabase, RDS, etc.).
2. Set all variables from `.env.example` in your hosting provider (Vercel, Railway, etc.).
3. Run `npx prisma migrate deploy` against the production database as part of your deploy step.
4. Create your first admin (see above) — do not ship seeded demo credentials to production.
5. Set `PAYMENT_MODE=razorpay` with real keys before accepting real payments.

## What's Simplified (by design, for a maintainable MVP)

- One delivery address is chosen per booking (applies to all meals in that booking); customers can still
  change an individual meal's address afterward via Modify.
- Delivery fee is a flat per-area charge (not per-distance).
- Subscription "pause" auto-skips already-scheduled meals in the pause window; it does not yet auto-generate
  new bookings from a plan — customers still book each meal through the wizard.

These are intentional scope choices, not missing features — everything else in the spec (booking cutoffs,
capacity enforcement, kitchen aggregation, delivery dashboard, coupons, reviews, reports, etc.) is fully
implemented and backed by real database logic.
# Home-Made-Food
