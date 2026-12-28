# Bloom & Grace

Build a bouquet that feels like you.

An online flower shop built as a portfolio project: Java 21 and Spring Boot on the
server, React and TypeScript in the browser. No flowers are sold or delivered.

In progress. Shopping works end to end: accounts, catalog, a 3D bouquet studio, cart, wishlist,
checkout, order tracking, a test payment and admin pages.

Payment is **test mode only**. No money moves and no card details are collected.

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

## Test

```sh
cd backend && ./mvnw verify          # PostgreSQL tests are skipped without Docker
cd frontend && npm run build && npm test
```
