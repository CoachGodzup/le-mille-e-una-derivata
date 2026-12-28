/**
 * The book that turns its pages while something loads. Markup and style are in
 * `index.html`, because it has to be on screen before this code arrives; the
 * drawing is `assets/ui/loading-book.svg` (`docs/design/loading.md`).
 */
import { byId, query } from "../../shared/dom";

export function hideLoader(): void {
  byId("loader").classList.add("is-done");
}

interface LoaderOptions {
  /** Hides the page at once, instead of leaving it visible until the wait is noticeable. */
  hidePage?: boolean;
}

/** On the first load the book is already open; later it opens over the room. */
function showLoader({ hidePage = false }: LoaderOptions): void {
  const { classList } = byId("loader");
  if (!classList.contains("is-done")) return;
  classList.toggle("is-waiting", !hidePage);
  classList.remove("is-done");
}

/**
 * Keeps the book open until `load` ends. If it fails (no network, or a new
 * release has replaced the files) the book offers to reload the page, and the
 * result is `undefined`.
 */
export async function withLoader<T>(
  load: () => Promise<T>,
  options: LoaderOptions = {},
): Promise<T | undefined> {
  showLoader(options);
  try {
    const result = await load();
    hideLoader();
    return result;
  } catch (error) {
    console.error(error);
    byId("loader").classList.add("is-failed");
    // Nothing is coming: the page stops turning.
    query<HTMLImageElement>(byId("loader"), ".loader-book").src += "#still";
    return undefined;
  }
}
