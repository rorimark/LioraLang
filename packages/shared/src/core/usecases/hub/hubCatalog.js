// How the Hub's list is ordered and narrowed, without the network: the sort
// orders the query uses, the filter values it may carry, the facets the
// filters offer, and the list's state as it is kept in the address bar.

export const HUB_SORT_KEYS = ["popular", "newest", "largest", "az"];
export const HUB_PAGE_SIZE = 12;

// Each sort, as the columns the query orders by; ties go to the newest.
export const HUB_DECK_SORTS = {
  popular: [
    ["downloads_count", { ascending: false, nullsFirst: false }],
    ["created_at", { ascending: false }],
  ],
  newest: [["created_at", { ascending: false }]],
  largest: [
    ["words_count", { ascending: false, nullsFirst: false }],
    ["created_at", { ascending: false }],
  ],
  az: [
    ["title", { ascending: true }],
    ["created_at", { ascending: false }],
  ],
};

const clean = (value) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

/**
 * A language or topic as a PostgREST filter value. Quoted, so spaces and
 * punctuation stay part of the value; quotes and backslashes, which would
 * end the quoting, are dropped. Empty means no filter.
 */
export const toFilterValue = (value) => {
  const text = clean(value).replace(/["\\{}]/g, "").slice(0, 80);
  return text ? `"${text}"` : "";
};

const countInto = (map, value) => {
  const text = clean(value);

  if (!text) {
    return;
  }

  // One entry per spelling a reader would call the same: "SQL" and "sql".
  const key = text.toLowerCase();
  const entry = map.get(key);

  if (entry) {
    entry.count += 1;
  } else {
    map.set(key, { value: text, count: 1 });
  }
};

const byCountThenName = (first, second) =>
  second.count - first.count || first.value.localeCompare(second.value);

/**
 * The languages and topics of the published decks, most common first.
 * A language counts once per deck, whichever side it is on. Topics shared
 * by a single deck are left out: as a filter they would only find that deck.
 */
export const buildHubDeckFacets = (rows = []) => {
  const languages = new Map();
  const tags = new Map();

  rows.forEach((row) => {
    const deckLanguages = new Set(
      [row?.source_language, ...(Array.isArray(row?.target_languages) ? row.target_languages : [])]
        .map(clean)
        .filter(Boolean),
    );
    deckLanguages.forEach((language) => countInto(languages, language));

    const deckTags = new Map();
    (Array.isArray(row?.tags) ? row.tags : []).forEach((tag) => {
      const text = clean(tag);
      if (text && !deckTags.has(text.toLowerCase())) deckTags.set(text.toLowerCase(), text);
    });
    deckTags.forEach((tag) => countInto(tags, tag));
  });

  return {
    languages: [...languages.values()].sort(byCountThenName),
    tags: [...tags.values()].filter((tag) => tag.count > 1).sort(byCountThenName),
  };
};

// The list's state as the address bar keeps it, so a reload, the back
// button and a shared link all land on the same list.
export const readHubListParams = (searchParams) => {
  const get = (key) => clean(searchParams?.get?.(key) || "");
  const sort = get("sort");
  const page = Number.parseInt(get("page"), 10);

  return {
    search: get("q"),
    language: get("lang"),
    tag: get("topic"),
    sort: HUB_SORT_KEYS.includes(sort) ? sort : "popular",
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
};

export const writeHubListParams = ({ search = "", language = "", tag = "", sort = "popular", page = 1 } = {}) => {
  const params = new URLSearchParams();

  if (clean(search)) params.set("q", clean(search));
  if (clean(language)) params.set("lang", clean(language));
  if (clean(tag)) params.set("topic", clean(tag));
  if (sort && sort !== "popular" && HUB_SORT_KEYS.includes(sort)) params.set("sort", sort);
  if (Number(page) > 1) params.set("page", String(Math.trunc(Number(page))));

  return params;
};
