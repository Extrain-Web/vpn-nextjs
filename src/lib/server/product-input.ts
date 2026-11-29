import { HttpError, num, str } from "./http";

const COLORS = [
  "bg-blue-600 text-white",
  "bg-emerald-600 text-white",
  "bg-purple-600 text-white",
  "bg-rose-600 text-white",
  "bg-amber-500 text-white",
  "bg-slate-800 text-white",
];

/** Validates admin product form input. */
export function parseProductInput(body: Record<string, unknown>) {
  const name = str(body.name, 200);
  const brand = str(body.brand, 100);
  const category = str(body.category, 100);
  const priceNGN = num(body.priceNGN);
  const priceUSD = num(body.priceUSD);
  const stock = Math.floor(num(body.stock));
  const description = str(body.description, 2000);
  const rawRules = Array.isArray(body.rules) ? body.rules : String(body.rules ?? "").split("\n");
  const rules = rawRules.map((r) => String(r).trim()).filter(Boolean).slice(0, 20);

  if (!name) throw new HttpError(400, "Product name is required.");
  if (!brand) throw new HttpError(400, "Brand is required.");
  if (!category) throw new HttpError(400, "Category is required.");
  if (!(priceNGN >= 0)) throw new HttpError(400, "Enter a valid NGN price.");
  if (!(priceUSD >= 0)) throw new HttpError(400, "Enter a valid USD price.");
  if (!(stock >= 0)) throw new HttpError(400, "Stock cannot be negative.");

  return {
    name,
    brand,
    category,
    categoryLabel: category,
    priceNGN,
    priceUSD,
    stock,
    isPopular: !!body.isPopular,
    rules,
    description: description || name,
  };
}

export function brandStyle(brand: string) {
  let h = 0;
  for (const c of brand) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return {
    brandLogoText: brand.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "VP",
    brandColor: COLORS[h % COLORS.length],
  };
}
