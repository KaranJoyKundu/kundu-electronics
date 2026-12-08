import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/1w3Go8MBqY072Zd069aID74fhCbhWwb7RFPyeO8HsByw/export?format=csv&gid=0";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += char;
  }
  if (field.length || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  return rows;
}

function normalizedTokens(value: string): Set<string> {
  return new Set(value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/µ/g, "u").replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean));
}

function titleMatchScore(feedName: string, catalogueName: string): { score: number; shared: number } {
  const a = normalizedTokens(feedName);
  const b = normalizedTokens(catalogueName);
  if (!a.size || !b.size) return { score: 0, shared: 0 };
  const intersection = [...a].filter((token) => b.has(token)).length;
  return { score: intersection / new Set([...a, ...b]).size, shared: intersection };
}

function parseNumber(value: string): number | null {
  const normalized = value.replace(/[৳,\s]/g, "").trim();
  if (!normalized || !/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Inventory sync is not configured" }, { status: 503 });

  let response: Response;
  try {
    response = await fetch(SHEET_CSV_URL, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  } catch {
    return NextResponse.json({ error: "The inventory spreadsheet could not be reached" }, { status: 502 });
  }
  if (!response.ok) return NextResponse.json({ error: "The inventory spreadsheet export failed" }, { status: 502 });

  const csv = await response.text();
  if (csv.length < 100 || csv.length > 1_000_000) return NextResponse.json({ error: "The spreadsheet export size is invalid" }, { status: 502 });
  const rows = parseCsv(csv);
  const headers = rows.shift()?.map((value) => value.trim().toLowerCase()) ?? [];
  const skuIndex = headers.indexOf("product id");
  const nameIndex = headers.indexOf("product name");
  const priceIndex = headers.indexOf("selling price (৳)");
  const quantityIndex = headers.indexOf("current stock");
  if ([skuIndex,nameIndex,priceIndex,quantityIndex].some((index) => index < 0)) {
    return NextResponse.json({ error: "The spreadsheet columns do not match the expected inventory feed" }, { status: 422 });
  }

  const [productsResult, inventoryResult] = await Promise.all([
    admin.from("products").select("id,sku,name,price_bdt,status").eq("status","published"),
    admin.from("product_inventory").select("product_id,tracking_mode,quantity_reserved,low_stock_threshold"),
  ]);
  if (productsResult.error || inventoryResult.error) return NextResponse.json({ error: "Catalogue inventory could not be read" }, { status: 503 });

  const products = productsResult.data ?? [];
  const inventory = new Map((inventoryResult.data ?? []).map((item) => [item.product_id, item]));
  const bySku = new Map(products.filter((product) => product.sku).map((product) => [String(product.sku).toUpperCase(), product]));
  const seen = new Set<string>();
  const feedRows: { sku: string; quantity: number; priceBdt: number | null }[] = [];
  let skippedBlankStock = 0;
  let skippedNameMismatch = 0;
  let skippedDuplicateSku = 0;
  let skippedUnknownSku = 0;

  for (const row of rows) {
    const sku = (row[skuIndex] ?? "").trim().toUpperCase();
    const name = (row[nameIndex] ?? "").trim();
    if (!/^P\d{3}$/.test(sku) || !name) continue;
    if (seen.has(sku)) { skippedDuplicateSku++; continue; }
    seen.add(sku);

    const product = bySku.get(sku);
    if (!product) { skippedUnknownSku++; continue; }
    const stockText = (row[quantityIndex] ?? "").trim();
    if (!/^\d+$/.test(stockText)) { skippedBlankStock++; continue; }

    const match = titleMatchScore(name, String(product.name ?? ""));
    if (match.score < 0.48 || match.shared < 2) { skippedNameMismatch++; continue; }

    const priceBdt = parseNumber(row[priceIndex] ?? "");
    const inventoryRow = inventory.get(product.id);
    if (!inventoryRow || inventoryRow.tracking_mode !== "tracked") { skippedUnknownSku++; continue; }
    feedRows.push({ sku, quantity: Number(stockText), priceBdt });
  }

  if (!feedRows.length) return NextResponse.json({ error: "No safe SKU/name/quantity matches were found", skippedBlankStock, skippedNameMismatch, skippedUnknownSku }, { status: 422 });

  const { data, error } = await admin.rpc("sync_inventory_from_sheet", { p_rows: feedRows });
  if (error || !data) return NextResponse.json({ error: "The inventory synchronization failed" }, { status: 503 });

  return NextResponse.json({
    ok: true,
    source: "Kundu Electronics Google Sheet",
    syncedAt: new Date().toISOString(),
    result: data,
    skipped: { blankStock: skippedBlankStock, nameMismatch: skippedNameMismatch, unknownSku: skippedUnknownSku, duplicateSku: skippedDuplicateSku },
  }, { headers: { "Cache-Control": "no-store" } });
}
