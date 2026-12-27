# Bloom & Grace

Build a bouquet that feels like you.

An online flower shop built as a portfolio project: Java 21 and Spring Boot on the
server, React and TypeScript in the browser. No flowers are sold or delivered.

In progress. Sign-up and sign-in work; the catalog is next.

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
