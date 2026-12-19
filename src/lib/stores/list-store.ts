"use client";

import { useSyncExternalStore } from "react";

/** Minimal product snapshot kept in the browser for wishlist, compare and recently viewed. */
export interface SavedProduct {
  id: string;
  slug: string;
  name: string;
  sku: string;
  priceBdt: number | null;
  compareAtPriceBdt?: number | null;
  category: string;
  availability: string;
  image?: string | null;
  brand?: string | null;
}

interface StoreOptions {
  key: string;
  max: number;
  /** "evict" drops the oldest item when full; "reject" refuses new items. */
  whenFull: "evict" | "reject";
  /** "front" puts new items first (recent lists); "end" appends. */
  insert: "front" | "end";
}

export interface ListStore<T extends { id: string }> {
  subscribe: (onChange: () => void) => () => void;
  get: () => readonly T[];
  server: () => readonly T[];
  add: (item: T) => boolean;
  remove: (id: string) => void;
  toggle: (item: T) => "added" | "removed" | "full";
  clear: () => void;
  has: (id: string) => boolean;
}

const EMPTY: readonly never[] = [];

export function createListStore<T extends { id: string }>(options: StoreOptions): ListStore<T> {
  const listeners = new Set<() => void>();
  let cacheRaw: string | null | undefined;
  let cache: readonly T[] = EMPTY;

  function read(): readonly T[] {
    if (typeof window === "undefined") return EMPTY;
    let raw: string | null = null;
    try { raw = window.localStorage.getItem(options.key); } catch { return cache; }
    if (raw === cacheRaw) return cache;
    cacheRaw = raw;
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      cache = Array.isArray(parsed)
        ? (parsed.filter((entry) => entry && typeof entry === "object" && typeof (entry as { id?: unknown }).id === "string") as T[]).slice(0, options.max)
        : EMPTY;
    } catch {
      cache = EMPTY;
    }
    return cache;
  }

  function write(next: readonly T[]) {
    cache = next;
    try {
      cacheRaw = JSON.stringify(next);
      window.localStorage.setItem(options.key, cacheRaw);
    } catch { /* storage unavailable: keep the in-memory copy for this session */ }
    listeners.forEach((listener) => listener());
  }

  function onStorage(event: StorageEvent) {
    if (event.key === options.key || event.key === null) listeners.forEach((listener) => listener());
  }

  return {
    subscribe(onChange) {
      if (listeners.size === 0) window.addEventListener("storage", onStorage);
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
    get: read,
    server: () => EMPTY,
    add(item) {
      const current = read().filter((entry) => entry.id !== item.id);
      if (current.length >= options.max) {
        if (options.whenFull === "reject") return false;
        if (options.insert === "front") current.pop(); else current.shift();
      }
      write(options.insert === "front" ? [item, ...current] : [...current, item]);
      return true;
    },
    remove(id) { write(read().filter((entry) => entry.id !== id)); },
    toggle(item) {
      if (read().some((entry) => entry.id === item.id)) { write(read().filter((entry) => entry.id !== item.id)); return "removed"; }
      return this.add(item) ? "added" : "full";
    },
    clear() { write([]); },
    has: (id) => read().some((entry) => entry.id === id),
  };
}

export function useListStore<T extends { id: string }>(store: ListStore<T>): readonly T[] {
  return useSyncExternalStore(store.subscribe, store.get, store.server);
}

export const wishlistStore = createListStore<SavedProduct>({ key: "kundu-wishlist", max: 60, whenFull: "evict", insert: "front" });
export const compareStore = createListStore<SavedProduct>({ key: "kundu-compare", max: 3, whenFull: "reject", insert: "end" });
export const recentStore = createListStore<SavedProduct>({ key: "kundu-recent", max: 12, whenFull: "evict", insert: "front" });
export const searchHistoryStore = createListStore<{ id: string }>({ key: "kundu-searches", max: 6, whenFull: "evict", insert: "front" });

export function toSavedProduct(product: {
  id: string; slug: string; name: string; sku?: string | null; priceBdt: number | null; compareAtPriceBdt?: number | null;
  categorySlug: string; availability: string; images?: ReadonlyArray<{ src: string }>; brand?: string | null;
}): SavedProduct {
  return {
    id: product.id, slug: product.slug, name: product.name, sku: product.sku ?? "", priceBdt: product.priceBdt,
    compareAtPriceBdt: product.compareAtPriceBdt ?? null, category: product.categorySlug, availability: product.availability,
    image: product.images?.[0]?.src ?? null, brand: product.brand ?? null,
  };
}
