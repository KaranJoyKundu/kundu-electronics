"use client";

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowRightIcon, CloseIcon, SearchIcon } from "@/components/icons";
import { useLanguage } from "@/components/ui/language-provider";
import { parseSearchSuggestions, type SearchSuggestion } from "@/lib/catalog/response";
import { business } from "@/config/business";
import { popularSearches } from "@/config/features";
import { productHref, productsSearchHref, SHOP_PRODUCTS_URL } from "@/config/links";
import { searchHistoryStore, useListStore } from "@/lib/stores/list-store";

type SearchResult = { query: string; suggestions: SearchSuggestion[] };

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  const terms = query.split(/\s+/).filter((term) => term.length > 0).map(escapeRegExp);
  if (terms.length === 0) return text;
  const parts = text.split(new RegExp(`(${terms.join("|")})`, "ig"));
  return parts.map((part, index) => (index % 2 === 1 ? <mark key={index}>{part}</mark> : <Fragment key={index}>{part}</Fragment>));
}

export function SearchBox() {
  const { t } = useLanguage();
  const panelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const recent = useListStore(searchHistoryStore);
  const normalizedQuery = query.trim();
  const hasQuery = normalizedQuery.length > 0;
  const currentResult = searchResult?.query === normalizedQuery ? searchResult : null;
  const suggestions = currentResult?.suggestions ?? [];
  const loading = hasQuery && currentResult === null;
  const allResultsIndex = suggestions.length;

  useEffect(() => {
    if (!normalizedQuery) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      void fetch(`/shop/api/catalog/search?query=${encodeURIComponent(normalizedQuery)}`, { signal: controller.signal, headers: { Accept: "application/json" } })
        .then(async (response) => {
          if (!response.ok) throw new Error("Search request failed");
          const products = parseSearchSuggestions(await response.json());
          if (!controller.signal.aborted) { setSearchResult({ query: normalizedQuery, suggestions: products }); setActiveIndex(-1); }
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) return;
          setSearchResult({ query: normalizedQuery, suggestions: [] });
          setActiveIndex(-1);
        });
    }, 180);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [normalizedQuery]);

  // Press "/" or Ctrl/Cmd+K anywhere to jump to the search field.
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = !!target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      const shortcut = (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k");
      if (!shortcut) return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
      setOpen(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function remember(value: string) {
    const trimmed = value.trim();
    if (trimmed) searchHistoryStore.add({ id: trimmed });
  }
  function go(url: string, rememberQuery?: string) {
    if (rememberQuery) remember(rememberQuery);
    setOpen(false);
    window.location.assign(url);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (open) { setOpen(false); setActiveIndex(-1); } else if (query) setQuery("");
      return;
    }
    if (!open || !hasQuery || loading) return;
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current < allResultsIndex ? current + 1 : 0));
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current > 0 ? current - 1 : allResultsIndex));
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      if (activeIndex === allResultsIndex) go(productsSearchHref(normalizedQuery), normalizedQuery);
      else { const selected = suggestions[activeIndex]; if (selected) go(productHref(selected.slug), normalizedQuery); }
    }
  }

  const showIdlePanel = open && !hasQuery && (recent.length > 0 || popularSearches.length > 0);
  const showResultsPanel = open && hasQuery;

  return (
    <div className="search-wrap" data-focused={focused || undefined}>
      <form action={SHOP_PRODUCTS_URL} method="get" role="search" className="search-form" onSubmit={() => { remember(normalizedQuery); setOpen(false); }}>
        <SearchIcon className="search-icon" />
        <input
          ref={inputRef}
          aria-label={t("search.placeholder")}
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-controls={panelId}
          aria-expanded={showIdlePanel || showResultsPanel}
          aria-activedescendant={activeIndex >= 0 ? `${panelId}-option-${activeIndex}` : undefined}
          name="query"
          type="search"
          placeholder={t("search.placeholder")}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); setActiveIndex(-1); }}
          onFocus={() => { setOpen(true); setFocused(true); }}
          onBlur={() => { setFocused(false); window.setTimeout(() => { setOpen(false); setActiveIndex(-1); }, 140); }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          enterKeyHint="search"
        />
        {query && <button type="button" className="search-clear" aria-label={t("search.clear")} onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(""); inputRef.current?.focus(); }}><CloseIcon /></button>}
        {!query && !focused && <kbd className="search-kbd" aria-hidden="true">/</kbd>}
        <button type="submit" className="search-submit" aria-label="Submit search"><ArrowRightIcon /></button>
      </form>

      {(showIdlePanel || showResultsPanel) && (
        <div id={panelId} className="search-popover" role={showResultsPanel ? "listbox" : "region"} aria-label={showResultsPanel ? "Product search suggestions" : t("search.popular")}>
          {showIdlePanel && (
            <>
              {recent.length > 0 && (
                <div className="search-group">
                  <div className="popover-label"><span>{t("search.recent")}</span><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => searchHistoryStore.clear()}>{t("search.clearRecent")}</button></div>
                  <div className="search-chips">{recent.map((item) => <a key={item.id} className="search-chip" href={productsSearchHref(item.id)} onMouseDown={() => setOpen(false)}>{item.id}</a>)}</div>
                </div>
              )}
              <div className="search-group">
                <div className="popover-label"><span>{t("search.popular")}</span></div>
                <div className="search-chips">{popularSearches.map((term) => <a key={term} className="search-chip" href={productsSearchHref(term)} onMouseDown={() => setOpen(false)}>{term}</a>)}</div>
              </div>
            </>
          )}
          {showResultsPanel && (loading ? (
            <div className="search-empty" role="status"><span className="search-spinner" aria-hidden="true" /><span>{t("search.searching")}</span></div>
          ) : suggestions.length > 0 ? (
            <>
              <div className="popover-label" role="presentation"><span>{t("search.suggested")}</span></div>
              {suggestions.map((product, index) => (
                <a key={product.id} id={`${panelId}-option-${index}`} href={productHref(product.slug)} className="suggestion" role="option" aria-selected={activeIndex === index}
                  onMouseEnter={() => setActiveIndex(index)} onMouseDown={() => { remember(normalizedQuery); setOpen(false); }}>
                  <span><Highlight text={product.name} query={normalizedQuery} /></span><span>{product.sku || product.category}</span>
                </a>
              ))}
              <a id={`${panelId}-option-${allResultsIndex}`} className="view-results" role="option" aria-selected={activeIndex === allResultsIndex}
                href={productsSearchHref(normalizedQuery)} onMouseEnter={() => setActiveIndex(allResultsIndex)} onMouseDown={() => { remember(normalizedQuery); setOpen(false); }}>
                {t("search.viewall")} <ArrowRightIcon />
              </a>
            </>
          ) : (
            <div className="search-empty search-empty-none" role="status"><strong>{t("search.none")}</strong><span>The catalogue may not contain a published match for this search.</span>
              <a className="button button-primary" href={business.contact.whatsappUrl + "?text=" + encodeURIComponent("Hello Kundu Electronics, I couldn't find this component: " + normalizedQuery + ". Can you help me find it?")} target="_blank" rel="noopener noreferrer" onMouseDown={() => setOpen(false)}>Ask on WhatsApp ↗</a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
