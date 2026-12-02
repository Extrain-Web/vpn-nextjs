import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { createProduct, listAllProducts, listCategories } from "@/lib/server/catalog";

export const GET = route(async () => {
  await requireAdmin();
  return { products: await listAllProducts(), categories: await listCategories() };
});

export const POST = route(async (req) => {
  await requireAdmin();
  const body = await readJson(req);
  return { product: await createProduct(body) };
});
