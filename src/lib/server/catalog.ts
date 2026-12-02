import "server-only";
import { all, one, run, nowIso, tx } from "./db";
import { BRAND_COLOR_OPTIONS } from "@/lib/defaults";
import { badRequest, bool, conflict, notFound, num, str } from "./http";
import { randomCode } from "./password";
import type { Category, Product, StockItem } from "@/lib/types";

interface ProductRow {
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
  stock: number;
}

function toProduct(r: ProductRow): Product {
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
    stock: Number(r.stock ?? 0),
    priceNGN: r.price_ngn,
    priceUSD: r.price_usd,
    rules,
    description: r.description,
    isPopular: !!r.is_popular,
    isActive: !!r.is_active,
    sortOrder: r.sort_order,
  };
}

const PRODUCT_SELECT = `
  SELECT p.*,
    (SELECT COUNT(*) FROM stock_items s WHERE s.product_id = p.id AND s.status = 'available') AS stock
  FROM products p
  LEFT JOIN categories c ON c.name = p.category
  WHERE p.deleted_at IS NULL`;

const PRODUCT_ORDER = "ORDER BY COALESCE(c.sort_order, 9999), p.sort_order, p.created_at";

/** Products visible in the public store (active only). */
export function listPublicProducts(): Product[] {
  return all<ProductRow>(`${PRODUCT_SELECT} AND p.is_active = 1 ${PRODUCT_ORDER}`).map(toProduct);
}

/** All non-deleted products, for the admin panel. */
export function listAllProducts(): Product[] {
  return all<ProductRow>(`${PRODUCT_SELECT} ${PRODUCT_ORDER}`).map(toProduct);
}

export function getProduct(id: string, opts: { includeInactive?: boolean } = {}): Product {
  const row = one<ProductRow>(
    `${PRODUCT_SELECT} AND p.id = ? ${opts.includeInactive ? "" : "AND p.is_active = 1"}`,
    id
  );
  if (!row) throw notFound("Product not found.");
  return toProduct(row);
}

export function listCategories(): Category[] {
  return all<{ id: number; name: string; sort_order: number; product_count: number }>(
    `SELECT c.id, c.name, c.sort_order,
       (SELECT COUNT(*) FROM products p WHERE p.category = c.name AND p.deleted_at IS NULL) AS product_count
     FROM categories c ORDER BY c.sort_order, c.id`
  ).map((r) => ({ id: r.id, name: r.name, sortOrder: r.sort_order, productCount: Number(r.product_count) }));
}

function ensureCategory(name: string) {
  const exists = one("SELECT id FROM categories WHERE name = ?", name);
  if (exists) return;
  const max = one<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM categories");
  run("INSERT INTO categories (name, sort_order, created_at) VALUES (?, ?, ?)", name, (max?.m ?? -1) + 1, nowIso());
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

export function createProduct(input: Record<string, unknown>): Product {
  const p = parseProduct(input);
  const initialStock = parseStockLines(input.initialStock);
  return tx(() => {
    ensureCategory(p.category);
    const id = `${slugify(p.brand)}-${randomCode(6).toLowerCase()}`;
    const max = one<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM products WHERE category = ?", p.category);
    const now = nowIso();
    run(
      `INSERT INTO products (id, name, category, brand, brand_logo_text, brand_color, brand_logo_url, price_ngn, price_usd,
        description, rules, is_popular, is_active, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      p.name,
      p.category,
      p.brand,
      p.brandLogoText,
      p.brandColor,
      p.brandLogoUrl,
      p.priceNGN,
      p.priceUSD,
      p.description || p.name,
      JSON.stringify(p.rules),
      p.isPopular ? 1 : 0,
      p.isActive ? 1 : 0,
      (max?.m ?? -1) + 1,
      now,
      now
    );
    if (initialStock.length) addStock(id, initialStock);
    return getProduct(id, { includeInactive: true });
  });
}

export function updateProduct(id: string, input: Record<string, unknown>): Product {
  const existing = getProduct(id, { includeInactive: true });
  const p = parseProduct({ ...existing, ...input });
  return tx(() => {
    ensureCategory(p.category);
    run(
      `UPDATE products SET name = ?, category = ?, brand = ?, brand_logo_text = ?, brand_color = ?, brand_logo_url = ?, price_ngn = ?,
        price_usd = ?, description = ?, rules = ?, is_popular = ?, is_active = ?, updated_at = ? WHERE id = ?`,
      p.name,
      p.category,
      p.brand,
      p.brandLogoText,
      p.brandColor,
      p.brandLogoUrl,
      p.priceNGN,
      p.priceUSD,
      p.description || p.name,
      JSON.stringify(p.rules),
      p.isPopular ? 1 : 0,
      p.isActive ? 1 : 0,
      nowIso(),
      id
    );
    return getProduct(id, { includeInactive: true });
  });
}

/** Soft-deletes a product. Sold credentials stay attached to past orders; unsold stock is removed. */
export function deleteProduct(id: string) {
  getProduct(id, { includeInactive: true });
  tx(() => {
    run("DELETE FROM stock_items WHERE product_id = ? AND status = 'available'", id);
    run("UPDATE products SET deleted_at = ?, is_active = 0, updated_at = ? WHERE id = ?", nowIso(), nowIso(), id);
  });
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

export function addStock(productId: string, lines: string[]): number {
  if (!lines.length) throw badRequest("Please paste at least one credential line.");
  getProduct(productId, { includeInactive: true });
  const now = nowIso();
  tx(() => {
    for (const line of lines) {
      run("INSERT INTO stock_items (product_id, content, status, created_at) VALUES (?, ?, 'available', ?)", productId, line, now);
    }
  });
  return lines.length;
}

export function listAvailableStock(productId: string): StockItem[] {
  getProduct(productId, { includeInactive: true });
  return all<{ id: number; content: string; created_at: string }>(
    "SELECT id, content, created_at FROM stock_items WHERE product_id = ? AND status = 'available' ORDER BY id",
    productId
  ).map((r) => ({ id: r.id, content: r.content, createdAt: r.created_at }));
}

export function deleteStockItems(productId: string, ids: number[]) {
  if (!ids.length) throw badRequest("Select at least one item to remove.");
  tx(() => {
    for (const id of ids) {
      run("DELETE FROM stock_items WHERE id = ? AND product_id = ? AND status = 'available'", id, productId);
    }
  });
}

// ---------- categories ----------

export function createCategory(nameIn: unknown): Category[] {
  const name = str(nameIn, "Category name", { max: 60 });
  if (one("SELECT id FROM categories WHERE name = ?", name)) throw conflict("This category already exists.");
  ensureCategory(name);
  return listCategories();
}

export function renameCategory(id: number, nameIn: unknown): Category[] {
  const name = str(nameIn, "Category name", { max: 60 });
  const cat = one<{ name: string }>("SELECT name FROM categories WHERE id = ?", id);
  if (!cat) throw notFound("Category not found.");
  if (cat.name === name) return listCategories();
  if (one("SELECT id FROM categories WHERE name = ? AND id <> ?", name, id)) {
    throw conflict("Another category already uses this name.");
  }
  tx(() => {
    run("UPDATE categories SET name = ? WHERE id = ?", name, id);
    run("UPDATE products SET category = ?, updated_at = ? WHERE category = ?", name, nowIso(), cat.name);
  });
  return listCategories();
}

export function deleteCategory(id: number): Category[] {
  const cat = one<{ name: string }>("SELECT name FROM categories WHERE id = ?", id);
  if (!cat) throw notFound("Category not found.");
  const used = one<{ c: number }>(
    "SELECT COUNT(*) AS c FROM products WHERE category = ? AND deleted_at IS NULL",
    cat.name
  );
  if (used && used.c > 0) {
    throw conflict(`"${cat.name}" still has ${used.c} product(s). Move or delete them first.`);
  }
  run("DELETE FROM categories WHERE id = ?", id);
  return listCategories();
}

export function reorderCategories(ids: number[]): Category[] {
  tx(() => ids.forEach((id, idx) => run("UPDATE categories SET sort_order = ? WHERE id = ?", idx, id)));
  return listCategories();
}
