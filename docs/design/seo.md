# SEO and GEO

Status: **implemented** on 27 December 2026.

The game is a static single-page app published at `https://coachgodzup.github.io/le-mille-e-una-derivata/`. Search engines and generative answer engines mostly read the raw `game/index.html` and the files in `game/public/`, so those carry the canonical metadata. Nothing visible on the prologue cover changes.

## Public address

From v0.19.0 the address ends in `/le-mille-e-una-derivata/`, like the title of the game; before it was `/palazzo_derivate/`. It comes from the name of the GitHub repository, so the two change together:

- rename the repository just before `scripts/release.sh publish`: the old address stops working at the rename, and GitHub Pages does not redirect it (GitHub redirects only the repository pages and git);
- old links need redirect pages in a separate `coachgodzup.github.io` repository, under `palazzo_derivate/`. Do not create a new repository called `palazzo_derivate`: it would end GitHub's own redirect;
- the `palazzo-derivate:` prefix of the `localStorage` keys stays. Saves belong to the host, which does not change, so players keep their progress; renaming the keys would lose it.

## Head metadata

`game/index.html` contains the Italian fallback values; `applyStaticTranslations()` in `shared/i18n.ts` replaces them at runtime through `data-i18n` / `data-i18n-content`. The texts live in `content/locales/{it,en}.json` under `meta`:

| Key                | Use                                                               |
| ------------------ | ----------------------------------------------------------------- |
| `meta.title`       | `<title>`, `og:title`, `twitter:title`                            |
| `meta.description` | `meta[name=description]`, `og:description`, `twitter:description` |
| `meta.imageAlt`    | `og:image:alt`, `twitter:image:alt`                               |

The head also declares:

- `link[rel=canonical]` to the main site root;
- `link[rel=alternate]` with `hreflang` for `it` (root), `en` (`?lang=en`) and `x-default` (root);
- `meta[name=robots]` with `noindex, follow`: see below;
- Open Graph (`og:type`, `og:site_name`, `og:url`, `og:title`, `og:description`, `og:locale=it_IT`, `og:locale:alternate=en_GB`, `og:image` with type, size and alt);
- Twitter card (`summary_large_image`, title, description, image, image alt);
- the SVG favicon at `./favicon.svg`.

The canonical and Open Graph URLs always point to the main site, also when a branch preview is served under `/anteprima/` by the Pages workflow. The static Italian title is `Le mille e una derivata — escape room sulle derivate`; once the game starts, `game/start.ts` replaces it with the current chapter title.

## Not indexed for now

Decision of 28 December 2026: the game stays out of search results for now, and
will be indexed later. The rest of the metadata stays in place, ready; links
shared on social networks keep their cards, which do not depend on indexing.

To turn it on:

1. in `game/index.html` set `meta[name=robots]` to
   `index, follow, max-image-preview:large, max-snippet:-1`, and update its test
   in `tests/seo.test.ts`;
2. update the dates in `sitemap.xml` and submit it in Google Search Console.

`robots.txt` must keep allowing everything: a crawler that cannot read the page
does not see `noindex` either.

## Structured data (JSON-LD)

One `script[type="application/ld+json"]` in `game/index.html` holds a `@graph` with:

- `WebSite`: name, alternate name, URL, description, languages and publisher;
- `Person`: author Matteo Garza (CoachGodzup) with GitHub profile;
- `VideoGame` + `LearningResource`: the game itself, with description, image, languages, free `Offer`, `teaches` (the five derivative rules), `about`, `learningResourceType`, `educationalAlignment`, school audience, age range, no `license` for now (the game has none yet) and repository link;
- `WebPage`: the entry page, linked to the website and the game, with `primaryImageOfPage`.

The JSON-LD is static: it describes both languages through `inLanguage` and keeps the Italian name and description as primary. It contains only facts visible in the prologue, README or game itself; there is no `FAQPage` because there is no visible FAQ.

## Static files in `game/public/`

Vite copies them to the root of `dist/`:

- `robots.txt`: allows everything and points to the sitemap. Crawlers read it only at the root of a host, so under `/le-mille-e-una-derivata/` it has no effect: the sitemap has to be submitted by hand, once indexing is on;
- `sitemap.xml`: the Italian root and `?lang=en`, with `xhtml:link` alternates and last-modified date (update it when publishing content);
- `favicon.svg`: the code-drawn open book on the night purple of the loader;
- `og-cover.jpg`: 1200×630 social card, Dulac's palace cover (`game/assets/prologue/copertina.webp`) with the title in IM Fell English and the game's fonts.

`game/index.html` also has a `<noscript>` summary in Italian and English for readers and crawlers that do not execute JavaScript; it is real fallback content, not hidden text.

## Per-chapter social cards

Every room in `content/campaign.json` has a 1200×630 card in `game/public/social/<slug>.jpg`:

- the first chapter, `corte`, uses Edmund Dulac's illustration `game/assets/tavole/corte.webp`;
- every other chapter uses a screenshot of the lit room background, captured at 1200×630 from `?stanza=<slug>&anteprima` with every layer on and the interface hidden;
- the card adds the brand, the room eyebrow from `campaign.json` (chapter number and hour, or secret room), the room name in IM Fell English and the tagline “Escape room sulle derivate · Nel browser, gratis”.

The static share pages in `game/public/stanza/<slug>/index.html` give social crawlers, which do not execute JavaScript, the chapter title, the description from `meta.chapterTitle` / `meta.chapterDescription`, and the card image. They are `noindex, follow`, keep the root canonical, set `og:url` to their own address (crawlers follow it and must find the chapter tags again) and redirect to `../../?stanza=<slug>` with both `meta refresh` and `location.replace`, with a visible fallback link; the script keeps a `?lang=` query. To share a card on platforms that do not run JavaScript, share `/le-mille-e-una-derivata/stanza/<slug>/` rather than `/?stanza=<slug>`.

When a chapter opens in the game, `game/social.ts` updates the live title, description and image tags (`meta.chapterTitle`, `meta.chapterDescription`, `meta.chapterImageAlt` in the catalogs) for crawlers that do execute the page. The English live tags use the localized chapter name and hour; the static share pages and cards are Italian.

## Generative engine optimization (GEO)

GEO relies on facts that are reachable without JavaScript and easy to quote: the meta description and JSON-LD name the genre (educational escape room), the subject (derivatives), the chapter count, the languages, the free browser access and the no-game-over rule. When a fact changes (chapters, languages, rules), update `meta` in both catalogs, the static head fallback and the JSON-LD together.

## Checks

`tests/seo.test.ts` verifies titles and descriptions against the catalogs, canonical and hreflang links, Open Graph and Twitter tags, the JSON-LD graph and its `@id` references, the JPEG dimensions of the social card, `robots.txt`, `sitemap.xml`, the chapter count in both descriptions, and every per-chapter card and share page (image size, title, description, image alt, canonical, noindex and redirect). `tests/i18n.test.ts` verifies that the `meta.*` keys exist in both catalogs.
