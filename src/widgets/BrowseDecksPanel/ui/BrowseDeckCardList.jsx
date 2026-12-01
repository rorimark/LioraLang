import { memo, useCallback } from "react";
import { Link } from "react-router";
import { FiDownload, FiLink } from "react-icons/fi";
import { DeckLanguagePair, HubDeckAction, normalizeHubTags } from "@entities/deck";
import { Button } from "@shared/ui";
import { buildBrowseDeckRoute } from "@shared/config/routes";
import { useI18n } from "@shared/lib/i18n";

// One line of tags; the deck's page lists them all.
const MAX_VISIBLE_TAGS = 3;
const SKELETON_CARDS = 6;
const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

// Placeholders of a card's size, so the page does not jump when the decks arrive.
export const BrowseDeckCardSkeletons = memo(() => (
  <div className="hub-grid" aria-hidden="true">
    {Array.from({ length: SKELETON_CARDS }, (_, index) => (
      <div key={index} className="hub-card hub-card--skeleton">
        <div className="hub-card__band">
          <span className="hub-card__bone hub-card__bone--pair" />
        </div>
        <div className="hub-card__body">
          <span className="hub-card__bone hub-card__bone--title" />
          <span className="hub-card__bone" />
          <span className="hub-card__bone hub-card__bone--short" />
        </div>
      </div>
    ))}
  </div>
));

BrowseDeckCardSkeletons.displayName = "BrowseDeckCardSkeletons";

/**
 * The Hub's decks as cards. A card's head is drawn like the head of a
 * study card: the languages on a label above the red rule. The whole card
 * opens the deck; its keys (copy the link, add) stay keys.
 */
export const BrowseDeckCardList = memo(({ deckList = EMPTY_OBJECT }) => {
  const { t, formatDate, formatNumber } = useI18n();
  const decks = Array.isArray(deckList.decks) ? deckList.decks : EMPTY_ARRAY;
  const pendingState = deckList.pendingState || EMPTY_OBJECT;
  const actions = deckList.actions || EMPTY_OBJECT;
  const library = deckList.library || new Map();

  const findDeck = useCallback(
    (event) => decks.find((item) => String(item?.id) === String(event.currentTarget.dataset.deckId)),
    [decks],
  );

  const handleCopyLink = useCallback(
    (event) => {
      const deck = findDeck(event);
      if (deck) actions.onCopyLink?.(deck);
    },
    [actions, findDeck],
  );

  return (
    <div className="hub-grid">
      {decks.map((deck) => {
        const title = deck?.title || t("browse.untitled");
        const tags = normalizeHubTags(deck?.tags, deck?.languages);
        const visibleTags = tags.slice(0, MAX_VISIBLE_TAGS);
        const slug = typeof deck?.slug === "string" ? deck.slug.trim() : "";
        const deckLink = slug ? buildBrowseDeckRoute(slug) : "";
        const description = typeof deck?.description === "string" ? deck.description.trim() : "";
        const updatedAt = formatDate(deck?.latestVersion?.createdAt || deck?.createdAt);
        const downloads = Number(deck?.downloadsCount) || 0;

        return (
          <article className={`hub-card${deckLink ? " is-linked" : ""}`} key={deck.id}>
            <div className="hub-card__band">
              <DeckLanguagePair source={deck?.sourceLanguage} targets={deck?.targetLanguages} pictureSide={deck?.pictureSide} />
              <span className="hub-card__count">{t("deck.wordsCount", { count: Number(deck?.wordsCount) || 0 })}</span>
            </div>

            <div className="hub-card__body">
              <h3 className="hub-card__title">
                {deckLink ? (
                  <Link className="hub-card__open" to={deckLink}>
                    {title}
                  </Link>
                ) : (
                  title
                )}
              </h3>

              {description ? <p className="hub-card__description">{description}</p> : null}

              {visibleTags.length > 0 ? (
                <ul className="hub-card__tags" aria-label={t("decks.table.tags")}>
                  {visibleTags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                  {tags.length > visibleTags.length ? (
                    <li className="hub-card__tags-more">+{formatNumber(tags.length - visibleTags.length)}</li>
                  ) : null}
                </ul>
              ) : null}
            </div>

            <footer className="hub-card__foot">
              <span className="hub-card__meta">
                <span className="hub-card__stat" title={t("account.hub.downloads", { count: downloads })}>
                  <FiDownload aria-hidden="true" />
                  <span className="sr-only">{t("account.hub.downloads", { count: downloads })}</span>
                  <span aria-hidden="true">{formatNumber(downloads)}</span>
                </span>
                {updatedAt ? <span className="hub-card__date">{t("browse.updatedOn", { date: updatedAt })}</span> : null}
              </span>
              <div className="hub-card__actions">
                <Button
                  data-deck-id={deck.id}
                  onClick={handleCopyLink}
                  disabled={!deckLink}
                  variant="ghost"
                  size="sm"
                  className="hub-card__link"
                  aria-label={t("browse.copyLink")}
                  title={t("browse.copyLink")}
                >
                  <FiLink aria-hidden="true" />
                </Button>
                <HubDeckAction
                  deck={deck}
                  localDeckId={library.get(String(deck.id))}
                  isImporting={String(pendingState.importingDeckId) === String(deck.id)}
                  onImport={() => actions.onImportDeck?.(deck)}
                  size="sm"
                />
              </div>
            </footer>
          </article>
        );
      })}
    </div>
  );
});

BrowseDeckCardList.displayName = "BrowseDeckCardList";
