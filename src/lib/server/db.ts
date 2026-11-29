import { MongoClient, Db } from "mongodb";
import { seedDatabase } from "./seed";

const globalForMongo = globalThis as unknown as {
  _mongoClient?: Promise<MongoClient>;
  _mongoReady?: Promise<Db>;
};

function getClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set");
  }
  if (!globalForMongo._mongoClient) {
    globalForMongo._mongoClient = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    })
      .connect()
      .catch((err) => {
        globalForMongo._mongoClient = undefined;
        throw err;
      });
  }
  return globalForMongo._mongoClient;
}

/** Returns the database, creating indexes and seeding defaults on first use. */
export function getDb(): Promise<Db> {
  if (!globalForMongo._mongoReady) {
    globalForMongo._mongoReady = (async () => {
      const client = await getClient();
      const db = client.db(process.env.MONGODB_DB || "vpnstore");
      await seedDatabase(db);
      return db;
    })().catch((err) => {
      globalForMongo._mongoReady = undefined;
      throw err;
    });
  }
  return globalForMongo._mongoReady;
}
