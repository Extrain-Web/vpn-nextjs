import type { Db } from "mongodb";
import { productsData } from "@/data/mock-products";
import { DEFAULT_HERO_SLIDES, DEFAULT_SETTINGS } from "@/lib/defaults";
import { hashPassword, verifyPassword } from "./password";

/**
 * Runs once per server process: creates indexes, inserts default content
 * into an empty database, and makes sure the admin account from the
 * ADMIN_EMAIL / ADMIN_PASSWORD env vars exists with that password.
 */
export async function seedDatabase(db: Db) {
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ token: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("products").createIndex({ id: 1 }, { unique: true }),
    db.collection("inventory").createIndex({ productId: 1, status: 1 }),
    db.collection("orders").createIndex({ id: 1 }, { unique: true }),
    db.collection("orders").createIndex({ userId: 1, createdAt: -1 }),
    db.collection("deposits").createIndex({ id: 1 }, { unique: true }),
    db.collection("deposits").createIndex({ userId: 1, createdAt: -1 }),
    db.collection("tickets").createIndex({ id: 1 }, { unique: true }),
  ]);

  const meta = db.collection<{ _id: string; done: boolean }>("meta");
  const seeded = await meta.findOne({ _id: "initial-seed" });
  if (!seeded) {
    if ((await db.collection("products").countDocuments()) === 0) {
      const now = new Date();
      await db.collection("products").insertMany(
        productsData.map((p, i) => ({ ...p, isPopular: !!p.isPopular, sortOrder: i, createdAt: now }))
      );
    }
    await db
      .collection<{ _id: string }>("settings")
      .updateOne({ _id: "site" }, { $setOnInsert: { ...DEFAULT_SETTINGS } }, { upsert: true });
    await db
      .collection<{ _id: string }>("content")
      .updateOne({ _id: "hero" }, { $setOnInsert: { slides: DEFAULT_HERO_SLIDES } }, { upsert: true });
    await meta.updateOne({ _id: "initial-seed" }, { $set: { done: true } }, { upsert: true });
  }

  await ensureAdmin(db);
}

async function ensureAdmin(db: Db) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn("[seed] ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account was created.");
    return;
  }
  const users = db.collection("users");
  const existing = await users.findOne({ email });
  if (!existing) {
    await users.insertOne({
      name: "Store Admin",
      email,
      phone: "",
      role: "admin",
      walletNGN: 0,
      passwordHash: await hashPassword(password),
      createdAt: new Date(),
    });
    return;
  }
  const samePassword = await verifyPassword(password, existing.passwordHash);
  if (existing.role !== "admin" || !samePassword) {
    await users.updateOne(
      { _id: existing._id },
      { $set: { role: "admin", ...(samePassword ? {} : { passwordHash: await hashPassword(password) }) } }
    );
  }
}
