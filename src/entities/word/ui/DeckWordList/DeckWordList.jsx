import { memo, useId } from "react";
import { FiChevronDown } from "react-icons/fi";
import { useI18n } from "@shared/lib/i18n";
import { WordImage } from "../WordImage/WordImage";
import "./DeckWordList.css";

const parseTags = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);

  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

const toExamples = (word) => {
  const seen = new Set();
  return [...(Array.isArray(word?.examples) ? word.examples : []), word?.example]
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item && !seen.has(item) && seen.add(item));
};

// A picture side: the stored picture, or one a preview brought along.
const WordSide = memo(({ word, fallbackAlt, size = "thumb", imageSources }) => {
  const src = imageSources?.get(word.image?.assetId) || "";

  if (word.image && (!imageSources || src)) {
    return (
      <span className={`deck-word-view__picture deck-word-view__picture--${size}`}>
        <WordImage
          image={word.image}
          src={src}
          alt={word.image.alt || fallbackAlt}
          variant={size === "thumb" ? "thumb" : "full"}
        />
      </span>
    );
  }

  return <span className="deck-word-view__text">—</span>;
});

WordSide.displayName = "WordSide";

// An open word is shown as its card: the front, the back, what is known
// about the word, and whatever the page adds below (how it has gone so far).
export const DeckWordCard = memo(({ word, labels, pictureSide, usesWordLevels, imageSources, details = null }) => {
  const { t, partOfSpeechName } = useI18n();
  const examples = toExamples(word);
  const tags = parseTags(word.tags);
  const facts = [
    usesWordLevels && word.level ? word.level : "",
    word.part_of_speech ? partOfSpeechName(word.part_of_speech) : "",
  ].filter(Boolean);

  return (
    <div className="deck-word-card">
      <div className="deck-word-card__faces">
        <div className="deck-word-card__face deck-word-card__face--front">
          <span className="deck-word-card__label">{labels.front}</span>
          <div className="deck-word-card__content">
            {pictureSide === "source" ? (
              <WordSide word={word} fallbackAlt={word.target} size="full" imageSources={imageSources} />
            ) : (
              <p className="deck-word-card__word">{word.source}</p>
            )}
          </div>
        </div>
        <div className="deck-word-card__face deck-word-card__face--back">
          <span className="deck-word-card__label">{labels.back}</span>
          <div className="deck-word-card__content">
            {pictureSide === "target" ? (
              <WordSide word={word} fallbackAlt={word.source} size="full" imageSources={imageSources} />
            ) : (
              <p className="deck-word-card__word">{word.target}</p>
            )}
            {labels.tertiary && word.tertiary ? (
              <p className="deck-word-card__extra">
                <span>{labels.tertiary}</span> {word.tertiary}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <dl className="deck-word-card__details">
        {examples.length > 0 ? (
          <div className="deck-word-card__row deck-word-card__row--wide">
            <dt>{t("flashcard.examples")}</dt>
            <dd>
              <ul className="deck-word-card__examples">
                {examples.map((example) => (
                  <li key={example}>{example}</li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
        {facts.length > 0 ? (
          <div className="deck-word-card__row">
            <dt>{t("deck.word.about")}</dt>
            <dd>{facts.join(" · ")}</dd>
          </div>
        ) : null}
        {tags.length > 0 ? (
          <div className="deck-word-card__row">
            <dt>{t("deck.word.tags")}</dt>
            <dd>
              <ul className="deck-word-card__tags">
                {tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
        {details}
      </dl>
    </div>
  );
});

DeckWordCard.displayName = "DeckWordCard";

const DeckWordRow = memo(({ word, isOpen, onToggle, labels, pictureSide, usesWordLevels, imageSources, renderLead, renderNote, renderDetails }) => {
  const cardId = useId();

  return (
    <li className={`deck-word-view${isOpen ? " is-open" : ""}`}>
      <button
        type="button"
        className="deck-word-view__row"
        onClick={() => onToggle(word.id)}
        aria-expanded={isOpen}
        aria-controls={cardId}
      >
        <span className="deck-word-view__lead">{renderLead ? renderLead(word) : null}</span>
        <span className="deck-word-view__side deck-word-view__side--front">
          {pictureSide === "source" ? (
            <WordSide word={word} fallbackAlt={word.target} imageSources={imageSources} />
          ) : (
            <span className="deck-word-view__text deck-word-view__text--front">{word.source}</span>
          )}
        </span>
        <span className="deck-word-view__side deck-word-view__side--back">
          {pictureSide === "target" ? (
            <WordSide word={word} fallbackAlt={word.source} imageSources={imageSources} />
          ) : (
            <span className="deck-word-view__text">{word.target}</span>
          )}
        </span>
        {/* The extra language has a column of its own. */}
        {labels.tertiary ? (
          <span className={`deck-word-view__side deck-word-view__side--extra${word.tertiary ? "" : " is-empty"}`}>
            <span className="deck-word-view__text">{word.tertiary || "—"}</span>
          </span>
        ) : null}
        {renderNote ? renderNote(word) : <span className="deck-word-view__when" />}
        <FiChevronDown className="deck-word-view__chevron" aria-hidden />
      </button>
      {isOpen ? (
        <div id={cardId}>
          <DeckWordCard
            word={word}
            labels={labels}
            pictureSide={pictureSide}
            usesWordLevels={usesWordLevels}
            imageSources={imageSources}
            details={renderDetails ? renderDetails(word) : null}
          />
        </div>
      ) : null}
    </li>
  );
});

DeckWordRow.displayName = "DeckWordRow";

/**
 * A deck's words as rows that open into cards. The page decides what the
 * row starts and ends with (`renderLead`, `renderNote`) and what the open
 * card adds (`renderDetails`); `imageSources` shows pictures a preview
 * carries instead of stored ones.
 */
export const DeckWordList = memo(({
  words,
  labels,
  noteLabel = "",
  pictureSide = "",
  usesWordLevels = true,
  openWordId = null,
  onToggle,
  imageSources = null,
  renderLead,
  renderNote,
  renderDetails,
}) => {
  const extra = labels.tertiary ? " has-extra" : "";

  return (
    <>
      <div className={`deck-words-view__columns${extra}`} aria-hidden="true">
        <span />
        <span>{labels.front}</span>
        <span>{labels.back}</span>
        {labels.tertiary ? <span>{labels.tertiary}</span> : null}
        <span>{noteLabel}</span>
        <span />
      </div>
      <ul className={`deck-words-view__list${extra}`}>
        {words.map((word) => (
          <DeckWordRow
            key={word.id}
            word={word}
            isOpen={String(openWordId) === String(word.id)}
            onToggle={onToggle}
            labels={labels}
            pictureSide={pictureSide}
            usesWordLevels={usesWordLevels}
            imageSources={imageSources}
            renderLead={renderLead}
            renderNote={renderNote}
            renderDetails={renderDetails}
          />
        ))}
      </ul>
    </>
  );
});

DeckWordList.displayName = "DeckWordList";
