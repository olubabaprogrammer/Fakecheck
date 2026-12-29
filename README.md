# FakeCheck

**Check whether a product is genuine before you buy it.**

Counterfeit medicine, food and drinks often carry a copied code, so a code that
simply "exists" proves very little. FakeCheck gives every pack its own code and
then watches how that code is scanned. When one code turns up on several phones
or in two states within an hour, it is probably a clone.

Built for the Nigerian market, with three kinds of user: buyers, brands and
regulators.

![FakeCheck landing page](docs/screenshots/landing.png)

## What it does

- **Buyers** scan a QR code or type it in, with no account. They get a clear
  answer (genuine, suspicious or not found) and can report a fake.
- **Brands** sign up, create product batches, download the codes as CSV or
  print them as a QR sheet, and follow scans and warnings per batch.
- **Regulators** approve or reject brands, and see clones and reports across
  all brands by state and by product category.

| A cloned code | Brand analytics |
| --- | --- |
| ![Suspicious verification result](docs/screenshots/verify.png) | ![Brand analytics page](docs/screenshots/analytics.png) |

![Regulator view with brand approvals and hotspots](docs/screenshots/regulator.png)

<sub>The screenshots use made-up demo data.</sub>

## How clone detection works

Every scan is judged together with the earlier scans of the same code:

| What happens | Result |
| --- | --- |
| First scan of a code | Genuine |
| The same phone scans it again | Genuine |
| A second phone scans it | Suspicious |
| A third phone scans it | The code is burned: it stays suspicious for everybody |
| Two states within one hour | Suspicious |
| First scan outside the expected state | Genuine, with a note and a low priority flag |
| Many tries of unknown codes within one hour | Not found, and the spike is flagged |

The rules are one pure function,
[`evaluateScan()`](src/lib/detection.ts), with its thresholds in one place.

## Engineering notes

- **Simultaneous scans.** Two people scanning a clone at the same moment could
  both be told it was genuine. The code's row is now locked while a scan is
  judged, and a test runs scans at the same time to prove it.
- **Access checks close to the data.** The proxy only redirects early. Every
  page, server action and route handler checks the role again in the database.
- **Attempt limits.** Verifying, signing in and signing up are limited per
  network address, because a script can throw its cookies away.
- **Accessible by default.** Verdicts never rely on colour alone, pages work
  from 360px wide, and animation respects reduced motion settings.

## Built with

Next.js 16 (App Router, server actions), React 19, TypeScript, Tailwind CSS 4,
Prisma 7 and PostgreSQL. Sign-in uses signed, http-only session cookies (`jose`)
and `bcryptjs`. The landing page is animated with GSAP and Lenis.

## Run it yourself

You need Node.js 20.9 or newer and an empty PostgreSQL database.

```bash
git clone https://github.com/olubabaprogrammer/Fakecheck.git
cd Fakecheck
cp .env.example .env        # set DATABASE_URL before you continue
npm install
npx prisma migrate deploy
npx prisma db seed          # demo products and two demo logins
npm run dev
```

Open http://localhost:3000. The seed prints the demo logins: one brand and one
regulator. Signed in as the brand, open `/demo` to simulate scans from different
phones and watch a code get burned.

The demo logins are for local use only. Remove them, and set `SESSION_SECRET`
and `NEXT_PUBLIC_APP_URL`, before putting the app online.

## Tests

```bash
npm test
```

This covers the detection rules and the attempt limits. The tests for
simultaneous scans also need `TEST_DATABASE_URL`, pointing at a local PostgreSQL
with the migrations applied. Without it they are skipped.

## Known limits

- If a clone is scanned before the real pack, the clone looks genuine first. The
  second scan is what exposes it.
- A phone is recognised by a cookie, so clearing cookies looks like a new phone.
- Attempt limits are kept in memory, so they are not shared between servers.
- A genuine result says the code's history looks right. It does not say that the
  contents of the pack are safe.

## More

[Working notes](docs/NOTES.md) hold the data model, every route and the build
log. [DESIGN.md](DESIGN.md) describes the original light design system; the app
has since moved to a dark theme.
