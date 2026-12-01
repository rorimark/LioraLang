// The link preview of a Hub deck, as a tree Satori draws: the deck's name
// and languages on the left, and on the right a card from the deck lying on
// the desk the way Learn shows it, its answer underneath, and the four grades.
// Colours follow the app's light theme (packages/shared/src/config/variables.css).

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const C = {
  desk: "#e9eef8",
  ink: "#1f2737",
  muted: "#5f6879",
  subtle: "#858da0",
  primary: "#2563eb",
  primaryEdge: "#1a47b8",
  border: "#cfd4df",
  paper: "#ffffff",
  label: "#f1f4fa",
  rule: "rgba(37, 99, 235, 0.1)",
  headerRule: "rgba(255, 90, 95, 0.6)",
  code: "#172138",
  codeEdge: "#0e1527",
  codeText: "#e7edfb",
  codeGutter: "rgba(231, 237, 251, 0.34)",
  codeAccent: "#7aa2ff",
};

const GRADES = [
  ["Again", "#ff5a5f", "#d93d42"],
  ["Hard", "#ffb400", "#d69500"],
  ["Good", "#2563eb", "#1a47b8"],
  ["Easy", "#2fbf52", "#22963f"],
];

// Every subset of the shipped fonts, in order; the Noto families a deck in
// another script needs come after these on their own.
export const UI_FONT = "Nunito, Nunito Latin Ext, Nunito Cyrillic, Nunito Vietnamese";
export const MONO_FONT = "JetBrains Mono, JetBrains Mono Latin Ext, JetBrains Mono Cyrillic";

// How far a 24 px label sits above the bottom of its box, less than a
// 46 px number does; lifting it by the difference puts both on one
// baseline (measured, since Satori's baseline alignment overshoots).
const STAT_LABEL_LIFT = 7;

const SHADOW = "0 1px 0 rgba(16, 24, 40, 0.04), 0 26px 48px -24px rgba(16, 24, 40, 0.38)";

// A Satori node. Every element is a flex box, as Satori requires for more
// than one child.
const h = (style, ...children) => ({
  type: "div",
  props: {
    style: { display: "flex", ...style },
    children: children.flat().filter((child) => child !== null && child !== false && child !== undefined && child !== ""),
  },
});

const img = (style, src) => ({ type: "img", props: { src, style } });

// The arrow between two languages, drawn rather than typed: none of the
// shipped font subsets has "→", and a borrowed one would not match.
const arrow = (size, color) =>
  img(
    { width: size, height: size },
    `data:image/svg+xml;base64,${btoa(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg>`,
    )}`,
  );

export const truncate = (value, max) => {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
};

// The name sets the size: short names large, long ones smaller, never more
// than three lines.
export const titleSize = (title) => {
  const length = title.length;
  if (length <= 18) return 80;
  if (length <= 30) return 68;
  if (length <= 46) return 58;
  return 48;
};

// A key, as the app draws its controls: a 2 px border and a deeper bottom edge.
const key = (text, { mono = false } = {}) =>
  h(
    {
      alignItems: "center",
      padding: "6px 16px 5px",
      borderRadius: 14,
      border: `2px solid ${C.border}`,
      borderBottomWidth: 5,
      background: C.paper,
      fontFamily: mono ? MONO_FONT : UI_FONT,
      fontWeight: mono ? 500 : 800,
      fontSize: 25,
      color: C.ink,
    },
    truncate(text, 22),
  );

const sideLabel = (text, { dark = false } = {}) =>
  h(
    {
      padding: "5px 12px",
      borderRadius: 999,
      background: dark ? "rgba(255, 255, 255, 0.16)" : C.label,
      color: dark ? "rgba(255, 255, 255, 0.86)" : C.muted,
      fontSize: 15,
      fontWeight: 800,
      letterSpacing: 2,
      textTransform: "uppercase",
    },
    truncate(text, 20),
  );

// Short words large; phrases and questions wrap in smaller type.
const wordSize = (text, base) => {
  const length = text.length;
  if (length <= 10) return base;
  if (length <= 16) return base * 0.8;
  if (length <= 26) return base * 0.62;
  if (length <= 50) return base * 0.48;
  return base * 0.4;
};

// ——— the cards ———

const indexCard = ({ label, word, example }) =>
  h(
    {
      position: "absolute",
      left: 0,
      top: 0,
      width: 440,
      height: 282,
      flexDirection: "column",
      borderRadius: 26,
      border: `2px solid ${C.border}`,
      borderBottomWidth: 6,
      background: C.paper,
      boxShadow: SHADOW,
      overflow: "hidden",
    },
    // The ruled lines and the red line under the head, as on an index card.
    ...Array.from({ length: 6 }, (_, index) =>
      h({ position: "absolute", left: 0, right: 0, top: 104 + index * 36, height: 2, background: C.rule }),
    ),
    h({ position: "absolute", left: 0, right: 0, top: 66, height: 2, background: C.headerRule }),
    h({ position: "absolute", left: 22, top: 18 }, sideLabel(label)),
    h(
      { position: "absolute", left: 30, right: 30, top: 78, bottom: example ? 64 : 24, alignItems: "center", justifyContent: "center" },
      h(
        { fontSize: wordSize(word, 58), lineHeight: 1.12, fontWeight: 900, color: C.ink, letterSpacing: word.length <= 16 ? -1 : 0, textAlign: "center" },
        truncate(word, 90),
      ),
    ),
    example
      ? h(
          { position: "absolute", left: 30, right: 30, bottom: 22, justifyContent: "center", fontSize: 19, fontWeight: 700, color: C.subtle, textAlign: "center" },
          truncate(example, 60),
        )
      : null,
  );

const codeCard = ({ label, word, code }) =>
  h(
    {
      position: "absolute",
      left: 0,
      top: 0,
      width: 440,
      height: 282,
      flexDirection: "column",
      padding: "18px 24px 20px",
      borderRadius: 26,
      border: `2px solid ${C.codeEdge}`,
      borderBottomWidth: 6,
      background: C.code,
      boxShadow: SHADOW,
      overflow: "hidden",
    },
    h({}, sideLabel(label, { dark: true })),
    h({ marginTop: 14, fontSize: 24, lineHeight: 1.2, fontWeight: 800, color: C.codeText }, truncate(word, code.length > 0 ? 64 : 110)),
    code.length > 0
      ? h(
          { marginTop: 14, flexDirection: "column", fontFamily: MONO_FONT, fontSize: 18, lineHeight: 1.45, color: C.codeText },
          ...code.slice(0, 4).map((line, index) =>
            h(
              {},
              h({ width: 30, color: C.codeGutter }, String(index + 1)),
              h({ color: index === 0 ? C.codeAccent : C.codeText }, truncate(line, 34) || " "),
            ),
          ),
        )
      : null,
  );

// The answer lies under the card, so its words sit at the top, where they
// show above the card on top of it.
const answerCard = ({ label, word, long }) =>
  h(
    {
      position: "absolute",
      left: 0,
      top: 0,
      width: 400,
      height: 262,
      flexDirection: "column",
      padding: "18px 24px 26px",
      borderRadius: 26,
      border: `2px solid ${C.primaryEdge}`,
      borderBottomWidth: 6,
      background: C.primary,
      boxShadow: SHADOW,
    },
    h({}, sideLabel(label, { dark: true })),
    h(
      {
        marginTop: 10,
        fontSize: long ? 21 : Math.min(40, wordSize(word, 44)),
        lineHeight: long ? 1.2 : 1.05,
        fontWeight: long ? 800 : 900,
        color: "#ffffff",
        letterSpacing: long ? 0 : -0.5,
        justifyContent: "flex-end",
        textAlign: "right",
        maxWidth: 320,
        alignSelf: "flex-end",
      },
      truncate(word, long ? 38 : 24),
    ),
  );

// A card with nothing to sample: the deck's name and languages, so the right
// side still says what is inside.
const coverCard = ({ label, pair }) =>
  h(
    {
      position: "absolute",
      left: 0,
      top: 0,
      width: 440,
      height: 282,
      flexDirection: "column",
      justifyContent: "flex-end",
      padding: "26px 30px",
      borderRadius: 26,
      border: `2px solid ${C.border}`,
      borderBottomWidth: 6,
      background: C.paper,
      boxShadow: SHADOW,
    },
    h({ position: "absolute", left: 22, top: 18 }, sideLabel(label)),
    h(
      { alignItems: "center", flexWrap: "wrap", gap: 12, fontSize: 40, lineHeight: 1.08, fontWeight: 900, color: C.ink },
      ...pair.slice(0, 2).flatMap((name, index) => [index > 0 ? arrow(32, C.subtle) : null, h({}, truncate(name, 18))]),
    ),
  );

const gradeKeys = () =>
  h(
    { gap: 12 },
    ...GRADES.map(([name, fill, edge]) =>
      h(
        {
          width: 104,
          height: 52,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 14,
          background: fill,
          border: `2px solid ${edge}`,
          borderBottomWidth: 5,
          color: "#ffffff",
          fontSize: 21,
          fontWeight: 800,
        },
        name,
      ),
    ),
  );

// ——— the whole picture ———

export const buildDeckOgTree = ({ title, labels, tags, wordsCount, downloadsCount, sample, logoSrc, brand }) => {
  const safeTitle = truncate(title, 64) || "Community deck";
  const isCode = sample?.subject === "programming";
  // "cards", whatever the subject: a deck of definitions or questions is
  // not a list of words.
  const unit = wordsCount === 1 ? "card" : "cards";
  const longAnswer = Boolean(sample) && (sample.subject !== "language" || sample.back.length > 24);

  const front = !sample
    ? coverCard({ label: labels.front || brand, pair: labels.pair })
    : isCode
      ? codeCard({ label: labels.front, word: sample.front, code: sample.code })
      : indexCard({ label: labels.front, word: sample.front, example: sample.example });

  return h(
    { width: OG_WIDTH, height: OG_HEIGHT, position: "relative", background: C.desk, fontFamily: UI_FONT, color: C.ink },

    // Left: whose deck this is and what it holds.
    h(
      { position: "absolute", left: 72, top: 60, width: 560, height: 510, flexDirection: "column", justifyContent: "space-between" },
      h(
        { alignItems: "center", gap: 14 },
        img({ width: 50, height: 50 }, logoSrc),
        h({ fontSize: 34, fontWeight: 900, color: C.primary, letterSpacing: -0.5 }, brand),
        // Set on the name's baseline: centred, the smaller note would float
        // above it. (Satori's own baseline alignment overshoots.)
        h({ marginLeft: 6, marginTop: 7, fontSize: 22, fontWeight: 800, color: C.subtle }, "Community deck"),
      ),
      h(
        { flexDirection: "column" },
        h({ fontSize: titleSize(safeTitle), lineHeight: 1.03, fontWeight: 900, letterSpacing: -2, color: C.ink }, safeTitle),
        labels.pair.length > 0
          ? h(
              { marginTop: 26, alignItems: "center", gap: 12, flexWrap: "wrap" },
              ...labels.pair.slice(0, 3).flatMap((name, index) => [
                index === 1 ? arrow(26, C.subtle) : index > 1 ? h({ fontSize: 28, fontWeight: 900, color: C.subtle }, "·") : null,
                key(name),
              ]),
            )
          : null,
        tags.length > 0
          ? h({ marginTop: 18, fontSize: 22, fontWeight: 800, color: C.muted }, truncate(tags.slice(0, 4).join("  ·  "), 46))
          : null,
      ),
      h(
        { alignItems: "flex-end", gap: 34 },
        wordsCount > 0
          ? h(
              { alignItems: "flex-end", gap: 10 },
              h({ fontSize: 46, fontWeight: 900, color: C.ink }, String(wordsCount)),
              h({ marginBottom: STAT_LABEL_LIFT, fontSize: 24, fontWeight: 800, color: C.muted }, unit),
            )
          : null,
        downloadsCount > 0
          ? h(
              { alignItems: "flex-end", gap: 10 },
              h({ fontSize: 46, fontWeight: 900, color: C.ink }, String(downloadsCount)),
              h({ marginBottom: STAT_LABEL_LIFT, fontSize: 24, fontWeight: 800, color: C.muted }, downloadsCount === 1 ? "download" : "downloads"),
            )
          : null,
      ),
    ),

    // Right: the answer underneath, the card on top, the grades below.
    sample
      ? h(
          { position: "absolute", left: 750, top: 62, width: 400, height: 262, transform: "rotate(6deg)" },
          answerCard({ label: labels.back, word: sample.back, long: longAnswer }),
        )
      : null,
    h({ position: "absolute", left: 646, top: 184, width: 440, height: 282, transform: "rotate(-4deg)" }, front),
    h({ position: "absolute", left: 672, top: 518 }, gradeKeys()),
  );
};
