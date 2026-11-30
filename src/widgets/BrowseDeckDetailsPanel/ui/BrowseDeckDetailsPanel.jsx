import { BRAND_NAME } from "@shared/config/brand";
import { memo, useId, useMemo } from "react";
import { FiAlertCircle, FiArrowLeft, FiLink, FiRefreshCw } from "react-icons/fi";
import { DeckLanguagePair, DeckTagBadges, HubDeckAction, normalizeHubTags, useHubLibraryIndex } from "@entities/deck";
import { DeckWordList } from "@entities/word";
import { ReportDeckButton } from "@features/hub-report";
import { PostImportChoiceModal } from "@features/deck-import";
import { getSubjectProfile } from "@shared/core/usecases/subjects";
import { usePageMeta } from "@shared/lib/seo";
import { InlineAlert, SearchField, Select } from "@shared/ui";
import { useI18n } from "@shared/lib/i18n";
import { useBrowseDeckDetailsPanel } from "../model";
import { HUB_WORD_SORTS } from "../model/hubWordsModel";
import "@widgets/DeckDetailsPanel/ui/DeckDetailsPanel.css";
import "./BrowseDeckDetailsPanel.css";

const SORT_LABEL_KEYS = { deck: "deck.sort.deck", az: "deck.sort.az", level: "catalog.sort.levelAsc" };

// ——— The deck's words, as the learner's own deck page lists them ———

const HubDeckWords = memo(({ panel, labels }) => {
  const { t, formatNumber, partOfSpeechName } = useI18n();
  const headingId = useId();
  const { previewLanguages: deckSides, wordFacet } = panel;
  const { entryText } = getSubjectProfile(deckSides.subject);
  const usesWordLevels = deckSides.usesWordLevels !== false;
  const total = panel.previewWords.length;
  const facetName = (value) => (wordFacet.kind === "partOfSpeech" ? partOfSpeechName(value) : value);
  const sorts = HUB_WORD_SORTS.filter((sort) => sort !== "level" || wordFacet.kind === "level");

  if (panel.isPreviewLoading) {
    return (
      <section className="deck-words-view" aria-busy="true" aria-labelledby={headingId}>
        <h3 id={headingId} className="deck-words-view__title">{t(entryText?.listKey || "editor.wordsTable")}</h3>
        <p className="deck-words-view__none">{t("browse.loadingWords")}</p>
      </section>
    );
  }

  if (panel.previewError) {
    return (
      <section className="deck-words-view" aria-labelledby={headingId}>
        <h3 id={headingId} className="deck-words-view__title">{t(entryText?.listKey || "editor.wordsTable")}</h3>
        <p className="deck-words-view__none" role="alert">{panel.previewError}</p>
      </section>
    );
  }

  if (total === 0) {
    return null;
  }

  return (
    <section className="deck-words-view" aria-labelledby={headingId}>
      <header className="deck-words-view__head">
        <h3 id={headingId} className="deck-words-view__title">
          {t(entryText?.listKey || "editor.wordsTable")}
          <span className="deck-words-view__count">{formatNumber(total)}</span>
        </h3>
      </header>

      <div className="deck-words-view__tools">
        {wordFacet.options.length > 0 ? (
          <div
            className="deck-words-view__filters"
            role="radiogroup"
            aria-label={t(wordFacet.kind === "level" ? "catalog.level" : "catalog.partOfSpeech")}
          >
            {[{ value: "", count: total }, ...wordFacet.options].map((option) => (
              <button
                key={option.value || "all"}
                type="button"
                role="radio"
                aria-checked={panel.facet === option.value}
                className={`deck-words-view__chip${panel.facet === option.value ? " is-active" : ""}`}
                onClick={() => panel.changeFacet(option.value)}
              >
                <span>{option.value ? facetName(option.value) : t("deck.filter.all")}</span>
                <span className="deck-words-view__chip-count">{formatNumber(option.count)}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="deck-words-view__search">
          <SearchField
            value={panel.query}
            onChange={panel.changeQuery}
            onClear={panel.clearQuery}
            placeholder={t("editor.searchPlaceholder")}
          />
          <Select name="sort" value={panel.sort} onChange={panel.changeSort} label={t("deck.sort.label")}>
            {sorts.map((sort) => (
              <option key={sort} value={sort}>
                {t(SORT_LABEL_KEYS[sort])}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {panel.shownCount === 0 ? (
        <p className="deck-words-view__none">
          {panel.query.trim() ? t("editor.noMatches", { query: panel.query.trim() }) : t("deck.emptyFilter")}
        </p>
      ) : (
        <>
          <DeckWordList
            words={panel.visibleWords}
            labels={labels}
            noteLabel={usesWordLevels && wordFacet.kind !== "partOfSpeech" ? t("catalog.level") : t("catalog.partOfSpeech")}
            pictureSide={deckSides.pictureSide || ""}
            usesWordLevels={usesWordLevels}
            openWordId={panel.openWordId}
            onToggle={panel.toggleWord}
            imageSources={panel.previewImageSources}
            renderNote={(word) => (
              <span className="deck-word-view__when">
                {(usesWordLevels && word.level) || (word.part_of_speech ? partOfSpeechName(word.part_of_speech) : "")}
              </span>
            )}
          />
          {panel.hasMoreWords ? (
            <button type="button" className="deck-words-view__more" onClick={panel.showMore}>
              {t("editor.showMore", { shown: panel.visibleWords.length, total: panel.shownCount })}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
});

HubDeckWords.displayName = "HubDeckWords";

// ——— The page ———

export const BrowseDeckDetailsPanel = memo(({ deckSlug = "" }) => {
  const panel = useBrowseDeckDetailsPanel(deckSlug);
  const { t, formatBytes, formatDate, formatNumber, languageName } = useI18n();
  const library = useHubLibraryIndex();
  const { deck, previewLanguages: deckSides } = panel;

  usePageMeta({
    title: `${deck?.title || t("browse.communityDeck")} - ${BRAND_NAME}`,
    description:
      typeof deck?.description === "string" && deck.description.trim().length > 0
        ? deck.description.trim()
        : t("browse.metaDescription"),
  });

  // What each side is called: its language, "Picture", or what the deck's
  // subject calls it, as on the learner's own deck page.
  const labels = useMemo(() => {
    const { entryText } = getSubjectProfile(deckSides.subject);

    if (entryText) {
      return { front: t(entryText.source.labelKey), back: t(entryText.target.labelKey), tertiary: "" };
    }

    const source = deckSides.sourceLanguage || deck?.sourceLanguage || "";
    const target = deckSides.targetLanguage || deck?.targetLanguages?.[0] || "";

    return {
      front: deckSides.pictureSide === "source" ? t("media.label") : languageName(source),
      back: deckSides.pictureSide === "target" ? t("media.label") : languageName(target),
      tertiary: deckSides.tertiaryLanguage ? languageName(deckSides.tertiaryLanguage) : "",
    };
  }, [deck, deckSides, languageName, t]);

  const statusAlert = useMemo(
    () => ({ text: panel.message, variant: panel.messageVariant, onClose: panel.clearMessage }),
    [panel.clearMessage, panel.message, panel.messageVariant],
  );
  const postImportModal = useMemo(
    () => ({
      isOpen: panel.postImportModal.isOpen,
      deckName: panel.postImportModal.deckName,
      onClose: panel.closePostImportModal,
      onContinueBrowsing: panel.closePostImportModal,
      onGoToLearn: panel.goToLearnAfterImport,
    }),
    [panel.closePostImportModal, panel.goToLearnAfterImport, panel.postImportModal.deckName, panel.postImportModal.isOpen],
  );

  const backButton = (
    <button type="button" className="deck-page__back" onClick={panel.openBrowseDecks}>
      <FiArrowLeft aria-hidden />
      <span>{t("browse.back")}</span>
    </button>
  );

  if (!panel.isConfigured) {
    return (
      <article className="deck-page deck-page--message">
        {backButton}
        <p role="alert">{t("hub.notConfigured")}</p>
      </article>
    );
  }

  if (panel.isLoading) {
    return (
      <article className="deck-page deck-page--message" aria-busy="true">
        <p>{t("browse.loadingDeck")}</p>
      </article>
    );
  }

  if (panel.error || !deck) {
    return (
      <article className="deck-page deck-page--message">
        <p role="alert">
          <FiAlertCircle aria-hidden /> {panel.error || t("browse.errors.loadDeck")}
        </p>
        <div className="deck-page__actions">
          <button type="button" className="deck-page__button deck-page__button--primary" onClick={panel.refreshDeck}>
            <FiRefreshCw aria-hidden />
            <span>{t("common.retry")}</span>
          </button>
          {backButton}
        </div>
      </article>
    );
  }

  const tags = normalizeHubTags(deck.tags, deck.languages);
  const localDeckId = library.get(String(deck.id));
  const wordsCount = Number(deck.wordsCount) || panel.previewWords.length;
  const { entryText } = getSubjectProfile(deckSides.subject);
  const facts = [
    t("account.hub.downloads", { count: Number(deck.downloadsCount) || 0 }),
    t("browse.updatedOn", { date: formatDate(deck.latestVersion?.createdAt || deck.createdAt) || t("browse.unknownDate") }),
    formatBytes(deck.latestVersion?.fileSizeBytes),
  ].filter(Boolean);

  return (
    <article className="deck-page hub-deck-page">
      <header className="deck-page__bar">
        {backButton}
        <div className="deck-page__actions">
          <button type="button" className="deck-page__button deck-page__button--quiet" onClick={panel.copyDeckLink}>
            <FiLink aria-hidden />
            <span>{t("browse.copyLinkShort")}</span>
          </button>
          <ReportDeckButton deckId={deck.id} deckTitle={deck.title} />
        </div>
      </header>

      <InlineAlert alert={statusAlert} />

      <header className="deck-page__title">
        <h2>{deck.title || t("browse.untitled")}</h2>
        {deck.description ? <p className="deck-page__description">{deck.description}</p> : null}
        <div className="deck-page__meta">
          <DeckLanguagePair
            source={deckSides.sourceLanguage || deck.sourceLanguage}
            targets={deckSides.targetLanguage ? [deckSides.targetLanguage, deckSides.tertiaryLanguage] : deck.targetLanguages}
            pictureSide={deckSides.pictureSide || deck.pictureSide || ""}
            subject={deckSides.subject}
            subjectFields={deckSides.subjectFields}
          />
          <span>
            {entryText ? `${t(entryText.listKey)}: ${formatNumber(wordsCount)}` : t("deck.wordsCount", { count: wordsCount })}
          </span>
          {tags.length > 0 ? <DeckTagBadges badges={tags} inline /> : null}
        </div>
      </header>

      {/* Where the learner's own deck says how far they are, a Hub deck
          says how to make it theirs. */}
      <section className="deck-study hub-deck-offer" aria-label={t("browse.import")}>
        <div className="deck-study__head">
          <div className="deck-study__text">
            <p className="deck-study__headline">{t(localDeckId ? "browse.offer.owned" : "browse.offer.add")}</p>
            <p className="deck-study__detail">{facts.join(" · ")}</p>
          </div>
          <HubDeckAction
            deck={deck}
            localDeckId={localDeckId}
            isImporting={panel.importing}
            onImport={panel.importDeckFromHub}
          />
        </div>
      </section>

      <HubDeckWords panel={panel} labels={labels} />

      <PostImportChoiceModal modal={postImportModal} />
    </article>
  );
});

BrowseDeckDetailsPanel.displayName = "BrowseDeckDetailsPanel";
