// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { renderDeckImage, withoutComplexScript } from "../og-deck-image.js";
import { buildDeckOgTree, titleSize, truncate } from "./deckOgLayout.js";
import { pickSampleCard, resolveSideLabels } from "./deckSample.js";
import { findScriptFonts } from "./scriptFonts.js";

const languagePackage = {
  deck: { name: "Travel", sourceLanguage: "English", targetLanguage: "Polish" },
  words: [
    { source: "a very long phrase that never fits a card", target: "długie" },
    { source: "ticket", target: "bilet", examples: ["I bought a train ticket."] },
    { source: "luggage", target: "bagaż" },
    { source: "passport", target: "paszport", examples: ["Keep your passport safe."] },
  ],
};

const flatten = (node) =>
  node && typeof node === "object"
    ? (node.props?.children || []).flatMap(flatten)
    : typeof node === "string"
      ? [node]
      : [];

describe("pickSampleCard", () => {
  it("picks the same entry every time for the same deck", () => {
    expect(pickSampleCard(languagePackage, "travel-1")).toEqual(pickSampleCard(languagePackage, "travel-1"));
  });

  it("prefers a short word with an example", () => {
    const sample = pickSampleCard(languagePackage, "any");
    expect(["ticket", "passport"]).toContain(sample.front);
    expect(sample.example).not.toBe("");
  });

  it("falls back to a phrase when no word is short", () => {
    const sample = pickSampleCard(
      { deck: {}, words: [{ source: "What does AUTO_INCREMENT do?", target: "It numbers new rows." }] },
      "x",
    );
    expect(sample.front).toBe("What does AUTO_INCREMENT do?");
  });

  it("shows code for a programming deck", () => {
    const sample = pickSampleCard(
      {
        deck: { subject: "programming", subjectFields: { technology: "Rust" } },
        words: [{ source: "What is borrowing?", target: "A reference.", subjectFields: { code: "let r = &v;\nprintln!(\"{r}\");" } }],
      },
      "x",
    );
    expect(sample.subject).toBe("programming");
    expect(sample.code).toEqual(["let r = &v;", 'println!("{r}");']);
  });

  it("has nothing to show for a picture deck or an empty one", () => {
    expect(pickSampleCard({ deck: { pictureSide: "target" }, words: languagePackage.words }, "x")).toBeNull();
    expect(pickSampleCard({ deck: {}, words: [] }, "x")).toBeNull();
    expect(pickSampleCard(null, "x")).toBeNull();
  });
});

describe("resolveSideLabels", () => {
  it("names the languages of a language deck, the Hub's targets included", () => {
    const labels = resolveSideLabels(languagePackage, { source_language: "English", target_languages: ["Polish", "German"] });
    expect(labels).toMatchObject({ front: "English", back: "Polish", pair: ["English", "Polish", "German"] });
  });

  it("works from the Hub's record alone when the file did not load", () => {
    expect(resolveSideLabels(null, { source_language: "German", target_languages: ["Polish"] }).pair).toEqual(["German", "Polish"]);
  });
});

describe("the preview layout", () => {
  it("never lets a long name run past three lines' worth", () => {
    expect(titleSize("Dżuma")).toBeGreaterThan(titleSize("SQL – SELECT, JOIN, DDL, DML, Typy, Normalizacja"));
    expect(truncate("x".repeat(80), 64)).toHaveLength(64);
  });

  it("writes the deck's name, languages and counts", () => {
    const text = flatten(
      buildDeckOgTree({
        title: "Travel",
        labels: resolveSideLabels(languagePackage, { source_language: "English", target_languages: ["Polish"] }),
        tags: ["travel"],
        wordsCount: 4,
        downloadsCount: 1,
        sample: pickSampleCard(languagePackage, "x"),
        logoSrc: "data:image/png;base64,",
        brand: "liora",
      }),
    );
    expect(text).toEqual(expect.arrayContaining(["Travel", "English", "Polish", "4", "cards", "1", "download"]));
  });
});

describe("renderDeckImage", () => {
  it("draws a 1200×630 PNG with the shipped fonts", async () => {
    const png = await renderDeckImage({
      deck: { slug: "travel", title: "Podróże: Łódź i Kraków", source_language: "English", target_languages: ["Polish"], words_count: 4 },
      deckPackage: languagePackage,
    });
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  }, 20000);
});

describe("decks in other scripts", () => {
  it("draws Cyrillic, Vietnamese and the arrow from the shipped fonts, without a download", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      await renderDeckImage({
        deck: { slug: "ru", title: "Русский: Tiếng Việt", source_language: "Russian", target_languages: ["Polish"], words_count: 2 },
        deckPackage: { deck: { sourceLanguage: "Russian", targetLanguage: "Polish" }, words: [{ source: "спасибо", target: "dziękuję" }] },
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  }, 20000);

  it("asks for the Noto family of each script, with only the letters drawn", () => {
    expect(findScriptFonts("食べる 日本")).toEqual([{ family: "Noto Sans JP", text: "食べる日本" }]);
    expect(findScriptFonts("你好")).toEqual([{ family: "Noto Sans SC", text: "你好" }]);
    expect(findScriptFonts("감사 καλή ไทย")).toEqual([
      { family: "Noto Sans KR", text: "감사" },
      { family: "Noto Sans", text: "καλή" },
      { family: "Noto Sans Thai", text: "ไทย" },
    ]);
    expect(findScriptFonts("Привет, Łódź, cảm ơn")).toEqual([]);
  });

  it("leaves no stray separators when a script has to go", () => {
    expect(withoutComplexScript("Ελληνικά · العربية · ไทย")).toBe("Ελληνικά · ไทย");
    expect(withoutComplexScript("العربية · English")).toBe("English");
  });
});
