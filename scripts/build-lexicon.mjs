#!/usr/bin/env node
/**
 * build-lexicon.mjs — rebuilds lib/lexicon/{en,fr,cs}-freq.ts: word forms observed in public-domain
 * poetry on Wikisource, bucketed by how often the poets used them (for VERSO's rhyme finder).
 *
 * Usage
 *   NODE_USE_ENV_PROXY=1 node scripts/build-lexicon.mjs [en|fr|cs ...]      (default: all three)
 *
 *   --no-write        print the stats only, leave lib/lexicon untouched
 *   --offline         never touch the network: build from the cache (uncached pages are skipped, loudly)
 *   --list            print the pages each source resolves to, fetch no text, write nothing
 *   --find a,b,c      print the lines in which these tokens were counted, with their page (implies --no-write)
 *   --api <lang> '<query string>'
 *                     print one MediaWiki API response, e.g.
 *                     --api fr 'action=query&list=allpages&apprefix=Les Contemplations/&aplimit=20'
 *   --text <lang> 'Title|Title'
 *                     print what the HTML stripper keeps of those pages
 *
 * Networking
 *   - Node's built-in fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 is set (Node >= 22.21).
 *     Behind a proxy (this sandbox) run it exactly as shown above; without a proxy the variable is harmless.
 *   - Every response is cached under .cache/lexicon/ (repo root), so reruns do not refetch. Delete that
 *     directory to rebuild from scratch.
 *   - Requests are strictly sequential with a pause between them (LEXICON_PAUSE_MS, default 200 ms).
 *     Wikimedia limits clients whose User-Agent carries no contact details to about 10 API requests per
 *     minute per IP address, across all its sites. The first HTTP 429 therefore switches the script to one
 *     request every 6.5 s for the rest of the run, and Retry-After is always honoured. To stay useful under
 *     that limit the script asks for many pages per request (see fetchPages). Whoever runs this may set
 *     LEXICON_UA to a User-Agent of their own (Wikimedia grants 200 req/min to one with contact details);
 *     the default below deliberately carries none.
 *
 * How text is fetched
 *   1. The pages of a work are enumerated with list=allpages on its title prefix (as a generator, so
 *      prop=info returns the page sizes in the same request), following the continuation. Works whose
 *      poems are free-standing pages are enumerated from the links of their contents page (prop=links).
 *   2. Text comes from action=parse. prop=extracts (TextExtracts) was tried first: it returns a single
 *      whole-page extract per request (exlimit is forced to 1 without exintro) and is empty for pages
 *      that only transclude scans, so at 10 requests a minute it is of no use. Instead the script has
 *      the parser render a small wikitext that transcludes up to BATCH_PAGES pages ({{:Title}}) with a
 *      marker between them, and cuts the returned HTML at the markers. That resolves every kind of
 *      storage found on the three wikis: text typed into the page, `Book/Poem` subpages, and pages that
 *      only transclude scans from the Page: namespace.
 *   3. The HTML is stripped to text: headers, navigation, licence boxes, footnotes, page and line numbers,
 *      tables of contents and anything marked ws-noexport are dropped (DROP_CLASS), and so are prose
 *      paragraphs (prefaces, notes, commentaries). Lines already seen on an earlier page are not counted
 *      twice, so overlapping editions and "whole text" pages do no harm.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE_DIR = path.join(ROOT, ".cache", "lexicon");
const OUT_DIR = path.join(ROOT, "lib", "lexicon");
const USER_AGENT = process.env.LEXICON_UA || "verso-lexicon-builder/1.0 (poetry word-frequency script)";

/* ------------------------------------------------------------------------------------------------
 * Sources: public-domain poetry only (every author died before 1950)
 *
 *   author, work   what the entry is (they make up the "Sources:" line of the generated files)
 *   prefix         title prefix(es): every page below it is taken (`Work/Poem` subpages); one request each
 *   toc            contents page(s): their subpages, as far as the contents page links to them. Same
 *                  result as `prefix` on wikis whose contents pages are complete, but fifty works
 *                  cost one request instead of fifty
 *   links          page(s) whose every main-namespace link is taken (works whose poems are free-standing
 *                  pages rather than subpages)
 *   pages          explicit page titles
 *   only, skip     regular expressions on the title, applied to all of the above
 * ---------------------------------------------------------------------------------------------- */

const SOURCES = {
  en: [],
  fr: [
    { author: "Baudelaire", work: "Les Fleurs du mal (1861)", prefix: "Les Fleurs du mal (1861)/" },
    { author: "Baudelaire", work: "Les Épaves", links: "Épaves (Baudelaire, 1866)" },
    { author: "Hugo", work: "Les Contemplations", prefix: "Les Contemplations/" },
    { author: "Hugo", work: "La Légende des siècles", prefix: "La Légende des siècles/" },
    { author: "Hugo", work: "Les Châtiments", prefix: "Les Châtiments/" },
    { author: "Hugo", work: "Les Orientales", prefix: "Les Orientales/" },
    { author: "Hugo", work: "Les Feuilles d’automne", prefix: "Les Feuilles d’automne/" },
    { author: "Hugo", work: "Les Chants du crépuscule", prefix: "Les Chants du crépuscule/" },
    { author: "Hugo", work: "Les Voix intérieures", prefix: "Les Voix intérieures/" },
    { author: "Hugo", work: "Les Rayons et les Ombres", prefix: "Les Rayons et les Ombres/" },
    { author: "Hugo", work: "Odes et Ballades", prefix: "Odes et Ballades/" },
    { author: "Hugo", work: "L’Année terrible", prefix: "L’Année terrible/" },
    { author: "Hugo", work: "Les Chansons des rues et des bois", links: "Les Chansons des rues et des bois" },
    { author: "Hugo", work: "L’Art d’être grand-père", links: "L’Art d’être grand-père" },
    { author: "Hugo", work: "Les Quatre Vents de l’esprit", prefix: "Les Quatre Vents de l’esprit/" },
    { author: "Hugo", work: "Toute la lyre", prefix: "Toute la lyre/" },
    { author: "Hugo", work: "La Fin de Satan", links: "La Fin de Satan" },
    { author: "Hugo", work: "Dieu", prefix: "Dieu/" },
    { author: "Verlaine", work: "Poèmes saturniens", prefix: "Poèmes saturniens (1866)/", links: "Poèmes saturniens (1866)" },
    { author: "Verlaine", work: "Fêtes galantes", prefix: "Fêtes galantes (1891)/", links: "Fêtes galantes (1891)" },
    { author: "Verlaine", work: "La Bonne Chanson", prefix: "La Bonne Chanson (1891)/", links: "La Bonne Chanson (1891)" },
    { author: "Verlaine", work: "Romances sans paroles", prefix: "Romances sans paroles (1891)/", links: "Romances sans paroles (1891)" },
    { author: "Verlaine", work: "Sagesse", prefix: "Sagesse (1893)/", links: "Sagesse (1893)" },
    { author: "Verlaine", work: "Jadis et naguère", prefix: "Jadis et naguère (1891)/", links: "Jadis et naguère (1891)" },
    { author: "Verlaine", work: "Amour", prefix: "Amour (Verlaine)/" },
    { author: "Verlaine", work: "Parallèlement", prefix: "Parallèlement/" },
    { author: "Verlaine", work: "Chansons pour elle", links: "Chansons pour elle" },
    { author: "Rimbaud", work: "Poésies", prefix: "Poésies (Rimbaud)/" },
    { author: "Mallarmé", work: "Poésies (1914)", prefix: "Poésies (Mallarmé, 1914, 8e éd.)/" },
    { author: "Apollinaire", work: "Alcools", prefix: "Alcools/" },
    { author: "Apollinaire", work: "Calligrammes", prefix: "Calligrammes/" },
    { author: "Apollinaire", work: "Le Bestiaire", links: "Le Bestiaire, ou Cortège d’Orphée" },
    { author: "Heredia", work: "Les Trophées", prefix: "Les Trophées/" },
    { author: "Lamartine", work: "Méditations poétiques", links: "Méditations poétiques/Édition de 1860" },
    { author: "Lamartine", work: "Nouvelles Méditations poétiques", links: "Nouvelles Méditations poétiques/Édition de 1860" },
    { author: "Lamartine", work: "Harmonies poétiques et religieuses", prefix: "Harmonies poétiques et religieuses/" },
    { author: "La Fontaine", work: "Fables", prefix: "Fables de La Fontaine (éd. 1874)/", links: "Fables de La Fontaine (éd. 1874)" },
    { author: "Gautier", work: "Émaux et Camées", prefix: "Émaux et Camées/" },
    { author: "Gautier", work: "La Comédie de la Mort", links: "La Comédie de la Mort (1838)" },
    { author: "Nerval", work: "Les Chimères", prefix: "Les Chimères/" },
    { author: "Leconte de Lisle", work: "Poèmes antiques", prefix: "Poèmes antiques/" },
    { author: "Leconte de Lisle", work: "Poèmes barbares", links: "Poèmes barbares" },
    { author: "Leconte de Lisle", work: "Poèmes tragiques", links: "Poèmes tragiques", prefix: "Poèmes tragiques/" },
    { author: "Leconte de Lisle", work: "Derniers Poèmes", links: "Derniers Poèmes de Leconte de Lisle" },
    { author: "Musset", work: "Premières Poésies", prefix: "Premières Poésies (Musset)/", links: "Premières Poésies (Musset)" },
    { author: "Musset", work: "Poésies nouvelles", prefix: "Poésies nouvelles (1836-1852)/" },
    { author: "Vigny", work: "Poèmes antiques et modernes", prefix: "Poèmes antiques et modernes/" },
    { author: "Vigny", work: "Les Destinées", prefix: "Les Destinées (recueil)/" },
    { author: "Desbordes-Valmore", work: "Élégies et poésies nouvelles", prefix: "Élégies et poésies nouvelles/" },
    { author: "Desbordes-Valmore", work: "Les Pleurs", prefix: "Les Pleurs/" },
    { author: "Desbordes-Valmore", work: "Bouquets et prières", prefix: "Bouquets et prières/" },
    { author: "Banville", work: "Les Cariatides", prefix: "Les Cariatides (Théodore de Banville)/" },
    { author: "Banville", work: "Les Stalactites", links: "Les Stalactites (Banville)" },
    { author: "Banville", work: "Odelettes", links: "Odelettes (Banville)" },
    { author: "Banville", work: "Odes funambulesques", prefix: "Odes funambulesques/" },
    { author: "Banville", work: "Les Exilés", prefix: "Les Exilés (Banville)/" },
    { author: "Sully Prudhomme", work: "Stances et Poèmes", prefix: "Stances et Poèmes/" },
    { author: "Sully Prudhomme", work: "Les Solitudes", links: "Les Solitudes" },
    { author: "Sully Prudhomme", work: "Poésies 1872-1878", prefix: "Œuvres de Sully Prudhomme/Poésies 1872-1878/" },
    { author: "Laforgue", work: "Le Sanglot de la Terre", links: "Le Sanglot de la Terre" },
    { author: "Laforgue", work: "Les Complaintes", prefix: "Les Complaintes (Mercure de France 1922)/" },
    { author: "Laforgue", work: "L’Imitation de Notre-Dame la Lune", prefix: "L’Imitation de Notre-Dame la Lune (Mercure de France 1922)/" },
    { author: "Laforgue", work: "Des Fleurs de bonne volonté", links: "Des Fleurs de bonne volonté" },
    { author: "Corbière", work: "Les Amours jaunes", links: "Les Amours jaunes" },
    { author: "Verhaeren", work: "Les Flamandes", links: "Les Flamandes" },
    { author: "Verhaeren", work: "Les Moines", links: "Les Moines (Recueil)" },
    { author: "Verhaeren", work: "Les Soirs", links: "Les Soirs" },
    { author: "Verhaeren", work: "Les Campagnes hallucinées; Les Villes tentaculaires", links: "Les Villes tentaculaires, précédées des Campagnes hallucinées (Verhaeren)" },
    { author: "Verhaeren", work: "Les Heures claires", links: "Les Heures claires" },
    { author: "Samain", work: "Au jardin de l’infante", prefix: "Au jardin de l’infante/" },
    { author: "Samain", work: "Le Chariot d’or", prefix: "Le Chariot d’or/" },
    { author: "Cros", work: "Le Coffret de santal", prefix: "Le Coffret de santal (éd. 1879)/", links: "Le Coffret de santal (éd. 1879)" },
    { author: "Cros", work: "Le Collier de griffes", prefix: "Le Collier de griffes/", skip: /\/Prose\// },
    { author: "Rollinat", work: "Les Névroses", prefix: "Les Névroses (Rollinat)/" },
    { author: "Coppée", work: "Les Humbles", links: "Les Humbles (Coppée)" },
    { author: "Vivien", work: "Études et Préludes", links: "Études et Préludes (1901)" },
    { author: "Vivien", work: "Évocations", links: "Évocations (Vivien)" },
    { author: "Noailles", work: "Le Cœur innombrable", prefix: "Le Cœur innombrable/" },
    { author: "Noailles", work: "L’Ombre des jours", prefix: "L’Ombre des jours/" },
    { author: "Noailles", work: "Les Vivants et les Morts", prefix: "Les Vivants et les Morts/" },
  ],
  cs: [],
};

/** Subpages that are never poems, whatever the work. */
const SKIP_TITLE = {
  en: /\/(?:Contents|Index( of .*)?|Preface.*|Introduction.*|Notes?( .*)?|Front matter|Title( page)?|Errata|Advertisement|Appendix.*|Glossary|Bibliography|Memoir.*|Life of .*)$/i,
  fr: /\/(?:Texte entier|Table( des matières)?|Préface.*|Avertissement.*|Introduction|Notes?( .*)?|Notice.*|Commentaire|Bibliographie|Historique|Variantes.*|(?:Les )?Manuscrits?( .*)?|Illustrations.*|Errata|Index.*)$/i,
  cs: /\/(?:Obsah|Předmluva.*|Doslov.*|Poznámk[ay].*|Úvod|Rejstřík.*|Vysvětlivky.*|Ediční poznámka|Tiráž)$/i,
};

/* ------------------------------------------------------------------------------------------------
 * HTTP: sequential, paused, cached, retried
 * ---------------------------------------------------------------------------------------------- */

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const OFFLINE = flag("--offline");
let pauseMs = Math.max(0, Number(process.env.LEXICON_PAUSE_MS ?? 200));
/** After the first 429: one request every 6.5 s keeps an anonymous client under 10 requests a minute. */
const SLOW_PAUSE_MS = 6500;
const MAX_ATTEMPTS = 40;
/** Shared with any other run of this script on the same checkout, so that together they stay sequential. */
const PACE_FILE = path.join(CACHE_DIR, ".pace");
const net = { requests: 0, cacheHits: 0, retries: 0 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.error(...a);

/** Waits until this process — and any sibling — has been quiet for the pause, then claims the slot. */
async function takeTurn() {
  for (;;) {
    let last = 0;
    try {
      const [at, pause] = fs.readFileSync(PACE_FILE, "utf8").split(" ").map(Number);
      last = at || 0;
      if (pause > pauseMs && Date.now() - last < 600_000) pauseMs = pause; // a sibling was told to slow down
    } catch {
      /* first request ever */
    }
    const wait = last + pauseMs - Date.now();
    if (wait <= 0) break;
    await sleep(wait + Math.random() * 40);
  }
  stamp();
}

/** Called when a request starts and again when it ends, so the pause runs from the end of the last one. */
function stamp() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(PACE_FILE, `${Date.now()} ${pauseMs}`);
}

/** 53-bit string hash (cyrb53) — only names cache files; the full key is stored and checked on read. */
function hash53(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

const slug = (s) => s.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48);

function cacheFile(lang, kind, key) {
  return path.join(CACHE_DIR, lang, kind, `${slug(key) || "x"}-${hash53(key)}.json`);
}

function readCache(lang, kind, key) {
  try {
    const rec = JSON.parse(fs.readFileSync(cacheFile(lang, kind, key), "utf8"));
    if (rec.key === key) {
      net.cacheHits++;
      return rec.data;
    }
  } catch {
    /* not cached */
  }
  return undefined;
}

function writeCache(lang, kind, key, data) {
  const file = cacheFile(lang, kind, key);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ key, fetched: new Date().toISOString(), data }));
}

/** One polite HTTP request; returns the body text. Retries 429/5xx/network errors with backoff. */
async function politeFetch(url, init = {}) {
  if (OFFLINE) throw new Error("offline: " + url.slice(0, 120));
  for (let attempt = 1; ; attempt++) {
    await takeTurn();
    let res = null;
    let body = "";
    let failure = "";
    try {
      net.requests++;
      res = await fetch(url, {
        ...init,
        headers: { "User-Agent": USER_AGENT, ...(init.headers ?? {}) },
        signal: AbortSignal.timeout(240_000),
      });
      body = await res.text();
    } catch (e) {
      failure = String(e?.cause?.message ?? e?.message ?? e);
    }
    stamp();
    if (res?.ok) return body;
    const status = res?.status ?? 0;
    if (res && status !== 429 && status < 500) {
      throw new Error(`HTTP ${status} for ${url.slice(0, 160)}: ${body.slice(0, 200)}`);
    }
    if (attempt >= MAX_ATTEMPTS) throw new Error(`giving up after ${attempt} attempts (${status || failure}): ${url.slice(0, 160)}`);
    net.retries++;
    const retryAfter = Number(res?.headers.get("retry-after"));
    let delay = Math.min(120_000, 2000 * 2 ** Math.min(attempt - 1, 6));
    if (retryAfter > 0) delay = Math.min(300_000, retryAfter * 1000 + 1000);
    else if (status === 429) delay = Math.max(delay, 10_000);
    if (status === 429 && pauseMs < SLOW_PAUSE_MS) {
      pauseMs = SLOW_PAUSE_MS;
      log(`  rate-limited (HTTP 429): slowing down to one request every ${SLOW_PAUSE_MS / 1000} s`);
    }
    log(`  ${status || failure} — retry ${attempt} in ${Math.round(delay / 1000)} s`);
    await sleep(delay);
  }
}

/** MediaWiki API call (cached by its parameters). POST when the parameters are long. */
async function api(lang, params, { cache = true } = {}) {
  const sorted = Object.fromEntries(
    Object.entries({ format: "json", formatversion: "2", ...params })
      .map(([k, v]) => [k, String(v)])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
  const key = new URLSearchParams(sorted).toString();
  const kind = sorted.action === "parse" ? "parse" : "query";
  if (cache) {
    const hit = readCache(lang, kind, key);
    if (hit !== undefined) return hit;
  }
  const endpoint = `https://${lang}.wikisource.org/w/api.php`;
  const qs = new URLSearchParams({ ...sorted, maxlag: "5" }).toString();
  for (let attempt = 1; ; attempt++) {
    const body =
      qs.length > 1800
        ? await politeFetch(endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: qs })
        : await politeFetch(`${endpoint}?${qs}`);
    let json;
    try {
      json = JSON.parse(body);
    } catch {
      throw new Error(`non-JSON API answer from ${lang}.wikisource.org: ${body.slice(0, 200)}`);
    }
    const code = json.error?.code;
    if ((code === "maxlag" || code === "ratelimited" || code === "readonly") && attempt < 8) {
      log(`  API says ${code} — waiting`);
      await sleep(5000 * attempt);
      continue;
    }
    if (cache && !json.error) writeCache(lang, kind, key, json);
    return json;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Enumerating and fetching pages
 * ---------------------------------------------------------------------------------------------- */

const byTitle = (a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0);

/** All non-redirect pages whose title starts with `prefix`: [{ title, length }] sorted by title. */
async function listPrefix(lang, prefix, namespace = 0) {
  const out = [];
  let cont = {};
  while (cont) {
    const j = await api(lang, {
      action: "query",
      generator: "allpages",
      gapprefix: prefix,
      gapnamespace: namespace,
      gapfilterredir: "nonredirects",
      gaplimit: "max",
      prop: "info",
      ...cont,
    });
    if (j.error) throw new Error(`${lang} allpages "${prefix}": ${j.error.info}`);
    for (const p of j.query?.pages ?? []) out.push({ title: p.title, length: p.length ?? 0 });
    cont = j.continue ?? null;
  }
  if (!out.length) log(`  ! ${lang}: nothing under the prefix "${prefix}"`);
  return out.sort(byTitle);
}

/** Main-namespace pages linked from the given pages (50 of them per request): [{ title, length }]. */
async function listLinks(lang, titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const chunk = titles.slice(i, i + 50).join("|");
    let cont = {};
    while (cont) {
      const j = await api(lang, { action: "query", generator: "links", gplnamespace: 0, gpllimit: "max", prop: "info", titles: chunk, ...cont });
      if (j.error) throw new Error(`${lang} links of "${chunk.slice(0, 80)}…": ${j.error.info}`);
      for (const p of j.query?.pages ?? []) if (!p.missing && !p.invalid && p.ns === 0) out.set(p.title, { title: p.title, length: p.length ?? 0 });
      cont = j.continue ?? null;
    }
  }
  if (!out.size) log(`  ! ${lang}: no links found on "${titles.join('", "')}"`);
  return [...out.values()].sort(byTitle);
}

/** Sizes of explicitly named pages (redirects followed); missing titles are reported and dropped. */
async function pageInfo(lang, titles) {
  const out = [];
  for (let i = 0; i < titles.length; i += 50) {
    const j = await api(lang, { action: "query", prop: "info", redirects: 1, titles: titles.slice(i, i + 50).join("|") });
    if (j.error) throw new Error(`${lang} info: ${j.error.info}`);
    for (const p of j.query?.pages ?? []) {
      if (p.missing || p.invalid) log(`  ! ${lang}: no such page "${p.title}"`);
      else out.push({ title: p.title, length: p.length ?? 0 });
    }
  }
  return out;
}

const BATCH_PAGES = Number(process.env.LEXICON_BATCH ?? 25); // pages per parse request …
const BATCH_BYTES = 300_000; // … or this much wikitext, whichever comes first
/** A page that only transcludes scans has tiny wikitext; assume it expands to about this much. */
const TRANSCLUSION_GUESS = 6000;
const MARK = (i) => `@@VERSO-PAGE-${i}@@`;
const MARK_RE = /@@VERSO-PAGE-(\d+|END)@@/g;

/**
 * Rendered HTML of many pages in few requests: Map(title -> html). Each request parses a wikitext that
 * transcludes a batch of pages; the result is cut at the markers and cached per page, so editing
 * SOURCES later only fetches what is new.
 */
async function fetchPages(lang, pages, onProgress = () => {}) {
  const html = new Map();
  const todo = [];
  for (const p of pages) {
    const hit = readCache(lang, "page", p.title);
    if (hit !== undefined) html.set(p.title, hit.html);
    else todo.push(p);
  }
  if (OFFLINE) {
    if (todo.length) log(`  ! offline: ${todo.length} uncached pages skipped (first: "${todo[0].title}")`);
    return html;
  }
  const batches = [];
  let cur = [];
  let bytes = 0;
  for (const p of todo) {
    const weight = Math.max(p.length, TRANSCLUSION_GUESS);
    if (cur.length && (cur.length >= BATCH_PAGES || bytes + weight > BATCH_BYTES)) {
      batches.push(cur);
      cur = [];
      bytes = 0;
    }
    cur.push(p);
    bytes += weight;
  }
  if (cur.length) batches.push(cur);
  let done = pages.length - todo.length;
  for (const batch of batches) {
    for (const [title, h] of await parseBatch(lang, batch.map((p) => p.title))) {
      html.set(title, h);
      writeCache(lang, "page", title, { html: h });
    }
    done += batch.length;
    onProgress(done, pages.length);
  }
  return html;
}

/** Parse one batch; on failure, or when the parser's include limit is hit, split it and try again. */
async function parseBatch(lang, titles) {
  const out = new Map();
  const wikitext =
    titles.map((t, i) => `<div class="verso-mark">${MARK(i)}</div>\n{{:${t}}}\n`).join("") + `<div class="verso-mark">${MARK("END")}</div>`;
  let j = null;
  let problem = "";
  try {
    j = await api(
      lang,
      { action: "parse", contentmodel: "wikitext", prop: "text|limitreportdata", disableeditsection: 1, disabletoc: 1, text: wikitext },
      { cache: false },
    );
    if (j.error) problem = `${j.error.code}: ${j.error.info}`;
  } catch (e) {
    problem = String(e.message ?? e);
  }
  const text = j?.parse?.text ?? "";
  const lim = (j?.parse?.limitreportdata ?? []).find((r) => r.name === "limitreport-postexpandincludesize");
  if (!problem && ((lim && Number(lim[0]) >= Number(lim[1])) || /post-expand include size too large/.test(text))) {
    problem = "post-expand include size exceeded";
  }
  if (process.env.LEXICON_DEBUG) {
    const rep = Object.fromEntries((j?.parse?.limitreportdata ?? []).map((r) => [r.name.replace("limitreport-", ""), r[1] !== undefined ? `${r[0]}/${r[1]}` : r[0]]));
    log(`  [debug] batch of ${titles.length}: html ${text.length} chars; ${JSON.stringify(rep)}`);
  }
  const marks = [...text.matchAll(MARK_RE)];
  if (!problem && marks.length !== titles.length + 1) problem = `found ${marks.length} of ${titles.length + 1} page markers`;
  if (problem) {
    if (titles.length === 1) {
      // Last resort: the page's own rendering, whatever it holds.
      log(`  ! ${lang}: "${titles[0]}" — ${problem}; falling back to action=parse&page=`);
      const one = await api(lang, { action: "parse", page: titles[0], prop: "text", disableeditsection: 1, disabletoc: 1, redirects: 1 }, { cache: false });
      out.set(titles[0], one.parse?.text ?? "");
      return out;
    }
    log(`  ${lang}: batch of ${titles.length} failed (${problem}); splitting`);
    const mid = Math.ceil(titles.length / 2);
    for (const half of [titles.slice(0, mid), titles.slice(mid)]) for (const [t, h] of await parseBatch(lang, half)) out.set(t, h);
    return out;
  }
  for (let i = 0; i < titles.length; i++) {
    out.set(titles[i], text.slice(marks[i].index + marks[i][0].length, marks[i + 1].index));
  }
  return out;
}

/* ------------------------------------------------------------------------------------------------
 * HTML -> text
 * ---------------------------------------------------------------------------------------------- */

/** Elements dropped with everything inside them, by class … */
const DROP_CLASS = new RegExp(
  "(?:^|\\s)(?:" +
    [
      "ws-noexport", // Wikisource convention on all three wikis: navigation, headers, audio boxes …
      "noprint",
      "mw-editsection",
      "reference", // footnote markers
      "references", // … and the notes themselves
      "mw-references-wrap",
      "mw-cite-backlink",
      "toc",
      "ws-summary", // fr: table of contents of a work
      "tableItem", // fr: one table-of-contents line
      "headertemplate",
      "footertemplate",
      "wst-header", // en: {{header}}
      "wst-header-[a-z-]+",
      "header_notes",
      "licenseContainer", // en: {{PD-old}} and friends
      "licence-?[a-zA-Z]*",
      "license-?[a-zA-Z]*",
      "pagenum",
      "ws-pagenum",
      "pagenumber",
      "wst-pline", // en: verse line numbers
      "wst-rh", // en: running header
      "numVers", // fr: verse line numbers
      "metadata",
      "mbox[a-z-]*",
      "ambox",
      "tmbox",
      "ombox",
      "navbox",
      "catlinks",
      "error",
      "mw-ext-cite-error",
      "thumbcaption",
      "gallerytext",
      "verso-mark",
    ].join("|") +
    ")(?:\\s|$)",
);
/** … by id … */
const DROP_ID = /^(?:headertemplate|footertemplate|subheader|ws-data|toc|headerContainer|navigationHeader|navigationFooter|textinfo)$/;
/** … and by tag. */
const DROP_TAG = new Set(["style", "script", "noscript", "figure", "figcaption", "audio", "video", "math", "svg", "map", "select", "button", "form", "textarea"]);
const VOID_TAG = new Set(["br", "hr", "img", "input", "meta", "link", "wbr", "area", "base", "col", "embed", "source", "track", "param"]);
const BLOCK_TAG = new Set(
  "p div br hr li ul ol dl dt dd table thead tbody tfoot tr td th caption h1 h2 h3 h4 h5 h6 blockquote pre center section article header footer address".split(" "),
);
const NAMED_ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", shy: "", ndash: "–", mdash: "—", hellip: "…", laquo: "«", raquo: "»" };
/** A <p> this long without a single line break inside is prose, not verse. */
const PROSE_CHARS = 300;
/** Inline elements that some verse templates use instead of <br> to end a line. */
const LINE_CLASS = /(?:^|[\s_-])(?:line|verse|vers|stanza|poem)(?:[\s_-]|$)/i;

function decodeEntities(s) {
  if (!s.includes("&")) return s;
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : " ";
    }
    return NAMED_ENTITY[e] ?? " ";
  });
}

const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(attrs);
  return m ? (m[1] ?? m[2]) : "";
};

/**
 * Text of a rendered page without the boilerplate: { text, linked, prose }.
 *   linked  share of the text that sits inside links — contents pages and indexes are nearly all links
 *   prose   characters dropped as prose paragraphs
 */
function htmlToText(html) {
  const tagRe = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  const stack = []; // { tag, drops, link, pre }
  const out = [];
  let dropDepth = 0;
  let linkDepth = 0;
  let preDepth = 0;
  let total = 0;
  let linked = 0;
  let prose = 0;
  let last = 0;
  let para = null; // the open <p>: { start, total, linked, verse }
  const emit = (raw) => {
    if (dropDepth || !raw) return;
    const t = decodeEntities(raw);
    out.push(t);
    const n = t.replace(/\s+/g, "").length;
    total += n;
    if (linkDepth) linked += n;
    if (para && preDepth && t.includes("\n")) para.verse = true;
  };
  const closePara = () => {
    if (!para) return;
    const len = total - para.total;
    if (!para.verse && len >= PROSE_CHARS) {
      out.length = para.start;
      prose += len;
      linked = para.linked;
      total = para.total;
    }
    para = null;
  };
  for (let m; (m = tagRe.exec(html)); ) {
    emit(html.slice(last, m.index));
    last = tagRe.lastIndex;
    if (!m[2]) continue; // comment
    const tag = m[2].toLowerCase();
    const attrs = m[3] ?? "";
    if (m[1]) {
      // closing tag: unwind to the matching opener (stray closers are ignored)
      let k = stack.length - 1;
      while (k >= 0 && stack[k].tag !== tag) k--;
      if (k < 0) continue;
      while (stack.length > k) {
        const e = stack.pop();
        if (e.tag === "p") closePara();
        if (e.drops) dropDepth--;
        if (e.link) linkDepth--;
        if (e.pre) preDepth--;
      }
      if (!dropDepth && BLOCK_TAG.has(tag)) out.push("\n");
      continue;
    }
    if (tag === "br" && para) para.verse = true;
    if (!dropDepth && BLOCK_TAG.has(tag)) out.push("\n");
    if (VOID_TAG.has(tag) || attrs.endsWith("/")) continue;
    const cls = attr(attrs, "class");
    const style = attr(attrs, "style");
    const drops = DROP_TAG.has(tag) || DROP_CLASS.test(cls) || DROP_ID.test(attr(attrs, "id")) || /display\s*:\s*none/i.test(style);
    const link = tag === "a";
    const pre = tag === "pre" || /white-space\s*:\s*pre/i.test(style);
    if (para && LINE_CLASS.test(cls)) para.verse = true;
    if (tag === "p" && !dropDepth) {
      closePara();
      para = { start: out.length, total, linked, verse: false };
    }
    if (drops) dropDepth++;
    if (link) linkDepth++;
    if (pre) preDepth++;
    stack.push({ tag, drops, link, pre });
  }
  emit(html.slice(last));
  closePara();
  const text = out
    .join("")
    .replace(/[­​-‍⁠﻿]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
  return { text, linked: total ? linked / total : 0, prose };
}

/* ------------------------------------------------------------------------------------------------
 * Tokenisation
 * ---------------------------------------------------------------------------------------------- */

/** Canonical Roman numerals, used to drop section numbers ("XII") and years ("MDCCCXLVIII"). */
const ROMAN = (() => {
  const parts = [
    ["", "c", "cc", "ccc", "cd", "d", "dc", "dcc", "dccc", "cm"],
    ["", "x", "xx", "xxx", "xl", "l", "lx", "lxx", "lxxx", "xc"],
    ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"],
  ];
  const drop = new Set();
  for (let n = 2; n < 4000; n++) {
    const r = "m".repeat(Math.floor(n / 1000)) + parts[0][Math.floor(n / 100) % 10] + parts[1][Math.floor(n / 10) % 10] + parts[2][n % 10];
    // 2…399 are plausible poem or section numbers; anything of four letters or more is a year or a page.
    // Short numerals from 400 up are left alone because they are words: "mix", "dix", "mi", "di" …
    if (n < 400 || r.length >= 4) drop.add(r);
  }
  return drop;
})();

const LANGS = {
  en: {
    name: "EN",
    word: /^[a-z]+(?:'[a-z]+)*$/,
    oneLetter: new Set(["a", "i", "o"]),
    keepRoman: new Set(),
  },
  fr: {
    name: "FR",
    word: /^[a-zàâäæçéèêëîïôöœùûüÿ]+$/,
    oneLetter: new Set(["a", "à", "y", "ô"]),
    keepRoman: new Set(["ci"]), // « celui-ci », « ci-gît »
  },
  cs: {
    name: "CS",
    word: /^[a-záčďéěíňóřšťúůýž]+$/,
    oneLetter: new Set(["a", "i", "k", "o", "s", "u", "v", "z"]),
    keepRoman: new Set(["li"]), // the particle « -li »
  },
};

/** French proclitics that lose their vowel before an apostrophe: « l'amour » counts « amour » only. */
const FR_ELIDED = new Set(["l", "d", "j", "n", "s", "m", "t", "c", "qu", "jusqu", "lorsqu", "puisqu", "quoiqu", "quelqu", "presqu", "entr", "contr", "aujourd"]);

const RUN_RE = /[\p{L}\p{M}\p{Nd}'-]+/gu;

/** Calls emit(word) for every countable word form in `text`. */
function tokenize(lang, text, emit) {
  const cfg = LANGS[lang];
  let t = text
    .normalize("NFC")
    .toLocaleLowerCase(lang)
    .normalize("NFC")
    .replace(/[’‘ʼ‛′`´]/g, "'")
    .replace(/[‐‑]/g, "-")
    .replace(/ſ/g, "s"); // long s
  if (lang === "en") {
    // English keeps a–z only: « blessèd » → blessed, « Phœbus » → phoebus, « naïve » → naive.
    t = t.replace(/æ/g, "ae").replace(/œ/g, "oe").normalize("NFD").replace(/\p{M}+/gu, "").normalize("NFC");
  }
  const add = (w) => {
    if (!w || w.length > 22 || !cfg.word.test(w)) return;
    if (w.length === 1) {
      if (!cfg.oneLetter.has(w)) return;
    } else if (ROMAN.has(w) && !cfg.keepRoman.has(w)) return;
    emit(w);
  };
  for (const run of t.match(RUN_RE) ?? []) {
    if (/\p{Nd}/u.test(run)) continue;
    if (lang === "en") {
      for (let w of run.split("-")) {
        w = w.replace(/^'+|'+$/g, "");
        if (w.endsWith("'s")) w = w.slice(0, -2).replace(/'+$/, "");
        add(w);
      }
    } else if (lang === "fr") {
      for (const m of run.matchAll(/([^'-]+)(['-]?)/g)) {
        if (m[2] === "'" && (FR_ELIDED.has(m[1]) || m[1].endsWith("qu"))) continue;
        add(m[1]);
      }
    } else {
      for (const w of run.split(/['-]/)) add(w);
    }
  }
}

const TIER_FLOOR = [256, 64, 16, 4, 2, 1];
const tierOf = (count) => TIER_FLOOR.findIndex((floor) => count >= floor);

/** Six arrays of words; inside a tier by falling count, then by code point. Hapaxes need 3+ letters. */
function bucket(counts) {
  const tiers = TIER_FLOOR.map(() => []);
  const entries = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  for (const [w, c] of entries) {
    if (c === 1 && w.length < 3) continue;
    tiers[tierOf(c)].push(w);
  }
  return tiers;
}

/* ------------------------------------------------------------------------------------------------
 * Building one language
 * ---------------------------------------------------------------------------------------------- */

/** Markup that must never survive the stripping; any hit is reported after a build. */
const SUSPECTS = ["wikisource", "wikipedia", "wikimedia", "span", "class", "align", "isbn", "http", "https", "www", "html", "div", "href", "px", "nbsp", "colspan", "djvu", "pdf", "jpg", "png", "svg", "thumb", "mw", "ws"];

/** Pages of one source, filtered, without those an earlier source already took. */
async function resolveSource(lang, src, taken) {
  const list = (v) => [v ?? []].flat();
  const pages = [];
  for (const prefix of list(src.prefix)) pages.push(...(await listPrefix(lang, prefix)));
  if (src.toc) {
    const tocs = list(src.toc);
    const linked = await listLinks(lang, tocs);
    pages.push(...linked.filter((p) => tocs.some((t) => p.title.startsWith(t + "/"))));
  }
  if (src.links) pages.push(...(await listLinks(lang, list(src.links))));
  if (src.pages?.length) pages.push(...(await pageInfo(lang, src.pages)));
  const self = new Set([...list(src.toc), ...list(src.links)]);
  return pages.filter((p) => {
    if (taken.has(p.title) || self.has(p.title)) return false;
    if (SKIP_TITLE[lang].test(p.title) || src.skip?.test(p.title) || (src.only && !src.only.test(p.title))) return false;
    taken.add(p.title);
    return true;
  });
}

const lineKey = (line) => line.toLowerCase().replace(/[^\p{L}]+/gu, "");

async function build(lang, { write = true, listOnly = false, find = [] } = {}) {
  const started = Date.now();
  const before = { ...net };
  const counts = new Map();
  const seenLines = new Set();
  const taken = new Set();
  const report = [];
  const found = [];
  const findSet = new Set(find);
  log(`\n== ${lang}: ${SOURCES[lang].length} sources`);
  for (const src of SOURCES[lang]) {
    const label = `${src.author}, ${src.work}`;
    const pages = await resolveSource(lang, src, taken);
    const row = { label, pages: pages.length, used: 0, tokens: 0, contents: 0, empty: 0, dupLines: 0, prose: 0 };
    report.push(row);
    if (listOnly) {
      console.log(`\n## ${label} — ${pages.length} pages`);
      for (const p of pages) console.log(`${String(p.length).padStart(8)}  ${p.title}`);
      continue;
    }
    const html = await fetchPages(lang, pages, (done, all) => log(`  ${label}: ${done}/${all} pages`));
    for (const p of pages) {
      const h = html.get(p.title);
      if (h === undefined) continue;
      const { text, linked, prose } = htmlToText(h);
      row.prose += prose;
      if (text.length < 40) {
        row.empty++;
        continue;
      }
      if (linked > 0.5) {
        row.contents++;
        continue;
      }
      const fresh = [];
      const keys = [];
      for (const line of text.split("\n")) {
        const key = lineKey(line);
        if (key.length >= 20) {
          if (seenLines.has(key)) {
            row.dupLines++;
            continue;
          }
          keys.push(key);
        }
        fresh.push(line);
      }
      for (const k of keys) seenLines.add(k); // only now: a refrain inside one page still counts each time
      let n = 0;
      for (const line of fresh) {
        tokenize(lang, line, (w) => {
          counts.set(w, (counts.get(w) ?? 0) + 1);
          n++;
          if (findSet.has(w)) found.push(`${w}\t${p.title}\t${line.trim()}`);
        });
      }
      if (n) row.used++;
      row.tokens += n;
    }
    log(`  ${label}: ${row.used}/${row.pages} pages, ${row.tokens} tokens`);
  }
  if (listOnly) return;

  const tiers = bucket(counts);
  const tokens = report.reduce((s, r) => s + r.tokens, 0);
  const pagesUsed = report.reduce((s, r) => s + r.used, 0);
  const kept = tiers.reduce((s, t) => s + t.length, 0);
  const out = [];
  out.push(`\n== ${LANGS[lang].name} ==`);
  out.push(`sources:`);
  for (const r of report) {
    const notes = [
      r.contents && `${r.contents} contents pages skipped`,
      r.empty && `${r.empty} empty`,
      r.dupLines && `${r.dupLines} repeated lines skipped`,
      r.prose && `${r.prose} chars of prose dropped`,
    ].filter(Boolean);
    out.push(`  ${String(r.used).padStart(5)} pages ${String(r.tokens).padStart(8)} tokens  ${r.label}${notes.length ? `  (${notes.join(", ")})` : ""}`);
  }
  out.push(`pages fetched:  ${pagesUsed} with text (of ${report.reduce((s, r) => s + r.pages, 0)} listed)`);
  out.push(`requests:       ${net.requests - before.requests} over the network, ${net.cacheHits - before.cacheHits} answered from .cache/lexicon`);
  out.push(`tokens:         ${tokens}`);
  out.push(`distinct forms: ${counts.size} seen, ${kept} kept (hapaxes shorter than 3 letters dropped)`);
  out.push(`forms per tier: ${tiers.map((t, i) => `${i}: ${t.length}`).join("   ")}`);
  out.push(`top 60:         ${[...counts].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([w]) => w).join(" ")}`);
  const suspects = SUSPECTS.filter((w) => counts.has(w)).map((w) => `${w}×${counts.get(w)}`);
  out.push(`markup check:   ${suspects.length ? `LOOK AT THESE (--find shows where they come from): ${suspects.join(" ")}` : "clean"}`);
  if (write) {
    const file = path.join(OUT_DIR, `${lang}-freq.ts`);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(file, renderModule(lang, tiers));
    out.push(`wrote:          ${path.relative(ROOT, file)} (${fs.statSync(file).size} bytes)`);
  }
  out.push(`time:           ${Math.round((Date.now() - started) / 1000)} s`);
  console.log(out.join("\n"));
  if (found.length) console.log(`\n-- lines with ${find.join(", ")} --\n${found.join("\n")}`);
}

/** "Hugo (Les Contemplations; Les Châtiments); Baudelaire (Les Fleurs du mal)" */
function sourcesLine(lang) {
  const byAuthor = new Map();
  for (const s of SOURCES[lang]) byAuthor.set(s.author, [...(byAuthor.get(s.author) ?? []), s.work]);
  return [...byAuthor].map(([a, works]) => `${a} (${works.join("; ")})`).join("; ");
}

/** One tier as a single template literal, source lines wrapped at ~110 columns with line continuations. */
function renderTier(words, width = 110) {
  const lines = [];
  let line = "  `";
  for (const w of words) {
    if (line.length + w.length + 2 > width && !/`$/.test(line)) {
      lines.push(line + "\\");
      line = "";
    }
    line += w + " ";
  }
  lines.push(line.replace(/ $/, "") + "`");
  return lines.join("\n");
}

function renderModule(lang, tiers) {
  return [
    "/**",
    " * Word forms observed in public-domain poetry on Wikisource, bucketed by frequency.",
    " * GENERATED by scripts/build-lexicon.mjs — do not edit by hand.",
    " * Tier 0 = seen ≥ 256 times, 1 = 64–255, 2 = 16–63, 3 = 4–15, 4 = 2–3, 5 = once.",
    ` * Sources: ${sourcesLine(lang)}`,
    " */",
    `export const ${LANGS[lang].name}_FREQ_TIERS: string[] = [`,
    ...tiers.map((words, i) => `${renderTier(words)}, // tier ${i}`),
    "];",
    "",
  ].join("\n");
}

/* ------------------------------------------------------------------------------------------------
 * CLI
 * ---------------------------------------------------------------------------------------------- */

const valueOf = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);

if (flag("--api")) {
  const [lang, query] = argv.slice(argv.indexOf("--api") + 1);
  console.log(JSON.stringify(await api(lang, Object.fromEntries(new URLSearchParams(query))), null, 1));
} else if (flag("--text")) {
  const [lang, titles] = argv.slice(argv.indexOf("--text") + 1);
  for (const [title, h] of await fetchPages(lang, await pageInfo(lang, titles.split("|")))) {
    const { text, linked, prose } = htmlToText(h);
    console.log(`\n======== ${title} — ${text.length} chars kept, ${Math.round(linked * 100)}% linked, ${prose} chars of prose dropped\n${text}`);
  }
} else {
  const find = (valueOf("--find") ?? "").split(",").filter(Boolean);
  const langs = argv.filter((a) => a in SOURCES);
  for (const lang of langs.length ? langs : Object.keys(SOURCES)) {
    await build(lang, { write: !flag("--no-write") && !flag("--list") && !find.length, listOnly: flag("--list"), find });
  }
}
