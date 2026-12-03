import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { PRODUCT_IMAGE_PATHS } from "./../product-image-paths.ts";
import { PROJECT_PHOTO_SOURCES } from "./../project-photo-sources.ts";
import { getLocalProductImagePath } from "./../product-image-paths.ts";

const root = process.cwd();
const localFileExists = (urlPath: string) => existsSync(join(root, "public", urlPath.replace(/^\//, "")));

test("all 211 catalogue SKU image paths are same-origin committed files", () => {
  assert.equal(Object.keys(PRODUCT_IMAGE_PATHS).length, 211);
  for (const [sku, urlPath] of Object.entries(PRODUCT_IMAGE_PATHS)) {
    assert.match(urlPath, /^\/(?!\/)/, sku + " must use a root-relative path");
    assert.equal(localFileExists(urlPath), true, sku + " asset must exist in public/");
    assert.equal(getLocalProductImagePath(sku), urlPath);
  }
});

test("every project artwork path is a committed first-party file", () => {
  for (const [kind, urlPath] of Object.entries(PROJECT_PHOTO_SOURCES)) {
    assert.match(urlPath, /^\/(?!\/)/, kind + " must use a root-relative path");
    assert.equal(localFileExists(urlPath), true, kind + " project asset must exist in public/");
  }
});

test("runtime product and project components do not contain remote image hosts", () => {
  const files = [
    "src/components/product-photo.tsx",
    "src/components/project-artwork.tsx",
    "src/lib/project-photo-sources.ts",
    "src/app/projects/page.tsx",
    "src/data/storefront.ts",
    "src/app/api/catalog/products/route.ts",
    "src/app/api/catalog/cart/route.ts",
    "src/components/account/account-profile-client.tsx",
    "src/app/admin/(protected)/products/[productId]/images/page.tsx",
  ];
  for (const file of files) {
    const source = readFileSync(join(root, file), "utf8");
    assert.doesNotMatch(source, /https?:\/\/(?:raw\.githubusercontent\.com|makerworkslab\.in|hackster\.imgix\.net|content\.instructables\.com|[^\s"'()]+\.(?:png|jpe?g|webp|avif|gif)(?:\?[^\s"'()]*)?)/i, file + " must not hotlink image bytes");
  }
});

test("public catalogue adapters never issue Supabase signed image URLs", () => {
  for (const file of ["src/data/storefront.ts", "src/app/api/catalog/products/route.ts", "src/app/api/catalog/cart/route.ts"]) {
    const source = readFileSync(join(root, file), "utf8");
    assert.doesNotMatch(source, /createSignedUrls|signedUrl/, file + " must return local manifest paths only");
  }
});

test("Next Image config does not allow remote image hosts", () => {
  const source = readFileSync(join(root, "next.config.ts"), "utf8");
  assert.doesNotMatch(source, /remotePatterns|raw\.githubusercontent\.com|supabaseImagePattern/);
});

test("admin image previews use the same-origin owner-authenticated proxy", () => {
  const page = readFileSync(join(root, "src/app/admin/(protected)/products/[productId]/images/page.tsx"), "utf8");
  const route = readFileSync(join(root, "src/app/api/admin/product-image/route.ts"), "utf8");
  assert.match(page, /\/api\/admin\/product-image\?path=/);
  assert.match(route, /getStorePrincipal/);
  assert.match(route, /createSignedUrl/);
});
