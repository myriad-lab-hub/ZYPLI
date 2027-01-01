# ZYPLI

A private one-page URL shortener to shorten, edit and delete links. Next.js + Postgres.

Each user signs in and sees only their own links. There is no public sign-up. Opening a short link needs no login.

## Users

Put the database connection string in `.env.local` (see `.env.example`), then:

    npm install
    npm run user add alice       # prints a generated password
    npm run user reset alice     # new password, signs them out everywhere
    npm run user remove alice    # their short links keep working
    npm run user list

The first command also creates the database tables. Needs Node 22.18 or newer.

## Run locally

    npm run dev

## Test

    TEST_DATABASE_URL=postgres://... npm test    # drops every table

## Deploy (GitHub + Vercel only)

1. At vercel.com/new, sign in with GitHub and import this repository. Click Deploy.
2. In the project, open Storage, create a Neon (Postgres) database and connect it to the project.
3. Redeploy from the Deployments tab, so the app picks up the database connection.
4. Copy the database's connection string from its Storage page into `.env.local` on your computer as `DATABASE_URL=...`.
5. Run `npm run user add <name>`, then sign in at your Vercel address.
