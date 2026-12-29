# FakeCheck working notes
The project log and the detailed reference. For an overview, see the
[README](../README.md).

A platform where brands generate unique codes for product batches and
buyers verify them. It detects cloned codes from scan patterns.

## Stack
Next.js (App Router), TypeScript, Tailwind, Prisma, PostgreSQL

## Rules for any session working on this
- Read these notes fully before doing anything.
- Build only the piece I ask for. Do not start the next piece.
- Do not rename or change existing files, tables, or fields unless
  the piece requires it.
- When a piece is done, tell me one thing to test, and after I confirm
  it works, add a log entry under "Pieces done".

## Log entry format
### Piece N: name (done)
- Files created or changed
- What it does
- Decisions made
- What the next piece should know

## Data model
Schema file: `prisma/schema.prisma`. Prisma 7 with PostgreSQL on Neon.
Prisma reads `DATABASE_URL` only (`DATABASE_URL_POOLED` is unused for now).
Generated client lives in `src/generated/prisma` (gitignored, regenerated
by `npm install` via the `postinstall` script). The app talks to the
database through the singleton in `src/lib/prisma.ts`.

- Brand: `id` (cuid), `name`, `status` (enum `PENDING` | `APPROVED` |
  `REJECTED`, default `PENDING`), `createdAt`. Has many `Batch`, `User` and
  `Distributor` rows. Only an `APPROVED` brand can create batches.
- User: `id` (cuid), `email` (unique), `passwordHash`, `role` (enum `BRAND`
  | `REGULATOR` | `DISTRIBUTOR`), `brandId` (nullable FK to Brand),
  `distributorId` (nullable FK to Distributor), `createdAt`. A `BRAND`
  user points at exactly one brand; a `REGULATOR` user has no brand.
- Distributor: `id`, `name`, `contact` (nullable), `region` (nullable),
  `brandId` (FK to Brand), `createdAt`. No screens use it yet.
- Shipment: `id`, `batchId` (FK to Batch), `distributorId` (FK to
  Distributor), `status` (enum `AT_FACTORY` | `IN_TRANSIT` | `DELIVERED` |
  `REJECTED`, default `IN_TRANSIT`), `dispatchNotes`, `receivedNotes`,
  `dispatchedAt`, `receivedAt` (nullable). No screens use it yet.
- Batch: `id`, `brandId` (FK to Brand), `productName`, `quantity`,
  `producedAt`, `expectedRegion`, `category` (enum `ProductCategory`, default
  `DRINK`), `expiryDate` (nullable), `regulatoryNumber` (nullable),
  `manufacturerName` (nullable), `createdAt`. Has many `Code` and `Flag`
  rows. Indexed on `brandId` and `category`.
- Code: `id`, `batchId` (FK to Batch), `value` (unique, indexed),
  `status` (enum `UNUSED` | `CLAIMED` | `BURNED`, default `UNUSED`),
  `firstScannedAt` (nullable), `createdAt`. Has many `ScanEvent` and `Flag`
  rows. Indexed on `value` and `batchId`.
- ScanEvent: `id`, `codeId` (nullable FK to Code), `enteredCode` (the text
  that was typed, normalised), `deviceId` (the `fc_device` cookie),
  `message` (nullable), `scannedAt`, `region` (nullable), `lat` (nullable),
  `lng` (nullable), `result` (enum `GENUINE` | `SUSPICIOUS` |
  `NOT_FOUND`). Indexed on `codeId`, `deviceId` and `enteredCode`. A row
  with no `codeId` is an unknown code.
- Flag: `id`, `batchId` (nullable), `codeId` (nullable), `type` (enum
  `MULTI_DEVICE` | `MULTI_REGION` | `REGION_MISMATCH` | `BURNED` |
  `NOT_FOUND_SPIKE`), `severity` (enum `LOW` | `MEDIUM` | `HIGH`),
  `details`, `createdAt`, `resolved` (default false). Indexed on
  `batchId`, `codeId`, `type`, `resolved` and `createdAt`. `batchId` is
  nullable because an unknown-code spike has no batch.
- Report: `id`, `productName`, `shopName`, `region`, `description`,
  `codeEntered` (nullable), `category` (nullable `ProductCategory`),
  `createdAt`, `status` (enum `NEW` | `REVIEWED`, default `NEW`). Indexed on
  `createdAt` and `status`.
- ProductCategory: enum `DRINK` | `FOOD` | `DRUG` | `SUPPLEMENT`. It says
  what kind of product a batch is, and it decides which fields a batch has
  to fill in.

All foreign keys cascade on delete. Migrations, in order:
`20261115150502_init`, `20261115160000_piece3_scan_events`,
`20261115170000_piece4_flags`, `20261115180000_piece6_users_reports`,
`20261115190000_piece8_categories`,
`20261229120000_brand_status_distributors`.

Seed (`prisma/seed.ts`, run with `npx prisma db seed`) is idempotent. It
creates the brand "Demo Drinks" (approved), three demo batches with 20 codes each of
10 random uppercase letters and digits ("Demo Water 50cl" as a drink,
"Demo Paracetamol 500mg" as a drug and "Demo Biscuits" as food), and the
two demo logins below.

## Demo logins
| Email | Role | Where it lands |
| --- | --- | --- |
| `brand@demo.test` | BRAND (Demo Drinks) | `/brand` |
| `regulator@demo.test` | REGULATOR | `/regulator` |

Both are created by the seed, which prints their password. Change or remove them before any real use.

The regulatory number of the demo drug batch (`NAFDAC-0000-0000-DEMO`) is
made up. It is fake demo data, not a real NAFDAC registration.

## Routes
Public:
- `/` home page with the live counts and the links. A signed in brand sees
  its own counts, everybody else sees the size of the platform.
- `/verify` verify a code (prefill with `?code=`, optional `?region=`).
- `/report` report a fake product (prefill with `?code=` and `?region=`).
- `/login` sign in. The header also has the logout button.
- `/signup` create a brand account. A signed in visitor is sent to the page
  they belong to.

Brand only (BRAND user, redirected to `/login` otherwise):
- `/brand` list the brand's batches and create a new batch.
- `/brand/batches/[id]` batch details, code counts, first 50 codes,
  download buttons.
- `/brand/batches/[id]/sheet` printable QR sheet, 200 codes per page with
  `?page=`.
- `/brand/dashboard` totals, scans per day, open flags ("Mark resolved"),
  scans per batch. A category filter (`?category=`) narrows it down.
- `/api/batches/[id]/codes.csv` CSV download
  (`code,status,category,verifyUrl`).
- `/demo` scan simulator. Only in non-production; a production build
  answers 404.

Regulator only (REGULATOR user, redirected to `/login` otherwise):
- `/regulator` brand approvals ("Approve" / "Reject"), hotspots by state, a breakdown by category, latest flags,
  latest reports ("Mark reviewed"), filters `?from=&to=&severity=&category=`.

API:
- `POST /api/verify` `{ code, region?, lat?, lng? }` -> `{ result,
  message, code, flags }`. For a code that was found, `code` holds the
  product: name, brand, category, expiry date, regulatory number,
  manufacturer and an `expired` flag. It never holds anything about other
  scans or other devices. The route sets the `fc_device` cookie on the
  first scan. In non-production it also accepts a `deviceId` override
  (used by `/demo`).

## How clone detection works (plain words)
Every scan is saved with the browser's device cookie and the region it came
from. `src/lib/detection.ts` looks at the new scan together with the earlier
scans of the same code and then decides:

1. First scan of a good code: **genuine**. The code becomes `CLAIMED`.
2. The same device scans the same code again: **genuine** ("you already
   verified this").
3. A second, different device scans a code that is already claimed:
   **suspicious**, and a `MULTI_DEVICE` flag (medium).
4. A third different device scans the same code: the code is **burned**
   (status `BURNED`), and two flags are written, `MULTI_DEVICE` (high) and
   `BURNED` (high).
5. The same code is scanned from two different regions within one hour:
   **suspicious**, `MULTI_REGION` flag (high).
6. The first scan of a code comes from a different region than the batch
   says it should be sold in: the result stays **genuine**, but a
   `REGION_MISMATCH` flag (low) and a note are added.
7. Five or more unknown codes are tried for the same typed code, or in the
   same region, within one hour: `NOT_FOUND_SPIKE` flag (medium) on the
   unknown-code scans.

A flag of the same type is not written twice for the same code within 24
hours. All the numbers live in `detectionConfig` at the top of
`src/lib/detection.ts`, one entry per product category.

## Tests
`npm test` runs the clone detection and attempt limit tests. The tests for
simultaneous scans also need an empty local PostgreSQL with the migrations
applied, given as `TEST_DATABASE_URL`; without it they are skipped. They
refuse any database that is not on localhost.

## Known limits
- The first fake scan can pass. If a clone is scanned before the real
  buyer, the clone looks genuine and the real buyer looks suspicious. The
  second scan is what exposes it.
- The attempt limits for verify, login and signup (`src/lib/limits.ts`) live
  in memory in one server process. They reset on restart and are not shared
  between instances; a real deployment needs Redis or the database.
- The limits count the address in `x-forwarded-for`. The host has to
  overwrite that header, otherwise a visitor can fake it.
- Somebody who knows a valid code can still burn it on purpose with three
  requests without a cookie, because each one looks like a new device.
- Device identity is a cookie, so clearing cookies or changing phones looks
  like a new buyer. That is exactly what multi-device detection reacts to.
- Reports have no photo upload yet, and no email or notification.
- The regulator view is not paginated beyond the latest 50 flags and 20
  reports.
- The regulatory number is typed in by the brand. It is never checked
  against the NAFDAC register, so a made up number looks the same as a
  real one.
- A code proves the scan history of one unit, not that the contents of the
  pack are safe. A GENUINE result is not a health promise.
- Session cookies need HTTPS in production (`secure` is set when
  `NODE_ENV` is `production`).

## Pieces done

### Piece 1: Setup and database (built, not yet tested by the user)
- Files created or changed
  - `prisma/schema.prisma`, `prisma/migrations/20261115150502_init`,
    `prisma/seed.ts`, `prisma7.config.ts`, `src/lib/prisma.ts`,
    `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`,
    `next.config.ts`, `package.json`, `.env.example`.
- What it does
  - Next.js App Router + TypeScript + Tailwind v4 + Prisma 7 on PostgreSQL
    (Neon). `Brand`, `Batch`, `Code` and `ScanEvent` models with the
    `CodeStatus` (`UNUSED`/`CLAIMED`/`BURNED`) and `ScanResult`
    (`GENUINE`/`SUSPICIOUS`/`NOT_FOUND`) enums. The generated client lives
    in `src/generated/prisma` (gitignored, regenerated by `npm install`).
  - The app talks to the database only through the singleton in
    `src/lib/prisma.ts` (Prisma 7 with the `@prisma/adapter-pg` driver
    adapter). The home page shows live counts, read inside a `Suspense`
    boundary with `connection()` because `cacheComponents` is on.
- Decisions made
  - `DATABASE_URL` only; `DATABASE_URL_POOLED` is not used yet.
  - Prisma CLI config lives in `prisma7.config.ts`, seed command is
    `tsx prisma/seed.ts`.
  - Seed creates the brand "Demo Drinks", the batch "Demo Water 50cl"
    (expected region Lagos) and 20 codes.
- What the next piece should know
  - Every page that reads the database must call `connection()` inside a
    `Suspense` boundary, otherwise the production build fails with a
    "blocking route" error.
  - Use `npx prisma migrate dev --name <name>` for schema changes and
    `npx prisma generate` afterwards.

### Piece 2: Brand side (built, not yet tested by the user)
- Files created or changed
  - Created: `src/lib/currentBrand.ts`, `src/lib/codes.ts`,
    `src/lib/regions.ts`, `src/lib/appUrl.ts`, `src/lib/batch.ts`,
    `src/lib/format.ts`, `src/app/brand/page.tsx`,
    `src/app/brand/actions.ts`, `src/app/brand/batch-form.tsx`,
    `src/app/brand/batches/[id]/page.tsx`,
    `src/app/brand/batches/[id]/sheet/page.tsx`,
    `src/app/brand/batches/[id]/sheet/print-button.tsx`,
    `src/app/api/batches/[id]/codes.csv/route.ts`.
  - Changed: `src/app/page.tsx` (link to `/brand`), `.env.example`
    (`NEXT_PUBLIC_APP_URL`), `package.json` (`qrcode`, `@types/qrcode`).
- What it does
  - `/brand` lists the brand's batches (product, quantity, region,
    produced date, created date) and has a form to create a batch
    (product name, quantity 1-5000, produced date, expected region).
    Creating a batch generates its codes in one `prisma.$transaction`
    and redirects to the batch page.
  - `/brand/batches/[id]` shows the batch details, counts of codes by
    status, the first 50 codes, a "Download CSV" button and an
    "Open QR sheet" button. Batches that are not this brand's show the
    404 page.
  - `GET /api/batches/[id]/codes.csv` downloads `code,status,verifyUrl`
    for this brand's batches only (real 404 status for other batches).
  - `/brand/batches/[id]/sheet` is a printable sheet of QR codes (the
    `qrcode` package), 200 per page with `?page=` pagination, each QR
    encoding `{APP_URL}/verify?code={value}` with the code printed
    under it, plus print CSS (`@page A4`, no page break inside a code).
- Decisions made
  - No login yet: the first brand in the database is treated as the
    signed-in brand through `getCurrentBrand()` in `src/lib/currentBrand.ts`
    so Piece 6 can swap the body of that one function.
  - Codes are generated with `node:crypto` (`randomInt`), inserted with
    `createMany` and `skipDuplicates`, and the insert is retried until the
    batch holds exactly the requested quantity.
  - Validation rules live in `src/lib/batch.ts` and run on both the client
    and the server.
  - With Cache Components, streamed page responses always start with a 200
    status, so the 404 for a foreign batch is the 404 screen (with a
    `noindex` tag), not a 404 status. The CSV route returns a real 404.
- What the next piece should know
  - `APP_URL` comes from `NEXT_PUBLIC_APP_URL` (default
    `http://localhost:3000`) through `getAppUrl()` / `buildVerifyUrl()`
    in `src/lib/appUrl.ts`.
  - `/verify` does not exist yet, so the printed links 404 until Piece 3.

### Piece 3: Verify page and scan API (built, not yet tested by the user)
- Files created or changed
  - Migration `prisma/migrations/20261115160000_piece3_scan_events`:
    `ScanEvent.codeId` is now optional, `ScanEvent.enteredCode` (string),
    `ScanEvent.deviceId` (string, indexed) and `ScanEvent.message`
    (optional string) were added, plus an index on `enteredCode`.
  - Created: `src/lib/device.ts`, `src/lib/rateLimit.ts`,
    `src/lib/verify.ts`, `src/app/api/verify/route.ts`,
    `src/app/verify/page.tsx`, `src/app/verify/verify-form.tsx`.
  - Changed: `prisma/schema.prisma`, `src/app/page.tsx` (link to
    `/verify`).
- What it does
  - `POST /api/verify` takes `{ code, region?, lat?, lng? }`, normalises the
    code (trim + upper case) and answers with
    `{ result, message, code }` where `result` is `GENUINE`,
    `SUSPICIOUS` or `NOT_FOUND`.
  - The browser gets a long lived httpOnly cookie `fc_device` on its first
    verification; that value is the `deviceId` of the scan.
  - `/verify` has one form: code (prefilled from `?code=`), optional region
    dropdown, a "use my location" button that fills lat/lng, and a result
    area with a plain language message. A prefilled code is never
    auto-submitted.
  - Rate limit: 10 requests per minute per device.
- Decisions made
  - The rate limit store is a plain in-memory `Map`, so it only holds for one
    process (see "Known limits").
  - Device identity is a cookie, so clearing cookies or switching devices
    looks like a different buyer. That is exactly what clone detection
    looks at.
  - `enteredCode` keeps the text that was typed even when no code matched,
    so unknown-code spikes can be counted later.
- What the next piece should know
  - `processVerification()` in `src/lib/verify.ts` is the single place that
    decides a result; Piece 4 replaces that decision with
    `evaluateScan()`.
  - `POST /api/verify` accepts a `deviceId` override only when
    `NODE_ENV` is not `production`, which is what the `/demo` page uses.

### Piece 4: Clone detection (built, not yet tested by the user)
- Files created or changed
  - Migration `prisma/migrations/20261115170000_piece4_flags`: new model
    `Flag` with `type` enum `MULTI_DEVICE` / `MULTI_REGION` /
    `REGION_MISMATCH` / `BURNED` / `NOT_FOUND_SPIKE`, `severity` enum
    `LOW` / `MEDIUM` / `HIGH`, `details`, `createdAt` and `resolved`
    (default false). `Flag.batchId` is nullable because a spike of unknown
    codes has no batch.
  - Created: `src/lib/detection.ts`, `src/app/demo/page.tsx`,
    `src/app/demo/demo-form.tsx`.
  - Changed: `src/lib/verify.ts` (the decision now comes from
    `evaluateScan()`), `prisma/schema.prisma`.
- What it does
  - `evaluateScan(context)` in `src/lib/detection.ts` is a pure function:
    it takes the code, its batch, the new scan and the previous scans and
    returns `{ result, flags, message, burnCode }`. Every threshold lives in
    `detectionConfig` at the top of the file (one entry per category).
  - `/api/verify` now uses `evaluateScan()` and writes the scan, the code
    status and the new flags in one transaction. A flag is not repeated for
    the same code and type within 24 hours.
  - `/demo` (only when `NODE_ENV` is not `production`; in a production
    build the page is a 404) simulates scans with a chosen code, region and
    device label and shows the raw JSON answer.
- Decisions made
  - The thresholds are: 2 devices on one claimed code is suspicious, 3
    devices burn the code, two regions within an hour is suspicious, a
    first scan outside the batch's expected region only adds a low
    severity note, and 5 unknown codes (same code or same region) within
    an hour is a spike.
  - A region mismatch never turns a genuine product into a suspicious one:
    it only adds a flag and a message.
  - The device count and the region check look at every scan of the code,
    not only at the scan being judged.
- What the next piece should know
  - `Flag` rows are the input of both dashboards. `resolved = false` means
    "open".
  - `detectionThresholds` in `src/lib/detection.ts` was the one place to
    change the numbers; since Piece 8 it is `detectionConfig`, one entry
    per category.

### Piece 5: Dashboards (built, not yet tested by the user)
- Files created or changed
  - Created: `src/app/brand/dashboard/page.tsx`,
    `src/app/brand/dashboard/actions.ts`, `src/app/regulator/page.tsx`.
  - Changed: `src/app/page.tsx` (links to both dashboards),
    `src/app/brand/page.tsx` (link to the statistics page).
- What it does
  - `/brand/dashboard` shows totals (batches, codes, scans, open flags),
    scans per day for the last 14 days, the open flags of this brand with a
    "Mark resolved" button (server action), and per batch counts of
    genuine, suspicious and not found scans.
  - `/regulator` shows a hotspot table by state (flags, suspicious scans,
    not found scans, reports) sorted by flag count, the latest 50 flags of
    all brands, the latest 20 reports (an empty state until Piece 6), and
    filters for a date range and a severity via search params.
- Decisions made
  - Only tables and numbers, no charts, so the layout can be restyled later
    without touching the data code.
  - A flag has no region of its own, so the hotspot table gives a flag the
    region of the most recent scan of its code.
  - The regulator page reads every brand; it is the regulator's view.
- What the next piece should know
  - `markFlagResolved` in `src/app/brand/dashboard/actions.ts` flips
    `Flag.resolved` after checking the flag belongs to the current brand.
  - The reports section of `/regulator` is ready to read `Report` rows and
    only needs a query and a "Mark reviewed" action in Piece 6.

### Piece 6: Roles, login and report-a-fake (built, not yet tested by the user)
- Files created or changed
  - Migration `prisma/migrations/20261115180000_piece6_users_reports`: new
    model `User` (email unique, passwordHash, role `BRAND` / `REGULATOR`,
    optional `brandId`) and new model `Report` (productName, shopName,
    region, description, optional `codeEntered`, status `NEW` /
    `REVIEWED`). `Brand` gained a `users` relation.
  - Created: `src/lib/session.ts`, `src/lib/auth.ts`, `src/lib/report.ts`,
    `src/proxy.ts`, `src/app/login/page.tsx`,
    `src/app/login/login-form.tsx`, `src/app/login/actions.ts`,
    `src/app/report/page.tsx`, `src/app/report/report-form.tsx`,
    `src/app/report/actions.ts`, `src/app/regulator/actions.ts`,
    `src/components/SessionHeader.tsx`.
  - Changed: `src/lib/currentBrand.ts` (now reads the session user),
    `src/app/layout.tsx` (header), `src/app/brand/*`,
    `src/app/brand/dashboard/actions.ts`, `src/app/demo/page.tsx`,
    `src/app/regulator/page.tsx`, `src/app/verify/verify-form.tsx`
    (report link), `src/lib/batch.ts`, `src/lib/report.ts`,
    `prisma/seed.ts`, `.env.example`, `package.json` (`bcryptjs`, `jose`).
- What it does
  - Login with email and password (`bcryptjs`), a signed httpOnly session
    cookie (`jose`), a `/login` page, a logout action and a header with the
    logged in email and role.
  - `/brand/**`, `/api/batches/**` and `/demo` need a brand user;
    `/regulator` needs a regulator user. Everyone else is sent to `/login`
    by the proxy, and every page, action and route handler checks the
    session again through `src/lib/auth.ts`.
  - `/report` is public: a form (product, shop, state, description and an
    optional code) that saves a `Report` and shows a thank you message. The
    verify result links to it, with the code and the region filled in, when
    the result is `SUSPICIOUS` or `NOT_FOUND`.  - The regulator page lists the latest reports with a "Mark reviewed"
    button.
- Decisions made
  - `src/proxy.ts` is the current name for what used to be `middleware.ts`
    in Next.js. It only reads the signed cookie (fast, optimistic) and
    redirects; the real checks live in `src/lib/auth.ts`.
  - `SESSION_SECRET` is required in production. In development a fixed
    development secret is used so the app runs without extra setup.
  - `getCurrentBrand()` now returns the brand of the logged in user, so the
    old "first brand in the database" rule is gone.
  - The seed is idempotent: it creates the brand, the batch, the codes and
    the two demo users only when they are missing.
- What the next piece should know
  - `requireBrandUser()` and `requireRegulatorUser()` in `src/lib/auth.ts`
    are the guards to use in new pages, actions and route handlers.
  - Set `SESSION_SECRET` in the environment for production (see
    `.env.example`).
  - The report action redirects to `/report?sent=1` instead of returning
    state. Returning state re-rendered the page inside the action, which in
    `next dev` trips a Next.js 16.4 cookie invariant ("Received an
    underlying cookies object that does not match either `cookies` or
    `mutableCookies`"). Other actions use `redirect()` for the same reason.

### Piece 7: Brand signup (built, not yet tested by the user)
- Files created or changed
  - Created: `src/lib/signup.ts`, `src/app/signup/page.tsx`,
    `src/app/signup/signup-form.tsx`, `src/app/signup/actions.ts`,
    `src/components/SessionLinks.tsx`.
  - Changed: `src/lib/rateLimit.ts` (optional limit per key),
    `src/lib/device.ts` (`getClientKey()`), `src/proxy.ts`,
    `src/app/login/page.tsx` ("Create a brand account" link),
    `src/components/SessionHeader.tsx` ("Sign up" link),
    `src/app/page.tsx` ("Sign up" and "Log in" links for signed out
    visitors, brand scoped counters), `src/app/brand/page.tsx` and
    `src/app/brand/dashboard/page.tsx` (empty states).
- What it does
  - `/signup` creates a brand account with a brand name, email, password and
    a repeated password. The rules live in `src/lib/signup.ts` and run on
    the client and on the server; every field gets its own message.
  - The server action normalises the email (trim, lower case), refuses an
    address that is already in use, hashes the password with bcryptjs (10
    rounds, the same work factor as the seed) and creates the brand and the
    user with the role `BRAND` in one transaction. The role is set on the
    server, never read from the form. Then the session cookie is created
    like at login and the visitor lands on `/brand`.
  - At most 5 signup attempts per 10 minutes per device.
  - A signed in visitor who opens `/login` or `/signup` is sent to the page
    they belong to: `/brand` for a brand, `/regulator` for a regulator.
  - A brand with no batches gets a clear empty state on `/brand` and
    `/brand/dashboard` instead of an empty table.
- Decisions made
  - The email is stored in lower case, so one address cannot be used twice.
  - The answer to a taken email is the same for every kind of account, so it
    does not say which accounts exist.
  - `checkRateLimit()` takes optional limits now, so signup and verification
    use their own window without sharing a bucket.
  - The rate limit counts the browser through the `fc_device` cookie, or
    through the address of the request when that cookie does not exist yet.
  - The proxy sends a signed in visitor away from `/login` and `/signup`.
    Both pages stay public for everybody else, so a new brand can always
    sign up.
- What the next piece should know
  - Every brand query filters by the brand of the signed in user, and the
    home page counters are brand scoped for a brand user too. A new brand
    sees only its own (empty) numbers.
  - `validateSignupInput()` in `src/lib/signup.ts` is the one place for the
    signup rules.

### Piece 8: Product categories (built, not yet tested by the user)
- Files created or changed
  - Migration `prisma/migrations/20261115190000_piece8_categories`: new enum
    `ProductCategory` (`DRINK` | `FOOD` | `DRUG` | `SUPPLEMENT`); `Batch`
    gained `category` (default `DRINK`), `expiryDate`, `regulatoryNumber`
    and `manufacturerName`; `Report` gained an optional `category`. All
    existing batches keep working as `DRINK`.
  - Created: `src/lib/categories.ts`.
  - Changed: `src/lib/batch.ts` (the shared batch rules), `src/lib/report.ts`
    (the shared report rules), `src/lib/detection.ts` (per category
    numbers), `src/lib/verify.ts` (the answer of the verify API),
    `src/app/brand/actions.ts`, `src/app/brand/batch-form.tsx`,
    `src/app/brand/batches/[id]/page.tsx`,
    `src/app/brand/batches/[id]/sheet/page.tsx`,
    `src/app/brand/dashboard/page.tsx` (category filter),
    `src/app/api/batches/[id]/codes.csv/route.ts` (category column),
    `src/app/verify/verify-form.tsx`, `src/app/report/report-form.tsx`,
    `src/app/report/actions.ts`, `src/app/report/page.tsx`,
    `src/app/regulator/page.tsx` (category filter and breakdown),
    `prisma/seed.ts` (three demo batches).
- What it does
  - A batch has a category, an expiry date, a regulatory number and a
    manufacturer. `src/lib/categories.ts` holds the names and the rules:
    a drug or a supplement needs a regulatory number, everything except a
    drink needs an expiry date. The expiry date has to be after the
    produced date. The same validation runs on the client and on the
    server.
  - The batch page, the QR sheet and the CSV (now
    `code,status,category,verifyUrl`) show the new fields.
  - `POST /api/verify` answers with the product of a found code: name,
    brand, category, expiry date, regulatory number, manufacturer and an
    `expired` flag. The result itself stays the same: an expired product is
    still genuine or suspicious, it is never a new result.
  - `/verify` shows the product details under the result, warns "This
    product is past its expiry date" when it is expired, and tells a buyer
    of a drug or a supplement to confirm it with a pharmacist or the NAFDAC
    verification service.
  - The clone detection rules and their numbers did not change. The numbers
    now live in `detectionConfig`, one entry per category, so a category
    can get its own numbers later.
  - `/brand/dashboard` and `/regulator` have a category filter, and
    `/regulator` has a table with the flags, suspicious scans, not found
    scans and reports per category.
  - The report form has an optional category. It is filled in from the
    verified product when the report comes from `/verify`.
  - The seed adds the demo batches "Demo Paracetamol 500mg" (drug, made up
    regulatory number, expiry next year) and "Demo Biscuits" (food, expiry
    next year), both with 20 codes. Running the seed again changes
    nothing.
- Decisions made
  - The categories live in `src/lib/categories.ts` as plain strings (not
    imported from the generated client) so the file can also be used in the
    browser, where the Prisma client does not belong.
  - A scan of a code that does not exist has no category, so those scans
    are counted in an extra "Unknown" row of the breakdown table.
  - The expiry date never changes the result of a scan. A past expiry date
    is a warning, not a proof of a fake.
  - The seed keeps its old batch and adds two more, so a fresh database
    has one batch of every kind that the rules care about.
- What the next piece should know
  - `categoryRules` in `src/lib/categories.ts` is the one place for what a
    category needs.
  - `detectionConfig` in `src/lib/detection.ts` holds the numbers per
    category. They are all the same for now.

### Piece 9: Landing page design (built, not yet reviewed by the user)
- Files created or changed
  - Created: `src/components/landing/Hero.tsx`,
    `src/components/landing/HeroVerifyForm.tsx`,
    `src/components/landing/ScanResultMock.tsx`,
    `src/components/landing/TrustStats.tsx`,
    `src/components/landing/HowItWorks.tsx`,
    `src/components/landing/WhatWeCatch.tsx`,
    `src/components/landing/Categories.tsx`,
    `src/components/landing/Audience.tsx`,
    `src/components/landing/LimitsStrip.tsx`,
    `src/components/landing/LandingFooter.tsx`,
    `src/components/landing/LandingStyles.tsx`.
  - Changed: `src/app/page.tsx`, `src/components/SessionHeader.tsx`
    (palette and focus states only, same logic), `README.md`.
- What it does
  - The home page is now a mobile-first landing page: a code form that
    sends a plain GET request to `/verify?code=...`, a rotating mock scan
    result, the live counters, how it works, what the platform catches, the
    four product categories, brand and regulator blocks, an honest limits
    strip and a footer.
  - The counters keep the existing brand-scoped query logic and the
    `Suspense` boundary. They now show four numbers for everyone: brands,
    batches, codes and scans.
  - The demo note lists `brand@demo.test` and `regulator@demo.test` only.
    It never shows the demo password.
- Decisions made
  - Bricolage Grotesque (headings), DM Sans (body) and JetBrains Mono
    (codes) come from `next/font/google` inside `src/app/page.tsx`, so no
    other page or the root layout changed.
  - The mock result switches every 4.2 seconds and can also be switched by
    hand. The automatic switch stops when the visitor prefers reduced
    motion.
  - The signal colours are reserved for meaning: green for genuine, red for
    suspicious or cloned, amber for warnings. Category tiles use a neutral
    ink ramp.
  - The session header keeps its logic and only gets the landing palette,
    larger tap targets and visible focus rings.
  - Every existing link is still on the page (`/verify`, `/brand`,
    `/brand/dashboard`, `/regulator`, `/login`, `/signup`), and `/report`
    was added for the report step and the footer.
- What the next piece should know
  - New landing sections belong in `src/components/landing/`. The page only
    composes them and keeps the `Counts` query.
  - The scan mock is labelled as an example and is not connected to the
    verify API.

### Design pass (built, not yet reviewed by the user)
- Files created or changed
  - Created: `DESIGN.md`, `src/components/ui/Icons.tsx`,
    `src/components/ui/LinkRow.tsx`, `src/components/ui/ProgressBar.tsx`,
    `src/components/ui/SectionHeading.tsx`, `src/components/ui/Stat.tsx`.
  - Removed: `src/components/landing/LandingStyles.tsx`.
  - Changed: `package.json`, `package-lock.json` (`@iconify/react`,
    `@iconify-icons/solar`), `src/app/globals.css`, `src/app/layout.tsx`,
    `src/components/SessionHeader.tsx`, `src/components/SessionLinks.tsx`,
    `src/components/ui/Button.tsx`, `src/components/ui/Card.tsx`,
    `src/components/ui/FormField.tsx`, `src/components/ui/PageShell.tsx`,
    `src/components/ui/StatusBadge.tsx`, `src/components/ui/Table.tsx`,
    `src/app/page.tsx`, `src/components/landing/Audience.tsx`,
    `src/components/landing/Categories.tsx`, `src/components/landing/Hero.tsx`,
    `src/components/landing/HeroVerifyForm.tsx`,
    `src/components/landing/HowItWorks.tsx`,
    `src/components/landing/LandingFooter.tsx`,
    `src/components/landing/LimitsStrip.tsx`,
    `src/components/landing/ScanResultMock.tsx`,
    `src/components/landing/TrustStats.tsx`,
    `src/components/landing/WhatWeCatch.tsx`, `src/app/verify/page.tsx`,
    `src/app/verify/verify-form.tsx`, `src/app/login/page.tsx`,
    `src/app/login/login-form.tsx`, `src/app/signup/page.tsx`,
    `src/app/signup/signup-form.tsx`, `src/app/report/page.tsx`,
    `src/app/report/report-form.tsx`, `src/app/brand/page.tsx`,
    `src/app/brand/batch-form.tsx`, `src/app/brand/batches/[id]/page.tsx`,
    `src/app/brand/batches/[id]/sheet/page.tsx`,
    `src/app/brand/batches/[id]/sheet/print-button.tsx`,
    `src/app/brand/dashboard/page.tsx`, `src/app/regulator/page.tsx`,
    `src/app/demo/page.tsx`, `src/app/demo/demo-form.tsx`, `README.md`.
- What it does
  - Unifies the entire FakeCheck application under a calm, hairline-bordered
    design system documented in `DESIGN.md`: warm paper background (`#F6F5F1`),
    ink (`#141613`), muted (`#ECEAE3`), muted-text (`#6A6D66`), hairline
    border (`#DDDAD1`), moss (`#6B8E3D`), amber (`#B7791F`), and terracotta
    (`#B5472F`).
  - Loads Inter (weights 200, 300, 400, 500, 600) via `next/font/google` in
    `src/app/layout.tsx` and exposes it as `--font-sans` in Tailwind
    `@theme inline`, removing all other font imports; product codes use the
    system monospace stack.
  - Restyles shared UI primitives, the dark hero & CSS-only cycling mock card,
    `/verify` (`aria-live="polite"` verdict card), centered `/login`, `/signup`,
    and `/report` cards, `/brand`, batch detail, `/brand/dashboard` (with
    weight-200 numerals and 4px outcome progress bars), `/regulator` (pill
    filters and hotspot bars), `/demo`, and `/brand/batches/[id]/sheet`
    on-screen chrome (preserving pure white/black print styles).
- Decisions made
  - Icons use offline bundled `@iconify/react` + `@iconify-icons/solar`
    Linear icons wrapped in `src/components/ui/Icons.tsx` so there are zero
    runtime icon network requests.
  - Wrapped `BrandContent` inside `<Suspense>` in `src/app/brand/page.tsx`
    so `connection()` is not called outside `Suspense`.

## Roadmap
1 Setup and database. 2 Brand side (create batch, generate codes,
download). 3 Verify page and scan API. 4 Clone detection. 5 Dashboards
(brand and regulator). 6 Roles, login, and report-a-fake. 7 Brand signup.
8 Product categories. 9 Landing page design.
Then tests and deployment.
