import "server-only";
import { col, isDuplicateKey, nextId, NO_ID, nowIso } from "./db";
import { BRAND_COLOR_OPTIONS } from "@/lib/defaults";
import { badRequest, bool, conflict, notFound, num, str } from "./http";
import { randomCode } from "./password";
import type { Category, Product, StockItem } from "@/lib/types";

interface ProductDoc {
  id: string;
  name: string;
  category: string;
  brand: string;
  brand_logo_text: string;
  brand_color: string;
  brand_logo_url?: string | null;
  price_ngn: number;
  price_usd: number;
  description: string;
  rules: string;
  is_popular: number;
  is_active: number;
  sort_order: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CategoryDoc {
  id: number;
  name: string;
  sort_order: number;
  created_at: string;
}

interface StockDoc {
  id: number;
  product_id: string;
  content: string;
  status: "available" | "sold" | "replaced";
  order_id: string | null;
  created_at: string;
  sold_at: string | null;
}

const products = () => col<ProductDoc>("products");
const categories = () => col<CategoryDoc>("categories");
const stockItems = () => col<StockDoc>("stock_items");

function toProduct(r: ProductDoc, stock: number): Product {
  let rules: string[] = [];
  try {
    rules = JSON.parse(r.rules);
  } catch {
    rules = [];
  }
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    categoryLabel: r.category,
    brand: r.brand,
    brandLogoText: r.brand_logo_text,
    brandColor: r.brand_color,
    brandLogoUrl: r.brand_logo_url || undefined,
    stock: Number(stock ?? 0),
    priceNGN: r.price_ngn,
    priceUSD: r.price_usd,
    rules,
    description: r.description,
    isPopular: !!r.is_popular,
    isActive: !!r.is_active,
    sortOrder: r.sort_order,
  };
}

/** Number of unsold credentials per product. */
export async function availableStockCounts(productIds?: string[]): Promise<Map<string, number>> {
  const match: Record<string, unknown> = { status: "available" };
  if (productIds) match.product_id = { $in: productIds };
  const rows = await (await stockItems())
    .aggregate<{ _id: string; c: number }>([{ $match: match }, { $group: { _id: "$product_id", c: { $sum: 1 } } }])
    .toArray();
  return new Map(rows.map((r) => [r._id, r.c]));
}

/** Loads products with their stock, ordered by category order, product order, then age. */
async function loadProducts(filter: Record<string, unknown>): Promise<Product[]> {
  const [rows, cats] = await Promise.all([
    (await products()).find({ deleted_at: null, ...filter }, NO_ID).toArray(),
    (await categories()).find({}, NO_ID).toArray(),
  ]);
  const catOrder = new Map(cats.map((c) => [c.name, c.sort_order]));
  const stock = await availableStockCounts(rows.map((r) => r.id));
  rows.sort(
    (a, b) =>
      (catOrder.get(a.category) ?? 9999) - (catOrder.get(b.category) ?? 9999) ||
      a.sort_order - b.sort_order ||
      a.created_at.localeCompare(b.created_at)
  );
  return rows.map((r) => toProduct(r, stock.get(r.id) ?? 0));
}

/** Products visible in the public store (active only). */
export async function listPublicProducts(): Promise<Product[]> {
  return loadProducts({ is_active: 1 });
}

/** All non-deleted products, for the admin panel. */
export async function listAllProducts(): Promise<Product[]> {
  return loadProducts({});
}

export async function getProduct(id: string, opts: { includeInactive?: boolean } = {}): Promise<Product> {
  const row = await (await products()).findOne(
    { id, deleted_at: null, ...(opts.includeInactive ? {} : { is_active: 1 }) },
    NO_ID
  );
  if (!row) throw notFound("Product not found.");
  const stock = await (await stockItems()).countDocuments({ product_id: id, status: "available" });
  return toProduct(row, stock);
}

export async function listCategories(): Promise<Category[]> {
  const [cats, counts] = await Promise.all([
    (await categories()).find({}, NO_ID).sort({ sort_order: 1, id: 1 }).toArray(),
    (await products())
      .aggregate<{ _id: string; c: number }>([
        { $match: { deleted_at: null } },
        { $group: { _id: "$category", c: { $sum: 1 } } },
      ])
      .toArray(),
  ]);
  const byName = new Map(counts.map((c) => [c._id, c.c]));
  return cats.map((r) => ({ id: r.id, name: r.name, sortOrder: r.sort_order, productCount: Number(byName.get(r.name) ?? 0) }));
}

async function maxSortOrder(collection: "categories" | "products", filter: Record<string, unknown> = {}) {
  const top = await (await col<{ sort_order: number }>(collection))
    .find(filter, { projection: { _id: 0, sort_order: 1 } })
    .sort({ sort_order: -1 })
    .limit(1)
    .next();
  return top?.sort_order ?? -1;
}

async function ensureCategory(name: string) {
  const cats = await categories();
  if (await cats.findOne({ name })) return;
  try {
    await cats.insertOne({ id: await nextId("categories"), name, sort_order: (await maxSortOrder("categories")) + 1, created_at: nowIso() });
  } catch (err) {
    if (!isDuplicateKey(err)) throw err; // created by a parallel request
  }
}

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24) || "product"
  );
}

function parseRules(value: unknown): string[] {
  const lines = Array.isArray(value)
    ? value.map(String)
    : String(value ?? "")
        .split("\n");
  const rules = lines.map((l) => l.trim()).filter(Boolean);
  if (rules.length > 20) throw badRequest("A product can have at most 20 rule lines.");
  return rules.map((r) => str(r, "Rule", { max: 300 }));
}

function parseProduct(input: Record<string, unknown>) {
  const brand = str(input.brand, "Brand / Service", { max: 40 });
  const brandColor =
    typeof input.brandColor === "string" && BRAND_COLOR_OPTIONS.some((o) => o.value === input.brandColor)
      ? input.brandColor
      : "bg-blue-600 text-white";
  const logoText = str(input.brandLogoText, "Logo text", { max: 5, optional: true }) || brand.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "VPN";
  const brandLogoUrl = str(input.brandLogoUrl, "Brand logo URL", { max: 500, optional: true }) || "";
  return {
    name: str(input.name, "Product name", { max: 200 }),
    brand,
    brandLogoText: logoText,
    brandColor,
    brandLogoUrl,
    category: str(input.category, "Category", { max: 60 }),
    priceNGN: Math.round(num(input.priceNGN, "Price NGN", { min: 0, max: 100_000_000 })),
    priceUSD: Math.round(num(input.priceUSD, "Price USD", { min: 0, max: 1_000_000 }) * 100) / 100,
    description: str(input.description, "Description", { max: 1500, optional: true }),
    rules: parseRules(input.rules),
    isPopular: bool(input.isPopular),
    isActive: input.isActive === undefined ? true : bool(input.isActive),
  };
}

export async function createProduct(input: Record<string, unknown>): Promise<Product> {
  const p = parseProduct(input);
  const initialStock = parseStockLines(input.initialStock);
  await ensureCategory(p.category);
  const id = `${slugify(p.brand)}-${randomCode(6).toLowerCase()}`;
  const now = nowIso();
  await (await products()).insertOne({
    id,
    name: p.name,
    category: p.category,
    brand: p.brand,
    brand_logo_text: p.brandLogoText,
    brand_color: p.brandColor,
    brand_logo_url: p.brandLogoUrl,
    price_ngn: p.priceNGN,
    price_usd: p.priceUSD,
    description: p.description || p.name,
    rules: JSON.stringify(p.rules),
    is_popular: p.isPopular ? 1 : 0,
    is_active: p.isActive ? 1 : 0,
    sort_order: (await maxSortOrder("products", { category: p.category })) + 1,
    deleted_at: null,
    created_at: now,
    updated_at: now,
  });
  if (initialStock.length) await addStock(id, initialStock);
  return getProduct(id, { includeInactive: true });
}

export async function updateProduct(id: string, input: Record<string, unknown>): Promise<Product> {
  const existing = await getProduct(id, { includeInactive: true });
  const p = parseProduct({ ...existing, ...input });
  await ensureCategory(p.category);
  await (await products()).updateOne(
    { id },
    {
      $set: {
        name: p.name,
        category: p.category,
        brand: p.brand,
        brand_logo_text: p.brandLogoText,
        brand_color: p.brandColor,
        brand_logo_url: p.brandLogoUrl,
        price_ngn: p.priceNGN,
        price_usd: p.priceUSD,
        description: p.description || p.name,
        rules: JSON.stringify(p.rules),
        is_popular: p.isPopular ? 1 : 0,
        is_active: p.isActive ? 1 : 0,
        updated_at: nowIso(),
      },
    }
  );
  return getProduct(id, { includeInactive: true });
}

/** Soft-deletes a product. Sold credentials stay attached to past orders; unsold stock is removed. */
export async function deleteProduct(id: string) {
  await getProduct(id, { includeInactive: true });
  await (await stockItems()).deleteMany({ product_id: id, status: "available" });
  await (await products()).updateOne({ id }, { $set: { deleted_at: nowIso(), is_active: 0, updated_at: nowIso() } });
}

// ---------- inventory (credentials) ----------

export function parseStockLines(value: unknown): string[] {
  if (value === undefined || value === null || value === "") return [];
  const lines = (Array.isArray(value) ? value.map(String) : String(value).split(/\r?\n/))
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length > 5000) throw badRequest("You can upload at most 5000 lines at once.");
  for (const l of lines) if (l.length > 1000) throw badRequest("Each credential line must be under 1000 characters.");
  return lines;
}

export async function addStock(productId: string, lines: string[]): Promise<number> {
  if (!lines.length) throw badRequest("Please paste at least one credential line.");
  await getProduct(productId, { includeInactive: true });
  const now = nowIso();
  const first = await nextId("stock_items", lines.length);
  await (await stockItems()).insertMany(
    lines.map((content, i) => ({
      id: first + i,
      product_id: productId,
      content,
      status: "available" as const,
      order_id: null,
      created_at: now,
      sold_at: null,
    }))
  );
  return lines.length;
}

export async function listAvailableStock(productId: string): Promise<StockItem[]> {
  await getProduct(productId, { includeInactive: true });
  const rows = await (await stockItems())
    .find({ product_id: productId, status: "available" }, NO_ID)
    .sort({ id: 1 })
    .toArray();
  return rows.map((r) => ({ id: r.id, content: r.content, createdAt: r.created_at }));
}

export async function deleteStockItems(productId: string, ids: number[]) {
  if (!ids.length) throw badRequest("Select at least one item to remove.");
  await (await stockItems()).deleteMany({ id: { $in: ids }, product_id: productId, status: "available" });
}

// ---------- categories ----------

export async function createCategory(nameIn: unknown): Promise<Category[]> {
  const name = str(nameIn, "Category name", { max: 60 });
  if (await (await categories()).findOne({ name })) throw conflict("This category already exists.");
  await ensureCategory(name);
  return listCategories();
}

export async function renameCategory(id: number, nameIn: unknown): Promise<Category[]> {
  const name = str(nameIn, "Category name", { max: 60 });
  const cats = await categories();
  const cat = await cats.findOne({ id });
  if (!cat) throw notFound("Category not found.");
  if (cat.name === name) return listCategories();
  if (await cats.findOne({ name, id: { $ne: id } })) {
    throw conflict("Another category already uses this name.");
  }
  try {
    await cats.updateOne({ id }, { $set: { name } });
  } catch (err) {
    if (isDuplicateKey(err)) throw conflict("Another category already uses this name.");
    throw err;
  }
  await (await products()).updateMany({ category: cat.name }, { $set: { category: name, updated_at: nowIso() } });
  return listCategories();
}

export async function deleteCategory(id: number): Promise<Category[]> {
  const cats = await categories();
  const cat = await cats.findOne({ id });
  if (!cat) throw notFound("Category not found.");
  const used = await (await products()).countDocuments({ category: cat.name, deleted_at: null });
  if (used > 0) {
    throw conflict(`"${cat.name}" still has ${used} product(s). Move or delete them first.`);
  }
  await cats.deleteOne({ id });
  return listCategories();
}

export async function reorderCategories(ids: number[]): Promise<Category[]> {
  if (ids.length) {
    await (await categories()).bulkWrite(
      ids.map((id, idx) => ({ updateOne: { filter: { id }, update: { $set: { sort_order: idx } } } }))
    );
  }
  return listCategories();
}
