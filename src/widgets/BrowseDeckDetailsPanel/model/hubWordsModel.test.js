import { describe, expect, it } from "vitest";
import { buildWordFacet, filterHubWords, sortHubWords } from "./hubWordsModel";

const words = [
  { id: "1", source: "pear", target: "gruszka", level: "A2", part_of_speech: "noun" },
  { id: "2", source: "add", target: "dodawać", level: "b1", part_of_speech: "verb", tags: ["cooking"] },
  { id: "3", source: "affordable", target: "przystępny", level: "A2", part_of_speech: "adjective" },
  { id: "4", source: "zest", target: "skórka", part_of_speech: "noun" },
];

describe("buildWordFacet", () => {
  it("offers the levels, easiest first, when there are several", () => {
    expect(buildWordFacet(words)).toEqual({
      kind: "level",
      options: [
        { value: "A2", count: 2 },
        { value: "B1", count: 1 },
      ],
    });
  });

  it("offers parts of speech when the deck has no levels to choose from", () => {
    const facet = buildWordFacet(words.map((word) => ({ ...word, level: "" })));
    expect(facet.kind).toBe("partOfSpeech");
    expect(facet.options[0]).toEqual({ value: "noun", count: 2 });
  });

  it("offers nothing for a deck with one kind of word", () => {
    expect(buildWordFacet([{ source: "a", target: "b" }])).toEqual({ kind: null, options: [] });
  });
});

describe("filterHubWords", () => {
  it("keeps the words of a chip that match the search", () => {
    expect(filterHubWords(words, { kind: "level", facet: "A2", query: "PEA" }).map((w) => w.id)).toEqual(["1"]);
  });

  it("finds a word by its tags too", () => {
    expect(filterHubWords(words, { query: "cook" }).map((w) => w.id)).toEqual(["2"]);
  });
});

describe("sortHubWords", () => {
  it("keeps the deck's order by default", () => {
    expect(sortHubWords(words, "deck")).toBe(words);
  });

  it("puts the easiest first and words without a level last", () => {
    expect(sortHubWords(words, "level", "en").map((w) => w.id)).toEqual(["3", "1", "2", "4"]);
  });

  it("sorts by the front", () => {
    expect(sortHubWords(words, "az", "en").map((w) => w.source)).toEqual(["add", "affordable", "pear", "zest"]);
  });
});
