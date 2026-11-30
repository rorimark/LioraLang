import { describe, expect, it } from "vitest";
import {
  HUB_DECK_SORTS,
  HUB_SORT_KEYS,
  buildHubDeckFacets,
  readHubListParams,
  toFilterValue,
  writeHubListParams,
} from "./hubCatalog.js";

describe("toFilterValue", () => {
  it("quotes a value so spaces and commas stay inside it", () => {
    expect(toFilterValue("Brazilian Portuguese")).toBe('"Brazilian Portuguese"');
    expect(toFilterValue("a,b")).toBe('"a,b"');
  });

  it("drops what would end the quoting or the array", () => {
    expect(toFilterValue('SQL"),or(x')).toBe('"SQL),or(x"');
    expect(toFilterValue("{x}\\")).toBe('"x"');
  });

  it("is empty for nothing", () => {
    expect(toFilterValue("  ")).toBe("");
    expect(toFilterValue(undefined)).toBe("");
  });
});

describe("buildHubDeckFacets", () => {
  const rows = [
    { source_language: "English", target_languages: ["Polish"], tags: ["Vocabulary", "Food"] },
    { source_language: "English", target_languages: ["Polish", "English"], tags: ["vocabulary"] },
    { source_language: "German", target_languages: ["Polish"], tags: ["SQL", "SQL"] },
  ];

  it("counts each language once per deck, most common first", () => {
    expect(buildHubDeckFacets(rows).languages).toEqual([
      { value: "Polish", count: 3 },
      { value: "English", count: 2 },
      { value: "German", count: 1 },
    ]);
  });

  it("merges a topic's spellings and leaves out topics of one deck", () => {
    expect(buildHubDeckFacets(rows).tags).toEqual([{ value: "Vocabulary", count: 2 }]);
  });

  it("copes with missing columns", () => {
    expect(buildHubDeckFacets([{}, null])).toEqual({ languages: [], tags: [] });
  });
});

describe("the list in the address bar", () => {
  it("reads back what it wrote", () => {
    const state = { search: "food", language: "Polish", tag: "Vocabulary", sort: "newest", page: 3 };
    expect(readHubListParams(writeHubListParams(state))).toEqual(state);
  });

  it("keeps the defaults out of the address", () => {
    expect(writeHubListParams({ sort: "popular", page: 1 }).toString()).toBe("");
  });

  it("ignores what it does not know", () => {
    expect(readHubListParams(new URLSearchParams("sort=random&page=-2"))).toMatchObject({ sort: "popular", page: 1 });
  });

  it("has an order for every sort it offers", () => {
    HUB_SORT_KEYS.forEach((key) => expect(HUB_DECK_SORTS[key]?.length).toBeGreaterThan(0));
  });
});
