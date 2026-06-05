# HB9 AI

HB9 AI is a consent-first AI sales calling SaaS starter built with Next.js 15, TypeScript, Tailwind CSS, PostgreSQL, Prisma, JWT cookie auth, and a mock calling/AI engine.

## Local Setup

Step 1:

```bash
npm install
```

Step 2:

```bash
npm run dev:setup
```

Step 3:

```bash
npm run dev
```

Open `http://localhost:3000`.

Login:

- `admin@hb9ai.com` / `Admin@12345`

## Environment

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/zenith_ai?schema=public"
JWT_SECRET="dev-secret"
NEXTAUTH_SECRET="dev-secret"
REDIS_URL=""
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

`REDIS_URL` is optional for this first build. Without Redis, campaign start uses the local mock queue runner. The BullMQ queue facade is in `src/lib/call-queue.ts` for later worker deployment.

## Database

Local development uses Docker PostgreSQL:

```bash
npm run dev:setup
```

The local database URL is:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/zenith_ai?schema=public"
```

```bash
npm run prisma:generate
npm run db:push
npm run db:seed
```

Seed logins:

- `admin@hb9ai.com` / `Admin@12345`
- `client@hb9ai.com` / `Client@12345`

## Compliance Controls

- Every lead stores consent status, consent text, and consent timestamp.
- Campaign creation requires the checkbox: “I confirm these leads have given consent to receive calls.”
- Campaign start filters out missing consent, DND numbers, and converted leads.
- DND additions update matching leads to `dnd`.
- Admin and resource changes write audit logs.

## Quality Checks

```bash
npm run lint
npm run build
```

## Production

See `DEPLOYMENT.md` and `.env.production.example` for VPS, domain, SSL, and production provider setup.
