import { getDb } from "@/lib/server/db";
import { requireUser, type UserDoc } from "@/lib/server/auth";
import { HttpError, nextId, num, readJson, route, str } from "@/lib/server/http";
import { takeCredentials } from "@/lib/server/inventory";
import { toOrder } from "@/lib/server/serialize";

// Buy a product with the logged-in user's wallet balance.
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req);
  const productId = str(body.productId, 200);
  const quantity = Math.floor(num(body.quantity));
  if (!productId) throw new HttpError(400, "Missing product.");
  if (!(quantity >= 1 && quantity <= 100)) throw new HttpError(400, "Quantity must be between 1 and 100.");

  const db = await getDb();
  const products = db.collection("products");
  const users = db.collection<UserDoc>("users");

  const product = await products.findOne({ id: productId });
  if (!product) throw new HttpError(404, "This product no longer exists.");

  const totalNGN = Math.round(product.priceNGN * quantity * 100) / 100;
  const totalUSD = Math.round(product.priceUSD * quantity * 100) / 100;

  // 1. Reserve stock.
  const stockRes = await products.updateOne(
    { id: productId, stock: { $gte: quantity } },
    { $inc: { stock: -quantity } }
  );
  if (stockRes.modifiedCount === 0) {
    throw new HttpError(409, `Not enough stock. Only ${product.stock} left.`);
  }

  // 2. Charge the wallet; give the stock back if the balance is too low.
  const charged = await users.findOneAndUpdate(
    { _id: user._id, walletNGN: { $gte: totalNGN } },
    { $inc: { walletNGN: -totalNGN } },
    { returnDocument: "after" }
  );
  if (!charged) {
    await products.updateOne({ id: productId }, { $inc: { stock: quantity } });
    return Response.json(
      { error: "Insufficient wallet balance.", code: "INSUFFICIENT_BALANCE", balanceNGN: user.walletNGN, totalNGN },
      { status: 402 }
    );
  }

  // 3. Deliver credentials from the uploaded pool.
  const orderId = await nextId(db, "ORD");
  const credentials = await takeCredentials(db, productId, quantity, orderId);
  const order = {
    id: orderId,
    userId: user._id,
    customerEmail: user.email,
    customerContact: user.phone || "",
    productId,
    productName: product.name,
    quantity,
    totalNGN,
    totalUSD,
    paymentMethod: "Wallet",
    // If the pool ran short, the admin delivers the rest manually from the Orders page.
    status: credentials.length === quantity ? "Delivered" : "Processing",
    credentials,
    createdAt: new Date(),
  };
  const { insertedId } = await db.collection("orders").insertOne(order);

  return Response.json({ order: toOrder({ ...order, _id: insertedId }), walletNGN: charged.walletNGN });
});
