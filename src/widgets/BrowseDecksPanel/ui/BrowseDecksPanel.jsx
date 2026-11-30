import { memo, useMemo } from "react";
import { FiAlertCircle, FiRefreshCw, FiX } from "react-icons/fi";
import { PostImportChoiceModal } from "@features/deck-import";
import { CardCatalogPagination } from "@features/card-catalog";
import { HUB_SORT_KEYS } from "@shared/core/usecases/hub";
import { Button, InlineAlert, Panel, SearchField, Select } from "@shared/ui";
import { useHubLibraryIndex } from "@entities/deck";
import { useBrowseDecksPanel } from "../model";
import { BrowseDeckCardList, BrowseDeckCardSkeletons } from "./BrowseDeckCardList";
import "./BrowseDecksPanel.css";
import { useI18n } from "@shared/lib/i18n";

// The topics worth a chip: a short row, the rest is what search is for.
const MAX_TOPICS = 10;

const SORT_LABEL_KEYS = {
  popular: "browse.sort.popular",
  newest: "browse.sort.newest",
  largest: "browse.sort.largest",
  az: "deck.sort.az",
};

export const BrowseDecksPanel = memo(() => {
  const panel = useBrowseDecksPanel();
  const { t, formatNumber, languageName } = useI18n();
  const library = useHubLibraryIndex();
  const deckList = useMemo(
    () => ({
      decks: panel.decks,
      library,
      pendingState: {
        importingDeckId: panel.importingDeckId,
      },
      actions: {
        onImportDeck: panel.importDeckFromHub,
        onCopyLink: panel.copyDeckLink,
      },
    }),
    [
      panel.copyDeckLink,
      panel.decks,
      panel.importDeckFromHub,
      panel.importingDeckId,
      library,
    ],
  );
  const statusAlert = useMemo(
    () => ({
      text: panel.message,
      variant: panel.messageVariant,
      onClose: panel.clearMessage,
    }),
    [panel.clearMessage, panel.message, panel.messageVariant],
  );
  const pagination = useMemo(
    () => ({
      currentPage: panel.currentPage,
      totalPages: panel.totalPages,
      pageSize: panel.decks.length,
      pageSizeOptions: [],
      totalItems: panel.totalDecks,
      rangeStart: panel.visibleRange.start,
      rangeEnd: panel.visibleRange.end,
      onPageChange: panel.handlePageChange,
    }),
    [
      panel.currentPage,
      panel.decks.length,
      panel.handlePageChange,
      panel.totalDecks,
      panel.totalPages,
      panel.visibleRange.end,
      panel.visibleRange.start,
    ],
  );
  const postImportModal = useMemo(
    () => ({
      isOpen: panel.postImportModal.isOpen,
      deckName: panel.postImportModal.deckName,
      onClose: panel.closePostImportModal,
      onContinueBrowsing: panel.closePostImportModal,
      onGoToLearn: panel.goToLearnAfterImport,
    }),
    [
      panel.closePostImportModal,
      panel.goToLearnAfterImport,
      panel.postImportModal.deckName,
      panel.postImportModal.isOpen,
    ],
  );

  // A chosen topic stays in the row even when it is not among the most used.
  const topics = useMemo(() => {
    const top = panel.facets.tags.slice(0, MAX_TOPICS);
    const chosen = panel.tag && !top.some((item) => item.value.toLowerCase() === panel.tag.toLowerCase());
    return chosen ? [...top, { value: panel.tag, count: null }] : top;
  }, [panel.facets.tags, panel.tag]);

  if (!panel.isConfigured) {
    return (
      <Panel className="browse-decks-panel">
        <div className="browse-decks-panel__warning">{t("hub.notConfigured")}</div>
      </Panel>
    );
  }

  const isFirstLoad = panel.isLoading && !panel.hasLoaded;

  return (
    <Panel className="browse-decks-panel">
      <p className="browse-decks-panel__lead">{t("browse.lead")}</p>

      <InlineAlert alert={statusAlert} />

      <div className="browse-decks-panel__toolbar">
        <SearchField
          id="browse-search"
          className="browse-decks-panel__search"
          value={panel.searchInput}
          onChange={panel.handleSearchInputChange}
          onClear={panel.clearSearch}
          placeholder={t("browse.searchPlaceholder")}
          ariaLabel={t("decks.search")}
        />
        <Select
          name="language"
          className="browse-decks-panel__select"
          value={panel.language}
          onChange={panel.changeLanguage}
          label={t("browse.language.label")}
        >
          <option value="">{t("browse.language.any")}</option>
          {panel.facets.languages.map((item) => (
            <option key={item.value} value={item.value}>
              {`${languageName(item.value)} · ${formatNumber(item.count)}`}
            </option>
          ))}
        </Select>
        <Select
          name="sort"
          className="browse-decks-panel__select"
          value={panel.sort}
          onChange={panel.changeSort}
          label={t("deck.sort.label")}
        >
          {HUB_SORT_KEYS.map((key) => (
            <option key={key} value={key}>
              {t(SORT_LABEL_KEYS[key])}
            </option>
          ))}
        </Select>
      </div>

      {topics.length > 0 ? (
        <div className="hub-topics" role="radiogroup" aria-label={t("browse.topics.label")}>
          {[{ value: "", count: null }, ...topics].map((item) => {
            const isActive = item.value ? panel.tag.toLowerCase() === item.value.toLowerCase() : !panel.tag;

            return (
              <button
                key={item.value || "all"}
                type="button"
                role="radio"
                aria-checked={isActive}
                className={`hub-topics__chip${isActive ? " is-active" : ""}`}
                onClick={() => panel.changeTag(item.value)}
              >
                <span>{item.value || t("browse.topics.all")}</span>
                {item.count ? <span className="hub-topics__count">{formatNumber(item.count)}</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="browse-decks-panel__summary" aria-live="polite">
        <span>{isFirstLoad ? " " : t("browse.results", { count: panel.totalDecks })}</span>
        {/* An empty list offers the same in its own box. */}
        {panel.hasFilters && panel.decks.length > 0 ? (
          <button type="button" className="browse-decks-panel__clear" onClick={panel.clearFilters}>
            <FiX aria-hidden="true" />
            <span>{t("catalog.clear")}</span>
          </button>
        ) : null}
      </div>

      {panel.error ? (
        <div className="browse-decks-panel__state" role="alert">
          <p>
            <FiAlertCircle aria-hidden="true" /> {panel.error}
          </p>
          <Button variant="secondary" onClick={panel.refreshDecks}>
            <FiRefreshCw aria-hidden="true" />
            <span>{t("common.retry")}</span>
          </Button>
        </div>
      ) : isFirstLoad ? (
        <BrowseDeckCardSkeletons />
      ) : panel.decks.length === 0 ? (
        <div className="browse-decks-panel__state">
          <p>{t("browse.empty")}</p>
          {panel.hasFilters ? (
            <Button variant="secondary" onClick={panel.clearFilters}>
              <FiX aria-hidden="true" />
              <span>{t("catalog.clear")}</span>
            </Button>
          ) : null}
        </div>
      ) : (
        // While the next page or filter loads, the current cards stay put.
        <div className={`browse-decks-panel__results${panel.isLoading ? " is-loading" : ""}`} aria-busy={panel.isLoading}>
          <BrowseDeckCardList deckList={deckList} />
        </div>
      )}

      {panel.totalPages > 1 ? (
        <footer className="browse-decks-panel__pagination">
          <CardCatalogPagination pagination={pagination} />
        </footer>
      ) : null}

      <PostImportChoiceModal modal={postImportModal} />
    </Panel>
  );
});

BrowseDecksPanel.displayName = "BrowseDecksPanel";
