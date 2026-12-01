// The shipped Nunito covers Latin, Cyrillic and Vietnamese. A deck in another
// script gets its letters from the matching Noto Sans on Google Fonts, in
// the weights the preview uses and cut down to the characters it draws, so
// a Japanese title is as heavy as a Polish one and the download stays small.

const GOOGLE_FONTS_CSS = "https://fonts.googleapis.com/css2";
// An old Safari: Google Fonts then answers with TrueType, which Satori reads.
const TRUETYPE_AGENT =
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1";
const WEIGHTS = [700, 900];
const FETCH_TIMEOUT_MS = 2500;

const KANA = /[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9f]/;
const CJK = /[\u3000-\u303f\u3040-\u30ff\u31f0-\u31ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;

// Each script: which characters belong to it and which family draws them.
// Japanese and Chinese share their ideographs; kana anywhere in the picture
// means Japanese.
const SCRIPTS = [
  { id: "korean", family: "Noto Sans KR", test: /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/ },
  { id: "greek", family: "Noto Sans", test: /[\u0370-\u03ff\u1f00-\u1fff]/ },
  { id: "armenian", family: "Noto Sans Armenian", test: /[\u0530-\u058f]/ },
  { id: "hebrew", family: "Noto Sans Hebrew", test: /[\u0590-\u05ff\ufb1d-\ufb4f]/ },
  { id: "arabic", family: "Noto Sans Arabic", test: /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/ },
  { id: "devanagari", family: "Noto Sans Devanagari", test: /[\u0900-\u097f]/ },
  { id: "bengali", family: "Noto Sans Bengali", test: /[\u0980-\u09ff]/ },
  { id: "tamil", family: "Noto Sans Tamil", test: /[\u0b80-\u0bff]/ },
  { id: "thai", family: "Noto Sans Thai", test: /[\u0e00-\u0e7f]/ },
  { id: "georgian", family: "Noto Sans Georgian", test: /[\u10a0-\u10ff\u2d00-\u2d2f]/ },
];

/**
 * The fonts a text needs beyond the shipped ones: one entry per family,
 * with the characters it has to draw.
 */
export const findScriptFonts = (text) => {
  const value = String(text || "");
  const groups = new Map();
  const add = (family, char) => {
    if (!groups.has(family)) groups.set(family, new Set());
    groups.get(family).add(char);
  };
  const cjkFamily = KANA.test(value) ? "Noto Sans JP" : "Noto Sans SC";

  for (const char of value) {
    if (CJK.test(char)) {
      add(cjkFamily, char);
      continue;
    }

    const script = SCRIPTS.find((item) => item.test.test(char));
    if (script) add(script.family, char);
  }

  return [...groups.entries()].map(([family, chars]) => ({ family, text: [...chars].join("") }));
};

const cache = new Map();

const fetchWithTimeout = (url, options = {}) => fetch(url, { ...options, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });

const loadFont = async (family, weight, text) => {
  const key = `${family}|${weight}|${text}`;

  if (!cache.has(key)) {
    const request = (async () => {
      const params = new URLSearchParams({ family: `${family}:wght@${weight}`, text });
      const css = await (await fetchWithTimeout(`${GOOGLE_FONTS_CSS}?${params}`, { headers: { "User-Agent": TRUETYPE_AGENT } })).text();
      const source = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/);

      if (!source) throw new Error(`No TrueType source for ${family}`);

      const response = await fetchWithTimeout(source[1]);
      if (!response.ok) throw new Error(`Font download failed: ${response.status}`);
      return { name: family, weight, style: "normal", data: await response.arrayBuffer() };
    })();

    // A failure is not kept: the next preview may reach Google Fonts.
    cache.set(key, request);
    request.catch(() => cache.delete(key));
  }

  return cache.get(key);
};

/**
 * Downloads the extra fonts a text needs. A font that does not arrive is
 * left out; the preview is still drawn, with those letters missing.
 */
export const loadScriptFonts = async (text) => {
  const needed = findScriptFonts(text);
  const results = await Promise.allSettled(
    needed.flatMap(({ family, text: chars }) => WEIGHTS.map((weight) => loadFont(family, weight, chars))),
  );

  return results.filter((result) => result.status === "fulfilled").map((result) => result.value);
};

// Letters the preview cannot draw reliably: right-to-left scripts that need
// joining. Removed only on the second attempt, after a first one failed.
export const COMPLEX_SCRIPT = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/g;
