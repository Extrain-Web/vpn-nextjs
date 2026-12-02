#!/usr/bin/env node
/**
 * Copies the whole store from the old local SQLite database (data/nexvpn.db + data/uploads)
 * into MongoDB, keeping every id, so nothing changes for customers or admins.
 *
 * Usage (from the project folder):
 *   node --env-file=.env.local scripts/migrate-sqlite-to-mongo.mjs          # refuses if MongoDB already has data
 *   node --env-file=.env.local scripts/migrate-sqlite-to-mongo.mjs --force  # replaces the store data in MongoDB
 *
 * Env: MONGODB_URI (required), MONGODB_DB (default "nexvpn"), DATA_DIR (default ./data)
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { MongoClient, Binary } from "mongodb";

const TABLES = [
  "users",
  "sessions",
  "categories",
  "products",
  "orders",
  "stock_items",
  "deposits",
  "wallet_transactions",
  "inquiries",
  "hero_slides",
  "settings",
];
/** Tables whose integer ids were auto-increment in SQLite → MongoDB counters. */
const COUNTERS = ["users", "categories", "stock_items", "wallet_transactions", "hero_slides"];
const UPLOAD_TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", avif: "image/avif" };
const SAFE_NAME = /^[a-z0-9_-]+\.(png|jpg|jpeg|webp|gif|avif)$/i;

const force = process.argv.includes("--force");
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set. Put it in .env.local and run with --env-file=.env.local");
  process.exit(1);
}
const dbName = process.env.MONGODB_DB || "nexvpn";
const dataDir = path.resolve(process.env.DATA_DIR || "data");
const dbFile = path.join(dataDir, "nexvpn.db");
const uploadsDir = path.join(dataDir, "uploads");
if (!fs.existsSync(dbFile)) {
  console.error(`SQLite database not found: ${dbFile}`);
  process.exit(1);
}

const sqlite = new DatabaseSync(dbFile, { readOnly: true });
const client = await new MongoClient(uri, { serverSelectionTimeoutMS: 15_000 }).connect();
const mongo = client.db(dbName);

try {
  const existing = {};
  for (const name of [...TABLES, "uploads"]) {
    const n = await mongo.collection(name).estimatedDocumentCount();
    if (n) existing[name] = n;
  }
  if (Object.keys(existing).length && !force) {
    console.error(`MongoDB database "${dbName}" already has data:`, existing);
    console.error("Nothing was changed. Re-run with --force to replace it with the SQLite data.");
    process.exitCode = 1;
  } else {
    for (const name of [...TABLES, "uploads", "counters"]) await mongo.collection(name).deleteMany({});

    const report = [];
    for (const table of TABLES) {
      const rows = sqlite.prepare(`SELECT * FROM ${table}`).all().map((r) => ({ ...r }));
      if (rows.length) await mongo.collection(table).insertMany(rows, { ordered: true });
      report.push([table, rows.length, await mongo.collection(table).countDocuments()]);
    }

    for (const name of COUNTERS) {
      const max = sqlite.prepare(`SELECT COALESCE(MAX(id), 0) AS m FROM ${name}`).get().m;
      await mongo.collection("counters").updateOne({ _id: name }, { $set: { seq: Number(max) } }, { upsert: true });
    }

    let files = 0;
    if (fs.existsSync(uploadsDir)) {
      for (const file of fs.readdirSync(uploadsDir)) {
        if (!SAFE_NAME.test(file)) continue;
        const full = path.join(uploadsDir, file);
        const data = fs.readFileSync(full);
        const ext = file.split(".").pop().toLowerCase();
        await mongo.collection("uploads").insertOne({
          name: file,
          type: UPLOAD_TYPES[ext],
          size: data.length,
          data: new Binary(data),
          created_at: fs.statSync(full).mtime.toISOString(),
        });
        files++;
      }
    }
    report.push(["uploads (images)", files, await mongo.collection("uploads").countDocuments()]);

    console.log(`\nCopied into MongoDB database "${dbName}":\n`);
    console.log("table".padEnd(22), "sqlite".padStart(7), "mongodb".padStart(8));
    let ok = true;
    for (const [t, a, b] of report) {
      console.log(t.padEnd(22), String(a).padStart(7), String(b).padStart(8), a === b ? "" : "  <-- MISMATCH");
      if (a !== b) ok = false;
    }
    console.log(ok ? "\nAll data copied. Start the app with `npm run dev`." : "\nSome counts do not match!");
    if (!ok) process.exitCode = 1;
  }
} finally {
  sqlite.close();
  await client.close();
}
