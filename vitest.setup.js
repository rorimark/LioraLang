import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  // Server code (api/) is tested in Node, where there is no page to clean.
  if (typeof window === "undefined") return;
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
  document.body.innerHTML = "";
});

if (typeof window !== "undefined") {
  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }

  if (!window.scrollTo) {
    window.scrollTo = vi.fn();
  }
}
