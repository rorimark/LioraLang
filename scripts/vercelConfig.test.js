import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import { READY_LOCALES } from "../packages/shared/src/lib/i18n/locales.js";
import { PREVIEW_CRAWLER_PATTERN } from "../api/share-deck.js";

// Every language of the landing has a static page (scripts/prerender-landing.mjs)
// that Vercel must serve at /xx; anything else is the app.
const config = JSON.parse(readFileSync(path.resolve(process.cwd(), "vercel.json"), "utf8"));

describe("vercel.json", () => {
  it("serves the static landing for every language but English", () => {
    const rule = config.rewrites.find((item) => item.destination === "/:locale/index.html");
    const listed = rule.source.match(/\(([^)]+)\)/)[1].split("|").sort();
    const expected = READY_LOCALES.map((item) => item.code).filter((code) => code !== "en").sort();

    expect(listed).toEqual(expected);
  });

  it("serves the app's shell for everything else, last", () => {
    expect(config.rewrites.at(-1)).toEqual({ source: "/(.*)", destination: "/app.html" });
  });

  // Link previews of a Hub deck work from the address bar too: crawlers that
  // open /app/browse/<slug> get the page with the deck's preview tags.
  describe("deck links for crawlers", () => {
    const rule = config.rewrites.find((item) => item.source === "/app/browse/:deckSlug");
    const vercelPattern = new RegExp(`^${rule.has[0].value}$`);
    const crawlers = [
      "TelegramBot (like TwitterBot)",
      "Twitterbot/1.0",
      "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
      "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
      "WhatsApp/2.23.20.0",
      "LinkedInBot/1.0 (compatible; Mozilla/5.0)",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    ];
    const browsers = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
      "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
    ];

    it("sends the common preview crawlers to the share page", () => {
      crawlers.forEach((agent) => expect(vercelPattern.test(agent), agent).toBe(true));
    });

    it("leaves people's browsers on the app", () => {
      browsers.forEach((agent) => expect(vercelPattern.test(agent), agent).toBe(false));
    });

    it("never sends a reader the share page would send straight back", () => {
      [...crawlers, "SomePreview/1.0", "Mastodon/4.2", "Embedly", "Pinterestbot"].forEach((agent) => {
        if (vercelPattern.test(agent)) {
          expect(PREVIEW_CRAWLER_PATTERN.test(agent), agent).toBe(true);
        }
      });
    });

    it("comes before the app's shell", () => {
      expect(config.rewrites.indexOf(rule)).toBeLessThan(config.rewrites.length - 1);
    });
  });
});
