// What the link preview of a Hub deck shows on its two cards: one real entry
// from the deck, picked the same way every time for the same deck, so a
// preview never changes between two shares of one version.

const clean = (value) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

const firstExample = (word) => {
  const examples = [...(Array.isArray(word?.examples) ? word.examples : []), word?.example].map(clean);
  return examples.find((example) => example.length > 0 && example.length <= 72) || "";
};

// A small, stable number from a string, so the choice depends only on the deck.
export const hashString = (value) => {
  let hash = 2166136261;

  for (const char of String(value)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  return hash;
};

export const resolveSubject = (deck) => clean(deck?.subject).toLowerCase() || "language";

const toCodeLines = (code) =>
  clean(code) === ""
    ? []
    : String(code)
        .replace(/\t/g, "  ")
        .split(/\r?\n/)
        .map((line) => line.replace(/\s+$/, ""))
        .filter((line, index, lines) => line.length > 0 || (index > 0 && index < lines.length - 1));

const fitsLanguageCard = (word) => {
  const source = clean(word?.source);
  const target = clean(word?.target);
  return source.length >= 2 && source.length <= 18 && target.length >= 1 && target.length <= 24;
};

// A question with any answer: a long answer is cut short on the card.
const fitsQuestionCard = (word) => {
  const source = clean(word?.source);
  const target = clean(word?.target);
  return source.length >= 2 && source.length <= 90 && target.length >= 1;
};

const hasShortAnswer = (word) => clean(word?.target).length <= 60;

/**
 * Picks the entry the preview shows and shapes it for the card.
 * Returns null when the deck has nothing that fits, and the preview then
 * shows the deck's languages instead of an entry.
 */
export const pickSampleCard = (deckPackage, seed = "") => {
  const deck = deckPackage?.deck || {};
  const words = Array.isArray(deckPackage?.words) ? deckPackage.words : [];
  const subject = resolveSubject(deck);
  const pictureSide = clean(deck.pictureSide);

  // A picture side has nothing a text preview could draw.
  if (pictureSide) {
    return null;
  }

  // Language decks prefer a short word and its translation; failing that, a
  // phrase or a question fits the card in smaller type.
  const short = subject === "language" ? words.filter(fitsLanguageCard) : [];
  const questions = words.filter(fitsQuestionCard);
  const brief = questions.filter(hasShortAnswer);
  const candidates = short.length > 0 ? short : brief.length > 0 ? brief : questions;

  if (candidates.length === 0) {
    return null;
  }

  // Entries with an example (or code) read better on a card; use them when there are any.
  const richer = candidates.filter((word) =>
    subject === "programming" ? toCodeLines(word?.subjectFields?.code).length > 0 : firstExample(word),
  );
  const pool = richer.length > 0 ? richer : candidates;
  const word = pool[hashString(seed) % pool.length];

  return {
    subject,
    front: clean(word.source),
    back: clean(word.target),
    example: subject === "language" ? firstExample(word) : "",
    code: subject === "programming" ? toCodeLines(word?.subjectFields?.code).slice(0, 5) : [],
  };
};

// The labels above each side: the languages for a language deck, the
// technology for a programming deck.
export const resolveSideLabels = (deckPackage, hubDeck) => {
  const deck = deckPackage?.deck || {};
  const subject = resolveSubject(deck);
  const source = clean(deck.sourceLanguage) || clean(hubDeck?.source_language);
  const targets = Array.isArray(hubDeck?.target_languages) ? hubDeck.target_languages.map(clean).filter(Boolean) : [];
  const target = clean(deck.targetLanguage) || targets[0] || "";

  if (subject === "programming") {
    const technology = clean(deck?.subjectFields?.technology);
    return { subject, front: technology || "Question", back: "Answer", pair: [technology, clean(deck?.subjectFields?.contentLanguage)].filter(Boolean) };
  }

  if (subject !== "language") {
    return { subject, front: "Question", back: "Answer", pair: [source, target].filter(Boolean) };
  }

  return { subject, front: source, back: target, pair: [source, ...targets.filter((item) => item !== source)].filter(Boolean) };
};
