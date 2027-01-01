/**
 * Social card of the open room (`docs/design/seo.md`). Social crawlers do not
 * run the game, so the per-chapter preview comes from the static share pages in
 * `game/public/stanza/<slug>/`; this keeps the tags in step for crawlers that
 * do execute the page and for share tools reading the live DOM.
 */
import { t } from "../shared/i18n";
import type { Room } from "./types/campaign";

const SITE = "https://coachgodzup.github.io/le-mille-e-una-derivata/";

function setMeta(selector: string, content: string): void {
  const element = document.querySelector<HTMLMetaElement>(selector);
  if (element) element.content = content;
}

export function updateSocialCard(room: Room): void {
  const title = t("meta.chapterTitle", { name: room.name });
  const description = t("meta.chapterDescription", { name: room.name, hour: room.hour });
  const image = `${SITE}social/${encodeURIComponent(room.slug)}.jpg`;
  const imageAlt = t("meta.chapterImageAlt", { name: room.name });

  setMeta('meta[name="description"]', description);
  setMeta('meta[property="og:url"]', `${SITE}stanza/${encodeURIComponent(room.slug)}/`);
  setMeta('meta[property="og:title"]', title);
  setMeta('meta[property="og:description"]', description);
  setMeta('meta[property="og:image"]', image);
  setMeta('meta[property="og:image:alt"]', imageAlt);
  setMeta('meta[name="twitter:title"]', title);
  setMeta('meta[name="twitter:description"]', description);
  setMeta('meta[name="twitter:image"]', image);
  setMeta('meta[name="twitter:image:alt"]', imageAlt);
}
