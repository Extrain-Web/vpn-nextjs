import type { Db } from "mongodb";

export interface InventoryDoc {
  productId: string;
  value: string;
  status: "available" | "sold";
  orderId?: string;
  createdAt: Date;
  soldAt?: Date;
}

/** Atomically takes up to `count` unsold credentials for a product and marks them sold. */
export async function takeCredentials(db: Db, productId: string, count: number, orderId: string): Promise<string[]> {
  const inventory = db.collection<InventoryDoc>("inventory");
  const taken: string[] = [];
  for (let i = 0; i < count; i++) {
    const doc = await inventory.findOneAndUpdate(
      { productId, status: "available" },
      { $set: { status: "sold", orderId, soldAt: new Date() } },
      { sort: { createdAt: 1 } }
    );
    if (!doc) break;
    taken.push(doc.value);
  }
  return taken;
}

export async function availableCounts(db: Db): Promise<Record<string, number>> {
  const rows = await db
    .collection<InventoryDoc>("inventory")
    .aggregate<{ _id: string; n: number }>([
      { $match: { status: "available" } },
      { $group: { _id: "$productId", n: { $sum: 1 } } },
    ])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
}
