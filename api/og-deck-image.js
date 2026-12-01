import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { ImageResponse } from "@vercel/og";
import { BRAND_WORDMARK } from "../packages/shared/src/config/brand.js";
import { HUB_STORAGE_BUCKET } from "../packages/shared/src/config/hubRemoteImport.js";
import {
  createHubClient,
  loadDeckBySlug,
  loadLatestVersion,
  normalizeTextArray,
  resolveBaseUrl,
  resolveDeckSlug,
  toCleanString,
} from "./_deckShareMeta.js";
import { OG_HEIGHT, OG_WIDTH, buildDeckOgTree } from "./_og/deckOgLayout.js";
import { pickSampleCard, resolveSideLabels } from "./_og/deckSample.js";
import { COMPLEX_SCRIPT, loadScriptFonts } from "./_og/scriptFonts.js";

const FALLBACK_IMAGE = "/og/deck-share-preview.png";
const PACKAGE_TIMEOUT_MS = 2500;

// Each file is named in full so the bundler sees and ships it. Each subset
// has a name of its own: Satori keeps one font per name and weight, so
// subsets sharing "Nunito" would drop all but one (see deckOgLayout's stacks).
const FONT_FILES = [
  ["Nunito", 700, new URL("./_og/fonts/nunito-latin-700-normal.woff", import.meta.url)],
  ["Nunito Latin Ext", 700, new URL("./_og/fonts/nunito-latin-ext-700-normal.woff", import.meta.url)],
  ["Nunito Cyrillic", 700, new URL("./_og/fonts/nunito-cyrillic-700-normal.woff", import.meta.url)],
  ["Nunito", 800, new URL("./_og/fonts/nunito-latin-800-normal.woff", import.meta.url)],
  ["Nunito Latin Ext", 800, new URL("./_og/fonts/nunito-latin-ext-800-normal.woff", import.meta.url)],
  ["Nunito Cyrillic", 800, new URL("./_og/fonts/nunito-cyrillic-800-normal.woff", import.meta.url)],
  ["Nunito", 900, new URL("./_og/fonts/nunito-latin-900-normal.woff", import.meta.url)],
  ["Nunito Latin Ext", 900, new URL("./_og/fonts/nunito-latin-ext-900-normal.woff", import.meta.url)],
  ["Nunito Cyrillic", 900, new URL("./_og/fonts/nunito-cyrillic-900-normal.woff", import.meta.url)],
  ["Nunito Vietnamese", 700, new URL("./_og/fonts/nunito-vietnamese-700-normal.woff", import.meta.url)],
  ["Nunito Vietnamese", 800, new URL("./_og/fonts/nunito-vietnamese-800-normal.woff", import.meta.url)],
  ["Nunito Vietnamese", 900, new URL("./_og/fonts/nunito-vietnamese-900-normal.woff", import.meta.url)],
  ["JetBrains Mono", 500, new URL("./_og/fonts/jetbrains-mono-latin-500-normal.woff", import.meta.url)],
  ["JetBrains Mono Latin Ext", 500, new URL("./_og/fonts/jetbrains-mono-latin-ext-500-normal.woff", import.meta.url)],
  ["JetBrains Mono Cyrillic", 500, new URL("./_og/fonts/jetbrains-mono-cyrillic-500-normal.woff", import.meta.url)],
];
const LOGO_FILE = new URL("../public/icons/icon-192.png", import.meta.url);

let assets = null;

const loadAssets = () => {
  if (!assets) {
    assets = {
      fonts: FONT_FILES.map(([name, weight, url]) => ({ name, weight, style: "normal", data: readFileSync(url) })),
      logoSrc: `data:image/png;base64,${readFileSync(LOGO_FILE).toString("base64")}`,
    };
  }

  return assets;
};

// The deck's file, for the entry the card shows. A slow or missing file only
// costs the sample: the preview is drawn without it.
const loadDeckPackage = async (supabase, filePath) => {
  if (!supabase || !toCleanString(filePath)) {
    return null;
  }

  try {
    const { data, error } = await supabase.storage.from(HUB_STORAGE_BUCKET).createSignedUrl(filePath, 60);

    if (error || !data?.signedUrl) {
      return null;
    }

    const response = await fetch(data.signedUrl, { signal: AbortSignal.timeout(PACKAGE_TIMEOUT_MS) });
    return response.ok ? JSON.parse(await response.text()) : null;
  } catch {
    return null;
  }
};

// Every piece of text a tree draws, for the fonts it needs.
const collectText = (node) =>
  typeof node === "string"
    ? node
    : node && typeof node === "object"
      ? (node.props?.children || []).map(collectText).join("")
      : "";

const draw = async (tree, fonts) => {
  const image = new ImageResponse(tree, { width: OG_WIDTH, height: OG_HEIGHT, fonts });
  return Buffer.from(await image.arrayBuffer());
};

// What is left once those letters go: no doubled or dangling separators.
const withoutComplexScript = (value) =>
  typeof value === "string"
    ? value
        .replace(COMPLEX_SCRIPT, "")
        .replace(/(\s*[·,;:/|-]\s*){2,}/g, " · ")
        .replace(/^[\s·,;:/|-]+|[\s·,;:/|-]+$/g, "")
        .replace(/\s+/g, " ")
        .trim()
    : value;

export { withoutComplexScript };

export const renderDeckImage = async ({ deck, deckPackage }) => {
  const { fonts, logoSrc } = loadAssets();
  const build = (clean = (value) => value) => {
    const labels = resolveSideLabels(deckPackage, deck);
    const sample = pickSampleCard(deckPackage, deck?.slug || "");

    return buildDeckOgTree({
      title: clean(toCleanString(deck?.title)),
      labels: { ...labels, front: clean(labels.front), back: clean(labels.back), pair: labels.pair.map(clean).filter(Boolean) },
      tags: normalizeTextArray(deck?.tags).map(clean).filter(Boolean),
      wordsCount: Math.max(0, Number(deck?.words_count) || 0),
      downloadsCount: Math.max(0, Number(deck?.downloads_count) || 0),
      sample: sample && { ...sample, front: clean(sample.front), back: clean(sample.back), example: clean(sample.example) },
      logoSrc,
      brand: BRAND_WORDMARK,
    });
  };

  const tree = build();

  try {
    return await draw(tree, [...fonts, ...(await loadScriptFonts(collectText(tree)))]);
  } catch {
    // Satori cannot always join right-to-left scripts; the deck still gets
    // its own picture, without those letters.
    const plain = build(withoutComplexScript);
    return draw(plain, [...fonts, ...(await loadScriptFonts(collectText(plain)))]);
  }
};

export default async function handler(request, response) {
  const baseUrl = resolveBaseUrl(request);
  const deckSlug = resolveDeckSlug(request, baseUrl).toLowerCase();

  try {
    const supabase = createHubClient();
    const deck = await loadDeckBySlug(deckSlug, supabase);

    if (!deck) {
      response.writeHead(302, { Location: FALLBACK_IMAGE });
      response.end();
      return;
    }

    const version = await loadLatestVersion(deck.id, supabase);
    const deckPackage = await loadDeckPackage(supabase, version?.file_path);
    const png = await renderDeckImage({ deck, deckPackage });

    response.setHeader("Content-Type", "image/png");
    // The URL carries the deck's version, so a new version is a new image;
    // a day of caching only lets the counts lag.
    response.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
    response.status(200).send(png);
  } catch {
    response.writeHead(302, { Location: FALLBACK_IMAGE });
    response.end();
  }
}
