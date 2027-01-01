# ZYPLI

The Linkly URL shortener.

Shorten, edit and delete links on one page. Next.js + Postgres.

Links belong to the browser that made them (a cookie). There are no accounts.

## Run locally

    npm install
    cp .env.example .env.local        # set DATABASE_URL
    node --env-file=.env.local scripts/setup-db.mjs
    npm run dev

## Test

    TEST_DATABASE_URL=postgres://... npm test    # drops the links table

## Deploy

1. Create a free Postgres database at neon.tech and run the setup script against it.
2. Push this folder to GitHub and import it in Vercel.
3. Add `DATABASE_URL` in the Vercel project settings.
