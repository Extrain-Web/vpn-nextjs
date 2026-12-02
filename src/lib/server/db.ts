import "server-only";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { seedDatabase } from "./seed";
import { migrateRemoveEmoji } from "./migrations";

/**
 * Local SQLite database (Node.js built-in `node:sqlite`, no external server needed).
 * The database file lives in `<project>/data/nexvpn.db` (override with DATA_DIR).
 */
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "nexvpn.db");

const SCHEMA_VERSION = 4;

type GlobalWithDb = typeof globalThis & {
  __nexvpnDb?: DatabaseSync;
  __nexvpnTxDepth?: number;
};

const g = globalThis as GlobalWithDb;

export function getDb(): DatabaseSync {
  if (g.__nexvpnDb) return g.__nexvpnDb;

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    PRAGMA synchronous = NORMAL;
  `);
  migrate(db);
  seedDatabase(db);
  g.__nexvpnDb = db;
  return db;
}

function migrate(db: DatabaseSync) {
  const readVersion = () =>
    Number((db.prepare("PRAGMA user_version").get() as { user_version: number })?.user_version ?? 0);
  if (readVersion() >= SCHEMA_VERSION) return;

  db.exec("BEGIN IMMEDIATE");
  // Re-check under the write lock (another process may have migrated meanwhile).
  const version = readVersion();
  if (version >= SCHEMA_VERSION) {
    db.exec("COMMIT");
    return;
  }
  try {
    if (version < 1) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE COLLATE NOCASE,
          phone TEXT NOT NULL DEFAULT '',
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
          status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','banned')),
          balance_ngn INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          last_login_at TEXT
        );

        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          user_agent TEXT NOT NULL DEFAULT ''
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          brand TEXT NOT NULL,
          brand_logo_text TEXT NOT NULL,
          brand_color TEXT NOT NULL,
          brand_logo_url TEXT NOT NULL DEFAULT '',
          price_ngn INTEGER NOT NULL,
          price_usd REAL NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          rules TEXT NOT NULL DEFAULT '[]',
          is_popular INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          sort_order INTEGER NOT NULL DEFAULT 0,
          deleted_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          customer_email TEXT NOT NULL,
          customer_contact TEXT NOT NULL DEFAULT '',
          product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
          product_name TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          unit_price_ngn INTEGER NOT NULL,
          total_ngn INTEGER NOT NULL,
          total_usd REAL NOT NULL,
          payment_method TEXT NOT NULL DEFAULT 'Wallet',
          status TEXT NOT NULL DEFAULT 'Delivered'
            CHECK (status IN ('Delivered','Processing','Replaced','Refunded')),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
        CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

        CREATE TABLE IF NOT EXISTS stock_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          content TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'available'
            CHECK (status IN ('available','sold','replaced')),
          order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
          created_at TEXT NOT NULL,
          sold_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_stock_product_status ON stock_items(product_id, status);
        CREATE INDEX IF NOT EXISTS idx_stock_order ON stock_items(order_id);

        CREATE TABLE IF NOT EXISTS deposits (
          id TEXT PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          customer_email TEXT NOT NULL,
          method TEXT NOT NULL
            CHECK (method IN ('USDT (TRC-20)','Bitcoin (BTC)','Direct Bank Transfer')),
          amount_ngn INTEGER NOT NULL,
          amount_usd REAL NOT NULL,
          tx_hash TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Approved','Rejected')),
          admin_note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          reviewed_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_deposits_user ON deposits(user_id);

        CREATE TABLE IF NOT EXISTS wallet_transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type TEXT NOT NULL CHECK (type IN ('deposit','purchase','refund','adjustment','demo')),
          amount_ngn INTEGER NOT NULL,
          balance_after INTEGER NOT NULL,
          reference TEXT NOT NULL DEFAULT '',
          note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_wallet_tx_user ON wallet_transactions(user_id);

        CREATE TABLE IF NOT EXISTS inquiries (
          id TEXT PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          source TEXT NOT NULL DEFAULT 'contact' CHECK (source IN ('contact','support')),
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          handle TEXT NOT NULL DEFAULT '',
          order_id TEXT NOT NULL DEFAULT '',
          subject TEXT NOT NULL,
          message TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Unread' CHECK (status IN ('Unread','In Review','Resolved')),
          admin_reply TEXT NOT NULL DEFAULT '',
          replied_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_inquiries_user ON inquiries(user_id);

        CREATE TABLE IF NOT EXISTS hero_slides (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          badge_text TEXT NOT NULL,
          badge_icon TEXT NOT NULL DEFAULT 'zap',
          title TEXT NOT NULL,
          highlight_text TEXT NOT NULL,
          description TEXT NOT NULL,
          primary_btn_text TEXT NOT NULL DEFAULT '',
          primary_btn_href TEXT NOT NULL DEFAULT '',
          secondary_btn_text TEXT NOT NULL DEFAULT '',
          secondary_btn_href TEXT NOT NULL DEFAULT '',
          image_url TEXT NOT NULL,
          stats TEXT NOT NULL DEFAULT '[]',
          is_active INTEGER NOT NULL DEFAULT 1,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
    }
    if (version < 2) {
      migrateRemoveEmoji(db);
    }
    if (version < 3) {
      // Internal note admins can keep on an order
      db.exec("ALTER TABLE orders ADD COLUMN admin_note TEXT NOT NULL DEFAULT ''");
    }
    if (version < 4) {
      // Brand logo custom image URL
      db.exec("ALTER TABLE products ADD COLUMN brand_logo_url TEXT NOT NULL DEFAULT ''");
    }
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/** Runs `fn` inside a transaction (nested calls use savepoints). */
export function tx<T>(fn: () => T): T {
  const db = getDb();
  const depth = g.__nexvpnTxDepth ?? 0;
  const savepoint = `sp_${depth}`;
  db.exec(depth === 0 ? "BEGIN IMMEDIATE" : `SAVEPOINT ${savepoint}`);
  g.__nexvpnTxDepth = depth + 1;
  try {
    const result = fn();
    db.exec(depth === 0 ? "COMMIT" : `RELEASE ${savepoint}`);
    return result;
  } catch (err) {
    db.exec(depth === 0 ? "ROLLBACK" : `ROLLBACK TO ${savepoint}`);
    if (depth > 0) db.exec(`RELEASE ${savepoint}`);
    throw err;
  } finally {
    g.__nexvpnTxDepth = depth;
  }
}

type Row = Record<string, unknown>;

export function one<T = Row>(sql: string, ...params: SQLInputValue[]): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

export function all<T = Row>(sql: string, ...params: SQLInputValue[]): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

export function run(sql: string, ...params: SQLInputValue[]) {
  return getDb().prepare(sql).run(...params);
}

export function nowIso(): string {
  return new Date().toISOString();
}
