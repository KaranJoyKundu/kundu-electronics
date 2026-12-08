import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const source = readFileSync(join(process.cwd(), "src/app/api/catalog/cart/route.ts"), "utf8");

test("cart product hydration uses the published catalogue RPC, not a view query", () => {
  assert.match(source, /rpc\("get_public_catalogue_products"/);
  assert.doesNotMatch(source, /from\("catalog_products"\)/);
});

test("cart hydration filters returned public products to requested IDs", () => {
  assert.match(source, /const requestedIds = new Set\(ids\)/);
  assert.match(source, /rows\.filter\(\(row\) => requestedIds\.has\(row\.id\)\)/);
  assert.match(source, /row\.category_slug/);
});
