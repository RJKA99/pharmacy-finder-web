"use client";

import { useEffect, useRef, useState } from "react";
import type { GeocodeResult } from "@/lib/types";

const DEBOUNCE_MS = 350;
const MIN_QUERY_LENGTH = 2;

export function AddressSearch({
  onPick,
}: {
  onPick: (location: { lat: number; lon: number }) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);
  // Picking a result writes its label into the box; that must not start a new search
  // and reopen the dropdown over what the user just chose.
  const skipNextSearchRef = useRef(false);

  function closeResults() {
    setResults([]);
    setHighlightedIndex(-1);
  }

  function handleChange(value: string) {
    setQuery(value);
    if (value.trim().length < MIN_QUERY_LENGTH) {
      closeResults();
      setStatus("idle");
    }
  }

  function pick(result: GeocodeResult) {
    onPick({ lat: result.lat, lon: result.lon });
    skipNextSearchRef.current = true;
    setQuery(result.label);
    closeResults();
  }

  function handleClear() {
    setQuery("");
    closeResults();
    setStatus("idle");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      closeResults();
      return;
    }
    if (results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      // Enter with nothing highlighted takes the top match, as most search boxes do.
      event.preventDefault();
      pick(results[highlightedIndex >= 0 ? highlightedIndex : 0]);
    }
  }

  // Close the dropdown on an outside click - otherwise stale results stay
  // open after the user interacts with something else, like the map.
  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeResults();
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    if (query.trim().length < MIN_QUERY_LENGTH) {
      return;
    }

    clearTimeout(debounceRef.current);
    const controller = new AbortController();
    const requestId = ++requestIdRef.current;

    debounceRef.current = setTimeout(() => {
      setStatus("loading");
      fetch(`/api/geocode?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error("search failed");
          const body = (await response.json()) as { results: GeocodeResult[] };
          // Guards against a slow earlier response resolving after a newer
          // one and overwriting it - belt-and-suspenders alongside the
          // AbortController below, since not every environment a fetch call
          // passes through is guaranteed to honor the abort signal.
          if (requestIdRef.current !== requestId) return;
          setResults(body.results);
          setHighlightedIndex(-1);
          setStatus("idle");
        })
        .catch((error) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          if (requestIdRef.current !== requestId) return;
          setResults([]);
          setStatus("error");
        });
    }, DEBOUNCE_MS);

    // Cancels both the debounce timer and an in-flight request from a
    // previous keystroke, so a slow earlier response can never overwrite
    // the results for what the user is searching for now.
    return () => {
      clearTimeout(debounceRef.current);
      controller.abort();
    };
  }, [query]);

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor="address-search" className="sr-only">
        Search for a starting address
      </label>
      <input
        id="address-search"
        type="text"
        value={query}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Address or place, e.g. Kamppi"
        autoComplete="off"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls="address-search-results"
        aria-activedescendant={highlightedIndex >= 0 ? `address-search-option-${highlightedIndex}` : undefined}
        className="w-full rounded-md border border-line bg-white px-3 py-2.5 pr-9 text-base text-ink placeholder:text-mute/80 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/15"
      />

      {query.length > 0 && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-2.5 top-[1.4rem] -translate-y-1/2 text-mute hover:text-ink"
        >
          ✕
        </button>
      )}

      {status === "loading" && (
        <p className="mt-1 text-sm text-mute">Searching…</p>
      )}

      {status === "error" && (
        <p className="mt-1 text-sm text-warn">
          Address search failed. Please try again.
        </p>
      )}

      {results.length > 0 && (
        <ul
          id="address-search-results"
          role="listbox"
          className="absolute z-[1100] mt-1 w-full overflow-hidden rounded-md border border-line bg-white shadow-lg"
        >
          {results.map((result, index) => (
            <li key={`${result.lat},${result.lon}`} role="presentation">
              <button
                type="button"
                id={`address-search-option-${index}`}
                role="option"
                aria-selected={index === highlightedIndex}
                onClick={() => pick(result)}
                onMouseEnter={() => setHighlightedIndex(index)}
                className={`w-full px-3 py-2.5 text-left text-[15px] ${
                  index === highlightedIndex ? "bg-pharma-soft" : "hover:bg-paper"
                }`}
              >
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
