// A Hub deck's words as its page lists them, without React: what the
// chips narrow by, which words a chip and a search keep, and their order.

export const HUB_WORD_SORTS = ["deck", "az", "level"];
export const WORDS_PAGE = 50;

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const clean = (value) => (typeof value === "string" ? value.trim() : "");

const levelOf = (word) => clean(word?.level).toUpperCase();

/**
 * The chips above the list: the deck's levels when it has more than one,
 * otherwise its parts of speech when it has more than one, otherwise none.
 */
export const buildWordFacet = (words = []) => {
  const count = (pick) => {
    const counts = new Map();
    words.forEach((word) => {
      const value = pick(word);
      if (value) counts.set(value, (counts.get(value) || 0) + 1);
    });
    return counts;
  };

  const levels = count(levelOf);

  if (levels.size > 1) {
    const rank = (value) => (LEVELS.includes(value) ? LEVELS.indexOf(value) : LEVELS.length);
    return {
      kind: "level",
      options: [...levels.entries()]
        .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
        .map(([value, total]) => ({ value, count: total })),
    };
  }

  const parts = count((word) => clean(word?.part_of_speech));

  if (parts.size > 1) {
    return {
      kind: "partOfSpeech",
      options: [...parts.entries()]
        .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
        .map(([value, total]) => ({ value, count: total })),
    };
  }

  return { kind: null, options: [] };
};

export const matchesFacet = (word, kind, value) => {
  if (!kind || !value) return true;
  return kind === "level" ? levelOf(word) === value : clean(word?.part_of_speech) === value;
};

export const matchesWordQuery = (word, query) => {
  const needle = clean(query).toLowerCase();

  if (!needle) return true;

  return [word?.source, word?.target, word?.tertiary, word?.image?.alt, ...(Array.isArray(word?.tags) ? word.tags : [])]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(needle));
};

export const filterHubWords = (words, { kind = null, facet = "", query = "" } = {}) =>
  words.filter((word) => matchesFacet(word, kind, facet) && matchesWordQuery(word, query));

const sortKey = (word) => String(word?.source || word?.image?.alt || word?.target || "");

export const sortHubWords = (words, sort, locale) => {
  if (!HUB_WORD_SORTS.includes(sort) || sort === "deck") return words;

  const collator = new Intl.Collator(locale || undefined, { sensitivity: "base", numeric: true });
  const byName = (a, b) => collator.compare(sortKey(a), sortKey(b));

  if (sort === "az") return [...words].sort(byName);

  // Easiest first; words without a level after the rest.
  const rank = (word) => {
    const index = LEVELS.indexOf(levelOf(word));
    return index === -1 ? LEVELS.length : index;
  };

  return [...words].sort((a, b) => rank(a) - rank(b) || byName(a, b));
};
