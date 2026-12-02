# Vpn Zone Hub (vpnzonehub.shop) — Next.js 16 + MongoDB backend

A complete digital-account store (VPN accounts, proxies, social/texting accounts) with
instant auto-delivery, a customer wallet, and a full admin CMS. Everything is dynamic and
stored in **MongoDB** (works with MongoDB Atlas, so it can be deployed to Vercel or any host).

## Requirements

- **Node.js 22.13+ (Node 24 recommended)**
- npm
- A MongoDB database (MongoDB Atlas free tier is enough)

## Getting started

```bash
npm install
cp .env.example .env.local   # then put your MONGODB_URI in .env.local
npm run dev
```

Open http://localhost:3000. On the first request the database is seeded with the catalog,
hero banners, page content, site settings, an admin account and a demo customer. Login
details for both accounts are in [`.env.example`](.env.example) — **change the admin
password** (Dashboard → Account Settings) before going live.

Production:

```bash
npm run build
npm start
```

On Vercel, add `MONGODB_URI` (and optionally `MONGODB_DB`) under Project → Settings →
Environment Variables.

To start over from the factory data, drop the MongoDB database (`MONGODB_DB`, default `nexvpn`).

## Moving an existing SQLite store to MongoDB

Earlier versions kept everything in `data/nexvpn.db` and `data/uploads`. To copy all of it
(users, passwords, wallets, orders, stock, deposits, tickets, banners, settings and uploaded
images — with the same ids) into MongoDB:

```bash
node --env-file=.env.local scripts/migrate-sqlite-to-mongo.mjs
```

It refuses to touch a MongoDB database that already has data; add `--force` to replace it.

## What is dynamic

| Area | Admin page | Notes |
| --- | --- | --- |
| Hero banners | `/admin/hero` | Add, edit, reorder, hide, delete slides; upload images |
| Products & stock | `/admin/products` | CRUD, categories, inventory of credentials (bulk upload), visibility |
| Orders | `/admin/orders` | Inspect, warranty replacement from stock, refund to wallet |
| Wallet deposits | `/admin/deposits` | Approve (credits wallet) / reject with note |
| Inquiries & tickets | `/admin/queries` | Contact form + dashboard tickets, reply, resolve, delete |
| Customers | `/admin/users` | Adjust balance, reset password, make admin, suspend |
| Pages & content | `/admin/content` | Home feature cards, How-it-works, FAQ, About page, footer |
| Website settings | `/admin/settings` | Brand/logo, announcement bar, WhatsApp/Telegram/email, currency rate, warranty, deposit wallets & bank |

How delivery works: each product's stock is its list of unsold credential lines. A wallet
purchase atomically reserves the lines, deducts the balance and shows the credentials
instantly (also saved in *My Orders*).

## Project structure

- `src/lib/server/` — database (`db.ts`, `seed.ts`), auth/sessions, and one service per domain
- `src/app/api/` — JSON route handlers (`/api/auth`, `/api/account`, `/api/admin`, public)
- `src/app/uploads/[name]` — serves images uploaded from the admin panel (stored in MongoDB)
- `scripts/migrate-sqlite-to-mongo.mjs` — one-time copy of an old SQLite store into MongoDB
- `src/proxy.ts` — redirects signed-out visitors away from `/dashboard` and `/admin`
- `src/context/` — client providers for site settings, the signed-in user and currency

Security: passwords are hashed with scrypt, sessions are random tokens stored hashed in the
database (httpOnly cookies), every admin/account API checks the session and role on the
server, cross-site mutations are blocked, and login/register/contact are rate-limited.
