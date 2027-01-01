/**
 * SEO and GEO metadata (`docs/design/seo.md`): the static head of the game,
 * the JSON-LD graph, the robots and sitemap files and the social image must
 * stay consistent with the canonical GitHub Pages address and the catalogs.
 */
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import campaign from "../content/campaign.json";
import enCatalog from "../content/locales/en.json";
import itCatalog from "../content/locales/it.json";

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const exists = (path: string): boolean => existsSync(new URL(`../${path}`, import.meta.url));

const SITE = "https://coachgodzup.github.io/le-mille-e-una-derivata/";
const EN_SITE = `${SITE}?lang=en`;
const IMAGE = `${SITE}og-cover.jpg`;

const html = read("game/index.html");
const itMeta = itCatalog.meta;
const enMeta = enCatalog.meta;

/** The content of the first `<meta>` with the given attribute and key. */
function metaTag(attribute: "name" | "property", key: string): string | undefined {
  const pattern = new RegExp(`<meta[^>]*${attribute}="${key}"[^>]*>`, "s");
  const tag = pattern.exec(html)?.[0];
  return tag ? /\scontent="([^"]*)"/.exec(tag)?.[1] : undefined;
}

/** The `<link>` tags, parsed as attribute maps. */
function links(rel: string): Map<string, string>[] {
  return [...html.matchAll(/<link[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => tag.includes(`rel="${rel}"`))
    .map((tag) => {
      const attributes = new Map<string, string>();
      for (const [, name, value] of tag.matchAll(/([\w-]+)="([^"]*)"/g)) {
        attributes.set(name!, value!);
      }
      return attributes;
    });
}

interface Node {
  "@type": string | string[];
  "@id"?: string;
  [key: string]: unknown;
}

const jsonLd = (): Node[] => {
  const script = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
  expect(script, "missing JSON-LD script").toBeDefined();
  const parsed = JSON.parse(script!) as { "@context": string; "@graph": Node[] };
  expect(parsed["@context"]).toBe("https://schema.org");
  return parsed["@graph"];
};

const ofType = (nodes: Node[], type: string): Node => {
  const node = nodes.find(
    (candidate) =>
      candidate["@type"] === type ||
      (Array.isArray(candidate["@type"]) && candidate["@type"].includes(type)),
  );
  expect(node, `missing ${type} node`).toBeDefined();
  return node!;
};

/** Width and height from a JPEG's start-of-frame marker. */
function jpegSize(data: Buffer): { width: number; height: number } {
  let offset = 2;
  while (offset + 9 < data.length) {
    if (data.readUInt8(offset) !== 0xff) throw new Error("invalid JPEG");
    const marker = data.readUInt8(offset + 1);
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = data.readUInt16BE(offset + 2);
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      return { height: data.readUInt16BE(offset + 5), width: data.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error("JPEG without dimensions");
}

/** Where the script of a share page sends the browser, with this query in its address. */
function redirect(page: string, search: string): string {
  const script = /<script>([\s\S]*?)<\/script>/.exec(page)![1]!;
  let target = "";
  const location = { search, replace: (url: string) => (target = url) };
  runInNewContext(script, { location, URLSearchParams });
  return target;
}

describe("HTML head", () => {
  it("has a title and description in both languages, matching the catalogs", () => {
    const title = /<title[^>]*>([^<]*)<\/title>/.exec(html)?.[1];
    expect(title).toBe(itMeta.title);
    expect(html).toContain('data-i18n="meta.title"');
    expect(metaTag("name", "description")).toBe(itMeta.description);
    expect(html).toMatch(/name="description"[\s\S]*?data-i18n-content="meta\.description"/);
    expect(enMeta.title).not.toBe("");
    expect(enMeta.description).not.toBe("");
  });

  it("declares the canonical URL and language alternates", () => {
    expect(links("canonical")[0]?.get("href")).toBe(SITE);
    const alternates = new Map(
      links("alternate")
        .filter((link) => link.has("hreflang"))
        .map((link) => [link.get("hreflang")!, link.get("href")!]),
    );
    expect(alternates.get("it")).toBe(SITE);
    expect(alternates.get("en")).toBe(EN_SITE);
    expect(alternates.get("x-default")).toBe(SITE);
    expect(links("icon")[0]?.get("href")).toBe("./favicon.svg");
    expect(exists("game/public/favicon.svg")).toBe(true);
  });

  it("stays out of search results until indexing is turned on (docs/design/seo.md)", () => {
    expect(metaTag("name", "robots")).toBe("noindex, follow");
  });

  it("has Open Graph and Twitter tags with the social cover", () => {
    expect(metaTag("property", "og:type")).toBe("website");
    expect(metaTag("property", "og:site_name")).toBe("Le mille e una derivata");
    expect(metaTag("property", "og:url")).toBe(SITE);
    expect(metaTag("property", "og:title")).toBe(itMeta.title);
    expect(metaTag("property", "og:description")).toBe(itMeta.description);
    expect(metaTag("property", "og:locale")).toBe("it_IT");
    expect(metaTag("property", "og:locale:alternate")).toBe("en_GB");
    expect(metaTag("property", "og:image")).toBe(IMAGE);
    expect(metaTag("property", "og:image:type")).toBe("image/jpeg");
    expect(metaTag("property", "og:image:width")).toBe("1200");
    expect(metaTag("property", "og:image:height")).toBe("630");
    expect(metaTag("property", "og:image:alt")).toBe(itMeta.imageAlt);
    expect(metaTag("name", "twitter:card")).toBe("summary_large_image");
    expect(metaTag("name", "twitter:title")).toBe(itMeta.title);
    expect(metaTag("name", "twitter:description")).toBe(itMeta.description);
    expect(metaTag("name", "twitter:image")).toBe(IMAGE);
    expect(metaTag("name", "twitter:image:alt")).toBe(itMeta.imageAlt);
    expect(metaTag("name", "robots")).toContain("index");
  });

  it("offers a summary without JavaScript", () => {
    const noscript = [...html.matchAll(/<noscript>([\s\S]*?)<\/noscript>/g)]
      .map((match) => match[1])
      .join("\n");
    expect(noscript).toContain("Le mille e una derivata");
    expect(noscript).toContain("derivate");
    expect(noscript).toContain("JavaScript");
  });
});

describe("JSON-LD structured data", () => {
  it("describes the site, author, game and page", () => {
    const nodes = jsonLd();
    const site = ofType(nodes, "WebSite");
    expect(site.url).toBe(SITE);
    expect(site.inLanguage).toEqual(["it", "en"]);

    const author = ofType(nodes, "Person");
    expect(author.name).toBe("Matteo Garza");
    expect(author.url).toBe("https://github.com/CoachGodzup");

    const game = ofType(nodes, "VideoGame");
    expect(game["@type"]).toContain("LearningResource");
    expect(game.name).toBe("Le mille e una derivata");
    expect(game.url).toBe(SITE);
    expect(game.inLanguage).toEqual(["it", "en"]);
    expect(game.isAccessibleForFree).toBe(true);
    expect(game.image).toBe(IMAGE);
    expect(game.teaches).toContain("derivata di una potenza");
    expect(game.teaches).toContain("regola della catena");
    expect(game.offers).toEqual({ "@type": "Offer", price: "0", priceCurrency: "EUR" });

    const page = ofType(nodes, "WebPage");
    expect(page.url).toBe(SITE);
    expect(page.inLanguage).toEqual(["it", "en"]);
  });

  it("every @id reference points to a node of the same page", () => {
    const nodes = jsonLd();
    const ids = new Set(nodes.map((node) => node["@id"]).filter(Boolean));
    const references: string[] = [];
    const visit = (value: unknown): void => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        value.forEach(visit);
        return;
      }
      const record = value as Record<string, unknown>;
      if (Object.keys(record).length === 1 && typeof record["@id"] === "string") {
        references.push(record["@id"]);
      } else {
        Object.values(record).forEach(visit);
      }
    };
    visit(nodes);
    expect(references.length).toBeGreaterThan(0);
    for (const id of references) expect(ids.has(id), id).toBe(true);
  });
});

describe("published static files", () => {
  it("the social cover is a 1200×630 JPEG", () => {
    expect(exists("game/public/og-cover.jpg")).toBe(true);
    const data = readFileSync(new URL("../game/public/og-cover.jpg", import.meta.url));
    expect(data.length).toBeGreaterThan(20_000);
    expect(jpegSize(data)).toEqual({ width: 1200, height: 630 });
  });

  it("robots.txt points to the sitemap", () => {
    const robots = read("game/public/robots.txt");
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`);
  });

  it("the sitemap lists both languages with alternates", () => {
    const sitemap = read("game/public/sitemap.xml");
    expect(sitemap).toContain(`<loc>${SITE}</loc>`);
    expect(sitemap).toContain(`<loc>${EN_SITE}</loc>`);
    expect(sitemap).toContain(`hreflang="it" href="${SITE}"`);
    expect(sitemap).toContain(`hreflang="en" href="${EN_SITE}"`);
    expect(sitemap).toContain(`hreflang="x-default" href="${SITE}"`);
  });
});

describe("per-chapter social cards", () => {
  const fill = (template: string, name: string, hour: string): string =>
    template.replace("{name}", name).replace("{hour}", hour);

  it.each(campaign.rooms.map((room) => [room.slug, room] as const))(
    "has a 1200×630 card and a share page for %s",
    (slug, room) => {
      const imagePath = `game/public/social/${slug}.jpg`;
      expect(exists(imagePath), imagePath).toBe(true);
      const image = readFileSync(new URL(`../${imagePath}`, import.meta.url));
      expect(jpegSize(image)).toEqual({ width: 1200, height: 630 });

      const title = fill(itMeta.chapterTitle, room.name, room.hour);
      const description = fill(itMeta.chapterDescription, room.name, room.hour);
      const imageAlt = fill(itMeta.chapterImageAlt, room.name, room.hour);
      const page = read(`game/public/stanza/${slug}/index.html`);
      expect(page).toContain(`<title>${title}</title>`);
      expect(page).toContain(`content="${description}"`);
      expect(page).toContain(`content="${SITE}social/${slug}.jpg"`);
      expect(page).toContain(`content="${imageAlt}"`);
      expect(page).toContain(`<link rel="canonical" href="${SITE}" />`);
      expect(page).toContain('name="robots" content="noindex, follow"');
      expect(page).toContain(`content="0; url=../../?stanza=${slug}"`);
      // Social crawlers follow og:url: it must lead back to these tags, not to the home card.
      expect(page).toMatch(new RegExp(`property="og:url"\\s+content="${SITE}stanza/${slug}/"`));
      expect(redirect(page, "")).toBe(`../../?stanza=${slug}`);
      expect(redirect(page, "?lang=en")).toBe(`../../?stanza=${slug}&lang=en`);
      expect(page).toContain(`href="../../?stanza=${slug}"`);
    },
  );

  it("uses a Dulac illustration for the first chapter and screenshots for the rest", () => {
    const first = campaign.rooms[0]!;
    expect(first.slug).toBe("corte");
    const otherCards = campaign.rooms
      .slice(1)
      .map((room) =>
        readFileSync(new URL(`../game/public/social/${room.slug}.jpg`, import.meta.url)),
      );
    expect(otherCards.length).toBeGreaterThan(1);
    const firstCard = readFileSync(
      new URL(`../game/public/social/${first.slug}.jpg`, import.meta.url),
    );
    expect(firstCard.equals(otherCards[0]!)).toBe(false);
    for (const card of otherCards) expect(card.equals(firstCard)).toBe(false);
  });
});

describe("descriptions match the content", () => {
  it("mention the game's nine chapters, not eight any more", () => {
    const chapters = (campaign.rooms as { secret?: boolean }[]).filter((room) => !room.secret);
    expect(chapters.length).toBe(9);
    expect(itMeta.description).toContain("nove capitoli");
    expect(enMeta.description).toContain("nine chapters");
    expect(itMeta.description).not.toMatch(/otto capitoli/i);
    expect(enMeta.description).not.toMatch(/eight chapters/i);
  });
});
