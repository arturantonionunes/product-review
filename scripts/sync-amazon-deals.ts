// Imports the deals from https://www.amazon.com.br/deals into `products`.
//
//   bun run sync:deals            fetch the page and save the deals
//   bun run sync:deals --dry-run  fetch the page and only print the deals
//
// Each product is matched by its ASIN: a new one is inserted, an existing one
// gets its name, image, link and prices updated. Products that leave the deals
// page are kept with the last price seen.
//
// Env: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (Bun reads
// .env.local locally). DRY_RUN=true works like --dry-run. DEBUG_HTML_PATH, if
// set, is where the page is saved when no deals are found.

import { writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";
import {
  AMAZON_DEALS_URL,
  type AmazonDeal,
  extractDeals,
} from "@/lib/amazon-deals";

const dryRun =
  process.argv.includes("--dry-run") || process.env.DRY_RUN === "true";

// Without browser-like headers Amazon tends to answer with a captcha.
const REQUEST_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
};

const RETRY_DELAYS_MS = [5_000, 20_000];
const REQUEST_TIMEOUT_MS = 30_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchDeals(): Promise<AmazonDeal[]> {
  let lastHtml = "";
  let lastProblem = "";

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (attempt > 0) {
      const delay = RETRY_DELAYS_MS[attempt - 1];
      console.log(`Tentando de novo em ${delay / 1000}s…`);
      await sleep(delay);
    }

    try {
      const response = await fetch(AMAZON_DEALS_URL, {
        headers: REQUEST_HEADERS,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      lastHtml = await response.text();
      if (!response.ok) {
        lastProblem = `a Amazon respondeu HTTP ${response.status}`;
      } else {
        const result = extractDeals(lastHtml);
        if (!result) {
          lastProblem = /captcha/i.test(lastHtml)
            ? "a Amazon respondeu com um captcha"
            : "a página não tem os dados das ofertas (o layout pode ter mudado)";
        } else if (result.deals.length === 0) {
          lastProblem = "a página não trouxe nenhuma oferta válida";
        } else {
          if (result.skipped > 0) {
            console.log(
              `${result.skipped} item(ns) ignorado(s) por falta de campos ou repetição.`,
            );
          }
          return result.deals;
        }
      }
    } catch (error) {
      lastProblem = `falha na requisição (${error instanceof Error ? error.message : error})`;
    }
    console.warn(`Tentativa ${attempt + 1}: ${lastProblem}.`);
  }

  const debugPath = process.env.DEBUG_HTML_PATH;
  if (debugPath && lastHtml) {
    await writeFile(debugPath, lastHtml);
    console.warn(`Última resposta salva em ${debugPath}.`);
  }
  throw new Error(`Não foi possível ler as ofertas: ${lastProblem}.`);
}

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.",
    );
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function saveDeals(deals: AmazonDeal[]) {
  const supabase = getSupabase();

  const { data: existing, error: selectError } = await supabase
    .from("products")
    .select("id, asin")
    .in(
      "asin",
      deals.map((deal) => deal.asin),
    )
    .overrideTypes<Array<{ id: string; asin: string }>>();
  if (selectError) throw new Error(selectError.message);

  const idByAsin = new Map(existing.map((row) => [row.asin, row.id]));
  const now = new Date().toISOString();
  const columns = (deal: AmazonDeal) => ({
    name: deal.name,
    image_url: deal.imageUrl,
    external_link: deal.url,
    price: deal.price,
    original_price: deal.originalPrice,
    price_updated_at: now,
    updated_at: now,
  });

  const newDeals = deals.filter((deal) => !idByAsin.has(deal.asin));
  if (newDeals.length > 0) {
    const { error } = await supabase.from("products").insert(
      newDeals.map((deal) => ({
        id: nanoid(),
        asin: deal.asin,
        ...columns(deal),
      })),
    );
    if (error) throw new Error(error.message);
  }

  // Updated one by one: an upsert would also need the id, and would replace
  // the id of existing rows, which feedbacks point to.
  const updates = deals.filter((deal) => idByAsin.has(deal.asin));
  const results = await Promise.all(
    updates.map((deal) =>
      supabase
        .from("products")
        .update(columns(deal))
        .eq("id", idByAsin.get(deal.asin) as string),
    ),
  );
  const failed = results.filter((result) => result.error);
  if (failed.length > 0) {
    throw new Error(
      `${failed.length} produto(s) não foram atualizados: ${failed[0].error?.message}`,
    );
  }

  console.log(
    `${newDeals.length} produto(s) novo(s), ${updates.length} atualizado(s).`,
  );
}

async function main() {
  console.log(`Buscando ${AMAZON_DEALS_URL}…`);
  const deals = await fetchDeals();
  console.log(`${deals.length} oferta(s) encontrada(s).`);

  if (dryRun) {
    console.table(
      deals.map((deal) => ({
        nome: deal.name.length > 60 ? `${deal.name.slice(0, 59)}…` : deal.name,
        preco: deal.price,
        precoAntigo: deal.originalPrice,
        url: deal.url,
      })),
    );
    console.log("Modo de teste: nada foi gravado.");
    return;
  }

  await saveDeals(deals);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
