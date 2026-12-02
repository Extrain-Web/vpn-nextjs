# NexVPN Store — Next.js 16 + local SQLite backend

A complete digital-account store (VPN accounts, proxies, social/texting accounts) with
instant auto-delivery, a customer wallet, and a full admin CMS. Everything is dynamic and
stored in a **local SQLite database** — no external database server is required.

## Requirements

- **Node.js 22.13+ (Node 24 recommended)** — the app uses Node's built-in `node:sqlite`.
- npm

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. On the first request the database is created in `data/nexvpn.db`
and seeded with the catalog, hero banners, page content, site settings, an admin account and
a demo customer. Login details for both accounts are in [`.env.example`](.env.example) —
**change the admin password** (Dashboard → Account Settings) before going live.

Production:

```bash
npm run build
npm start
```

To start over from the factory data, stop the server and delete the `data/` folder.
Back up `data/` to back up the whole store (database + uploaded images).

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
- `src/app/uploads/[name]` — serves images uploaded from the admin panel (`data/uploads`)
- `src/proxy.ts` — redirects signed-out visitors away from `/dashboard` and `/admin`
- `src/context/` — client providers for site settings, the signed-in user and currency

Security: passwords are hashed with scrypt, sessions are random tokens stored hashed in the
database (httpOnly cookies), every admin/account API checks the session and role on the
server, cross-site mutations are blocked, and login/register/contact are rate-limited.
