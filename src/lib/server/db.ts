import "server-only";
import { MongoClient, type Collection, type Db, type Document } from "mongodb";
import { seedDatabase } from "./seed";

/**
 * MongoDB database. Set MONGODB_URI (and optionally MONGODB_DB, default "nexvpn").
 *
 * Documents keep the same field names the app used before (snake_case, numeric/string `id`),
 * so every read maps to the same API shape. Mongo's own `_id` is never exposed.
 */

type GlobalWithDb = typeof globalThis & {
  __nexvpnMongoClient?: Promise<MongoClient>;
  __nexvpnMongoDb?: Promise<Db>;
};

const g = globalThis as GlobalWithDb;

function getClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI environment variable is not set");
  if (!g.__nexvpnMongoClient) {
    g.__nexvpnMongoClient = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10_000 })
      .connect()
      .catch((err) => {
        g.__nexvpnMongoClient = undefined;
        throw err;
      });
  }
  return g.__nexvpnMongoClient;
}

export function databaseName(): string {
  return process.env.MONGODB_DB || "nexvpn";
}

/** Returns the database, creating indexes and seeding the store on first use. */
export function getDb(): Promise<Db> {
  if (!g.__nexvpnMongoDb) {
    g.__nexvpnMongoDb = (async () => {
      const client = await getClient();
      const db = client.db(databaseName());
      await ensureIndexes(db);
      await seedDatabase(db);
      return db;
    })().catch((err) => {
      g.__nexvpnMongoDb = undefined;
      throw err;
    });
  }
  return g.__nexvpnMongoDb;
}

export async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection("users").createIndex({ id: 1 }, { unique: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ id: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ user_id: 1 }),
    db.collection("categories").createIndex({ id: 1 }, { unique: true }),
    db.collection("categories").createIndex({ name: 1 }, { unique: true }),
    db.collection("products").createIndex({ id: 1 }, { unique: true }),
    db.collection("products").createIndex({ category: 1 }),
    db.collection("orders").createIndex({ id: 1 }, { unique: true }),
    db.collection("orders").createIndex({ user_id: 1 }),
    db.collection("orders").createIndex({ created_at: -1 }),
    db.collection("stock_items").createIndex({ id: 1 }, { unique: true }),
    db.collection("stock_items").createIndex({ product_id: 1, status: 1, id: 1 }),
    db.collection("stock_items").createIndex({ order_id: 1 }),
    db.collection("deposits").createIndex({ id: 1 }, { unique: true }),
    db.collection("deposits").createIndex({ user_id: 1 }),
    db.collection("wallet_transactions").createIndex({ id: 1 }, { unique: true }),
    db.collection("wallet_transactions").createIndex({ user_id: 1 }),
    db.collection("inquiries").createIndex({ id: 1 }, { unique: true }),
    db.collection("inquiries").createIndex({ user_id: 1 }),
    db.collection("hero_slides").createIndex({ id: 1 }, { unique: true }),
    db.collection("settings").createIndex({ key: 1 }, { unique: true }),
    db.collection("uploads").createIndex({ name: 1 }, { unique: true }),
  ]);
}

/** Typed collection handle. */
export async function col<T extends Document = Document>(name: string): Promise<Collection<T>> {
  return (await getDb()).collection<T>(name);
}

/** Projection that hides Mongo's internal `_id`. */
export const NO_ID = { projection: { _id: 0 } } as const;

/**
 * Auto-increment ids (what SQLite's INTEGER PRIMARY KEY AUTOINCREMENT gave us).
 * Reserves `count` ids and returns the first one.
 */
export async function nextId(name: string, count = 1, db?: Db): Promise<number> {
  const database = db ?? (await getDb());
  const res = await database
    .collection<{ _id: string; seq: number }>("counters")
    .findOneAndUpdate({ _id: name }, { $inc: { seq: count } }, { upsert: true, returnDocument: "after" });
  return (res?.seq ?? count) - count + 1;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function isDuplicateKey(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;
}
