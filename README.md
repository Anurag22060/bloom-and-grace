# Bloom & Grace

Build a bouquet that feels like you.

An online flower shop built as a portfolio project: Java 21 and Spring Boot on the
server, React and TypeScript in the browser. No flowers are sold or delivered.

In progress. Shopping works end to end: accounts, catalog, cart, wishlist, checkout, order tracking
and a test payment. The bouquet studio and the admin pages are still to come.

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

## Test

```sh
cd backend && ./mvnw verify          # PostgreSQL tests are skipped without Docker
cd frontend && npm run build && npm test
```
