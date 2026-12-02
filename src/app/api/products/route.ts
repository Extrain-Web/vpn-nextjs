import { route } from "@/lib/server/http";
import { listCategories, listPublicProducts } from "@/lib/server/catalog";

export const GET = route(async () => ({
  products: listPublicProducts(),
  categories: listCategories().map((c) => c.name),
}));
