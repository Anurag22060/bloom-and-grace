# Bloom & Grace

Build a bouquet that feels like you.

An online flower shop built as a portfolio project: Java 21 and Spring Boot on the
server, React and TypeScript in the browser. No flowers are sold or delivered.

![Home page with a 3D bouquet](docs/screenshots/home.jpg)

| Bouquet Studio | Shop |
| --- | --- |
| ![Bouquet Studio](docs/screenshots/studio.jpg) | ![Shop with filters](docs/screenshots/shop.jpg) |

| Admin | Phone | Phone |
| --- | --- | --- |
| ![Admin product list](docs/screenshots/admin.jpg) | ![Home page on a phone](docs/screenshots/mobile-home.jpg) | ![Product page on a phone](docs/screenshots/mobile-product.jpg) |

Photographs in the screenshots are credited in [CREDITS.md](CREDITS.md).

## What it does

- Browse a catalog with search, filters, sorting and pages.
- Build your own bouquet in a 3D studio; the server calculates the price.
- Keep a cart as a guest, and have it merged into your account when you sign in.
- Save a wishlist, check out with a delivery date and time slot, and track the order.
- Manage orders, products, categories and stem stock as an administrator.

Payment is **test mode only**. No money moves and no card details are collected.

## Architecture

```
Browser ──> Vercel (static React site)
              │  /api/* is rewritten, so the browser sees one origin
              ▼
            Render (Spring Boot in Docker) ──> Neon (PostgreSQL)
```

The server is a modular monolith, one package per feature under
`dev.anurag.bloomandgrace`: `auth`, `catalog`, `bouquet`, `cart`, `wishlist`, `order`,
`payment`, `admin` and `common`. The database schema is managed by Flyway.

| Layer | Built with |
| --- | --- |
| Server | Java 21, Spring Boot 4.1, Spring Security, JPA, Flyway, springdoc |
| Site | React, TypeScript, Vite, Tailwind CSS, React Three Fiber, Framer Motion |
| Tests | JUnit 5, Testcontainers, Vitest, Testing Library |

API reference: `/swagger-ui.html` on the server.

### Decisions worth a look

- **Prices** are calculated on the server and stored in whole paise.
- **No overselling.** Stock changes only through conditional updates, taken in a fixed
  order inside the order transaction.
- **Safe retries.** Placing an order needs an `Idempotency-Key`, unique per user.
- **Sessions.** The access token lives 15 minutes and is held in memory. The refresh
  token is an HttpOnly cookie, stored hashed and rotated; reusing one ends the whole
  session family.
- **Privacy.** Another user's order is answered with "not found".
- **Errors** use one format, Problem Details.

## Saved catalog

While the free server is waking up, the site shows a saved copy of the catalog from
`frontend/public/catalog-snapshot.json`. A test fails if it no longer matches the seed
data. To rewrite it:

```sh
cd backend && ./mvnw verify -Dsnapshot.write=true
```

Photo sources and licences are listed in [CREDITS.md](CREDITS.md).

## Run locally

Needs Java 21 and Node 22.

```sh
# API on http://localhost:8080, with an in-memory database
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=local

# Site on http://localhost:5173
cd frontend
npm install
npm run dev
```

If port 8080 is taken, set `PORT` for the API and `API_PROXY_TARGET` for the site.

## Admin

There is no built-in admin account or shared password. Set both of these before
starting the API, and the account is created on startup:

| Variable | Value |
| --- | --- |
| `APP_ADMIN_EMAIL` | your own address |
| `APP_ADMIN_PASSWORD` | a private password of at least 12 characters |

Sign in with it and open **Admin** to manage orders, products, categories and the
Bouquet Studio stems.

- Stock is changed by adding or removing an amount, so a sale made while you are
  editing is not overwritten.
- Products are hidden rather than deleted, because past orders refer to them.
- A new product can reuse the photograph, and its credit, of an existing one. There is
  no image upload.
- The saved copy of the catalog shown while the server wakes up does not include
  changes made in admin.

## Google sign-in (optional)

The button appears on the sign-in pages only when a client ID is set.

1. In the [Google Cloud Console](https://console.cloud.google.com/), create a project
   and set up the OAuth consent screen.
2. Create an **OAuth client ID** of type **Web application**.
3. Under **Authorised JavaScript origins**, add your site's address, such as your
   Vercel URL. For local runs, add `http://localhost` and `http://localhost:5173`.
4. Set `GOOGLE_CLIENT_ID` to the client ID before starting the API. No client secret
   is needed.

The server checks Google's signature, the issuer, the client ID and that the email is
verified. If a password account already uses that email, Google sign-in is refused:
sign-up does not verify addresses, so the two are not joined.

## Accessibility and performance

Measured on a local production build, not on the deployed hosts, so live numbers will
differ. The test machine was short of memory and had no graphics acceleration for the
test browser, and the pages with 3D varied a lot between runs.

| Lighthouse, performance | Desktop | Mobile |
| --- | --- | --- |
| Home | 74 to 100 | 81 |
| Shop | 100 | 97 |
| Product | 100 | 97 |
| Bouquet Studio | 92 | 71 to 74 |

Lighthouse accessibility was 100 on those pages, and an automated axe scan of the shop,
account, checkout and admin pages at desktop and phone widths reported no violations.
Automated checks do not replace testing with a screen reader, which has not been done.

## Deploy

The free tiers of Neon, Render and Vercel are enough.

1. **Database (Neon).** Create a project. From the direct (not pooled) connection
   details, note the host, database, user and password.
2. **Server (Render).** Create a new Blueprint from this repository; `render.yaml`
   describes the service. Enter:

   | Variable | Value |
   | --- | --- |
   | `DB_URL` | `jdbc:postgresql://HOST/DATABASE?sslmode=require` |
   | `DB_USERNAME`, `DB_PASSWORD` | from Neon |
   | `APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD` | your own, password 12 characters or more |

   `JWT_SECRET` is generated by Render.
3. **Point the site at the server.** In `frontend/vercel.json`, replace
   `YOUR-RENDER-SERVICE.invalid` with the host Render gave you, then commit. The
   placeholder cannot resolve, so the site never sends sign-ins to someone else's server.
4. **Site (Vercel).** Import the repository and set the root directory to `frontend`.
5. **Rate limits behind the proxies.** Until this is set, all visitors share one
   per-address limit. On Render, set
   `LOGGING_LEVEL_DEV_ANURAG_BLOOMANDGRACE_AUTH=DEBUG`, sign in once through the
   site from a normal browser, and find `X-Forwarded-For entries: N` in the logs. Set
   `TRUSTED_PROXY_COUNT` to `N` and remove the logging variable.

## Known limits

- The free server sleeps when idle, so the first request can take up to a minute.
  Browsing works from the saved catalog meanwhile; signing in and ordering wait.
- Payment is simulated. Nothing is charged, sold or delivered.
- No email: there is no address verification, password reset or order mail.
- Rate limits are counted in memory, so they reset on restart and assume one server.
- If `TRUSTED_PROXY_COUNT` is above 1, a caller who goes straight to the server's own
  address can forge the address used for per-address limits. The per-account sign-in
  limit still applies.
- Someone who registered with a password cannot also use Google with that email.
- Products have no image upload; a new one reuses an existing photograph.
- Admin changes do not appear in the saved catalog.
- The 3D Bouquet Studio is the heaviest page, especially on phones.

## Test

```sh
cd backend && ./mvnw verify          # PostgreSQL tests are skipped without Docker
cd frontend && npm run build && npm test
```
