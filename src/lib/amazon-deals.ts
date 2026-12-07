import { z } from "zod";

export const AMAZON_ORIGIN = "https://www.amazon.com.br";
export const AMAZON_DEALS_URL = `${AMAZON_ORIGIN}/deals`;

// Same limit as createProductSchema, so imported names fit the API's rules.
const NAME_MAX_LENGTH = 120;

export type AmazonDeal = {
  asin: string;
  name: string;
  price: number;
  originalPrice: number | null;
  url: string;
  imageUrl: string;
};

// The deals grid is rendered in the browser. The server only sends its data,
// as the first argument object of a call like:
//   assets.mountWidget('slot-14', { ..., "productSearchResponse": {...} }, ...)
// The slot name changes between page versions, so every call is tried.
const MOUNT_WIDGET_CALL = /assets\.mountWidget\(\s*'[^']*'\s*,\s*/g;

const priceSchema = z
  .string()
  .regex(/^\d+(\.\d+)?$/)
  .transform(Number);

const productSchema = z.object({
  asin: z.string().regex(/^[A-Z0-9]{10}$/),
  title: z.string().trim().min(1),
  link: z.string().startsWith("/"),
  image: z.object({
    hiRes: z.object({
      baseUrl: z.url({ protocol: /^https$/ }),
      extension: z.string().regex(/^[a-z]+$/),
    }),
  }),
  price: z.object({
    priceToPay: z.object({ price: priceSchema }),
    basisPrice: z.object({ price: priceSchema }).optional(),
  }),
});

const widgetConfigSchema = z.object({
  productSearchResponse: z.object({ products: z.array(z.unknown()) }),
});

// Returns the end index (exclusive) of the JSON object starting at `start`,
// skipping braces inside strings.
function findObjectEnd(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (ch === "\\") i++;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function toDeal(raw: unknown): AmazonDeal | null {
  const result = productSchema.safeParse(raw);
  if (!result.success) return null;
  const p = result.data;
  const price = p.price.priceToPay.price;
  const basis = p.price.basisPrice?.price;
  return {
    asin: p.asin,
    name: truncate(p.title, NAME_MAX_LENGTH),
    price,
    // Only a higher "De:" price is a real discount worth showing.
    originalPrice: basis !== undefined && basis > price ? basis : null,
    url: new URL(p.link, AMAZON_ORIGIN).href,
    imageUrl: `${p.image.hiRes.baseUrl}.${p.image.hiRes.extension}`,
  };
}

export type ExtractResult = {
  deals: AmazonDeal[];
  // Products in the page left out: missing expected fields, or repeated.
  skipped: number;
};

// Returns null when the page has no deals data at all (a captcha, an error
// page or a new layout), so callers can tell that apart from an empty list.
export function extractDeals(html: string): ExtractResult | null {
  for (const match of html.matchAll(MOUNT_WIDGET_CALL)) {
    const start = match.index + match[0].length;
    if (html[start] !== "{") continue;
    const end = findObjectEnd(html, start);
    if (end === -1) continue;

    let config: unknown;
    try {
      config = JSON.parse(html.slice(start, end));
    } catch {
      continue;
    }
    const parsed = widgetConfigSchema.safeParse(config);
    if (!parsed.success) continue;

    const { products } = parsed.data.productSearchResponse;
    const seen = new Set<string>();
    const deals: AmazonDeal[] = [];
    for (const raw of products) {
      const deal = toDeal(raw);
      if (deal && !seen.has(deal.asin)) {
        seen.add(deal.asin);
        deals.push(deal);
      }
    }
    return { deals, skipped: products.length - deals.length };
  }
  return null;
}
