#!/usr/bin/env node
/**
 * build-lexicon.mjs — rebuilds lib/lexicon/{en,fr,cs}-freq.ts: word forms observed in public-domain
 * poetry on Wikisource, bucketed by how often the poets used them (for VERSO's rhyme finder).
 * No dependencies: Node 22 with its built-in fetch.
 *
 * Usage
 *   NODE_USE_ENV_PROXY=1 node scripts/build-lexicon.mjs [en|fr|cs ...]      (default: all three)
 *
 *   --no-write        print the stats only, leave lib/lexicon untouched
 *   --offline         never touch the network: build from the cache (whatever is not cached is skipped, loudly)
 *   --list            print the pages each source resolves to, fetch no text, write nothing
 *   --find a,b,c      print the lines in which these tokens were counted, with their page (writes nothing)
 *   --api <lang> '<query string>'
 *                     print one MediaWiki API response, e.g. to check a title before editing SOURCES:
 *                     --api fr 'action=query&list=allpages&apprefix=Les Contemplations/&aplimit=20'
 *   --text <lang> 'Title|Title'
 *                     print what the HTML stripper keeps of those pages
 *
 * Networking
 *   - Node's built-in fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 is set (Node >= 22.21).
 *     Behind a proxy (this sandbox) run it exactly as shown above; without a proxy the variable is harmless.
 *   - Everything fetched is cached under .cache/lexicon/ (repo root): API answers, the links of contents
 *     pages, and the rendered HTML of every page. Reruns do not refetch; delete the directory to rebuild
 *     from scratch.
 *   - Requests are strictly sequential with a pause between them (LEXICON_PAUSE_MS, default 200 ms).
 *     Wikimedia limits clients whose User-Agent carries no contact details to about 10 API requests per
 *     minute per IP address, across all its sites. The first HTTP 429 therefore switches the script to one
 *     request every 6.5 s for the rest of the run, and Retry-After is always honoured. On an address
 *     shared with other clients the quota is shared too, and a from-scratch build (about 170 requests) can
 *     take an hour or more; start with LEXICON_PAUSE_MS=6500 there to skip the first refusals.
 *   - To stay useful under that limit the script asks for many pages per request (see fetchPages).
 *   - Whoever runs this may set LEXICON_UA to a User-Agent of their own (Wikimedia grants 200 requests a
 *     minute to one that names a contact); the default below deliberately carries none.
 *   - LEXICON_DEBUG=1 logs every batch and every rate-limit wait; LEXICON_BATCH caps the pages per request.
 *
 * How text is fetched
 *   1. The pages of a work are enumerated with list=allpages on its title prefix (as a generator, so that
 *      prop=info returns the page sizes in the same request), following the continuation; or, cheaper,
 *      from the links on its contents page (prop=links, fifty contents pages per request).
 *   2. Text comes from action=parse. prop=extracts (TextExtracts) was tried first: it returns a single
 *      whole-page extract per request (exlimit is forced to 1 without exintro) and an empty one for pages
 *      that only transclude scans, so at 10 requests a minute it is of no use. Instead the script has
 *      the parser render a small wikitext that transcludes a batch of pages ({{:Title}}) with a marker
 *      between them, and cuts the returned HTML at the markers. That resolves every kind of storage found
 *      on the three wikis: text typed into the page, `Book/Poem` subpages, and pages that only transclude
 *      scans from the Page: namespace.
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
 *   dropLines      regular expression for lines of text that are apparatus, not verse
 * ---------------------------------------------------------------------------------------------- */

const SOURCES = {
  en: [
    { author: "Shakespeare", work: "Sonnets", toc: "Shakespeare's Sonnets (1883)" },
    { author: "Donne", work: "Poems (1633)", toc: "Poems (Donne)" },
    { author: "Milton", work: "Paradise Lost; Paradise Regained", toc: ["Paradise Lost (1674)", "Paradise Regained"] },
    { author: "Pope", work: "Works (1717); An Essay on Man", prefix: "The Works of Alexander Pope (1717)/", toc: "An Essay on Man" },
    { author: "Blake", work: "Songs of Innocence and of Experience", prefix: "Songs of Innocence and of Experience (1826)/" },
    { author: "Wordsworth and Coleridge", work: "Lyrical Ballads (1798)", toc: "Lyrical Ballads (1798)" },
    { author: "Scott", work: "The Lay of the Last Minstrel; Marmion; The Lady of the Lake", toc: ["The Lay of the Last Minstrel", "Marmion", "The Lady of the Lake"] },
    { author: "Byron", work: "Don Juan; Hebrew Melodies", toc: ["Don Juan (Byron, unsourced)", "Hebrew Melodies (Byron, 1815)"] },
    { author: "Shelley", work: "Queen Mab", toc: "Queen Mab" },
    { author: "Keats", work: "Poetical Works", toc: "The Poetical Works of John Keats" },
    { author: "Tennyson", work: "Poems, Chiefly Lyrical; In Memoriam; Idylls of the King", toc: ["Poems, Chiefly Lyrical", "In Memoriam (Tennyson)", "Idylls of the King"] },
    { author: "E. B. Browning", work: "Sonnets from the Portuguese; Aurora Leigh", toc: ["Prometheus Bound, and other poems/Sonnets from the Portuguese", "Aurora Leigh"] },
    { author: "R. Browning", work: "Dramatis Personæ; The Ring and the Book", toc: ["Dramatis Personæ", "The Ring and the Book"] },
    { author: "Brontë sisters", work: "Poems by Currer, Ellis, and Acton Bell", toc: "Poems by Currer, Ellis, and Acton Bell" },
    { author: "Longfellow", work: "Voices of the Night; The Song of Hiawatha; The Courtship of Miles Standish; Tales of a Wayside Inn", toc: ["Voices of the Night", "The Song of Hiawatha", "The Courtship of Miles Standish", "Tales of a Wayside Inn"] },
    { author: "Poe", work: "The Raven and Other Poems", toc: "The Raven and Other Poems" },
    { author: "Emerson", work: "May-Day and Other Pieces", toc: "May-day and other pieces" },
    { author: "Whitman", work: "Leaves of Grass (1882)", toc: "Leaves of Grass (1882)" },
    { author: "Dickinson", work: "Poems; Poems: Second Series; The Single Hound", toc: ["Poems (Dickinson)", "Poems: Second Series (Dickinson)", "The Single Hound"] },
    { author: "C. Rossetti", work: "Poems (1901)", toc: "Poems (Rossetti, 1901)" },
    { author: "Swinburne", work: "Poems and Ballads; A Century of Roundels", toc: ["Poems and Ballads (Swinburne)", "A Century of Roundels"] },
    { author: "Hopkins", work: "Poems", toc: "Poems of Gerard Manley Hopkins" },
    { author: "Hardy", work: "Wessex Poems", toc: "Wessex Poems and Other Verses" },
    { author: "Stevenson", work: "A Child's Garden of Verses", toc: "A Child's Garden of Verses" },
    { author: "Gilbert", work: "The Bab Ballads", toc: 'The "Bab" Ballads' },
    { author: "Housman", work: "A Shropshire Lad; Last Poems", toc: ["A Shropshire Lad", "Last Poems (Housman)"] },
    { author: "Kipling", work: "The Seven Seas; The Five Nations", toc: ["The Seven Seas", "The Five Nations"] },
    { author: "Yeats", work: "The Wanderings of Oisin; The Wind Among the Reeds; In the Seven Woods; The Wild Swans at Coole; Michael Robartes and the Dancer", toc: ["The Wanderings of Oisin and Other Poems", "The Wind Among the Reeds", "In the Seven Woods", "The Wild Swans at Coole (Collection)", "Michael Robartes and the Dancer"] },
    { author: "Dunbar", work: "Lyrics of Lowly Life; Complete Poems", toc: ["Lyrics of Lowly Life", "The Complete Poems of Paul Laurence Dunbar"] },
    { author: "Chesterton", work: "The Ballad of the White Horse", toc: "The Ballad of the White Horse" },
    { author: "Owen", work: "Poems", toc: "Poems by Wilfred Owen" },
    { author: "A. Lowell", work: "Sword Blades and Poppy Seed", toc: "Sword Blades and Poppy Seed" },
    { author: "Teasdale", work: "Rivers to the Sea; Flame and Shadow", toc: ["Rivers to the Sea (Collection)", "Flame and Shadow"] },
    { author: "McKay", work: "Harlem Shadows", toc: "Harlem Shadows" },
  ],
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
    { author: "Hugo", work: "Les Quatre Vents de l’esprit", prefix: "Les Quatre Vents de l’esprit/", skip: /\/Le Livre dramatique\// },
    { author: "Hugo", work: "Toute la lyre", prefix: "Toute la lyre/" },
    { author: "Hugo", work: "La Fin de Satan", links: "La Fin de Satan" },
    { author: "Hugo", work: "Dieu", prefix: "Dieu/", links: "Dieu (Victor Hugo)" },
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
    { author: "Lamartine", work: "Méditations poétiques", links: "Méditations poétiques/Édition de 1860", only: /^Œuvres complètes de Lamartine \(1860\)\/Tome 1\// },
    { author: "Lamartine", work: "Harmonies poétiques et religieuses", prefix: "Harmonies poétiques et religieuses/" },
    { author: "La Fontaine", work: "Fables", prefix: "Fables de La Fontaine (éd. 1874)/", links: "Fables de La Fontaine (éd. 1874)" },
    { author: "Gautier", work: "Émaux et Camées", prefix: "Émaux et Camées/" },
    { author: "Gautier", work: "La Comédie de la Mort", links: "La Comédie de la Mort (1838)" },
    { author: "Nerval", work: "Les Chimères", prefix: "Les Chimères/" },
    { author: "Leconte de Lisle", work: "Poèmes antiques", prefix: "Poèmes antiques/" },
    { author: "Leconte de Lisle", work: "Poèmes barbares", links: "Poèmes barbares" },
    { author: "Leconte de Lisle", work: "Poèmes tragiques", links: "Poèmes tragiques", skip: /Érinnyes/ },
    { author: "Leconte de Lisle", work: "Derniers Poèmes", links: "Derniers Poèmes de Leconte de Lisle" },
    { author: "Musset", work: "Premières Poésies", links: "Premières Poésies (Musset, éd. 1863)" },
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
  cs: [
    { author: "Mácha", work: "Máj", toc: "Máj (Mácha)" },
    { author: "Kollár", work: "Slávy dcera", toc: "Slávy dcera" },
    { author: "Čelakovský", work: "Ohlas písní ruských; Ohlas písní českých; Růže stolistá", toc: ["Ohlas písní ruských", "Ohlas písní českých", "Růže stolistá"] },
    { author: "Erben", work: "Kytice", toc: "Kytice z pověstí národních", skip: /\/Poznamenání$/ },
    {
      author: "Erben (collector)",
      work: "Prostonárodní české písně a říkadla",
      toc: "Prostonárodní české písně a říkadla",
      // the collector's apparatus: "(Nápěv 289.)", "Z Bydžovska. — Srov. Kol. II, 99."
      dropLines: /^\(?Náp[ěé]v\b|^Z \p{Lu}\p{L}+[sc]k[aá]\b|\bSro?v\.|\bSr\. /u,
    },
    { author: "Havlíček Borovský", work: "Tyrolské elegie; Král Lávra; Křest svatého Vladimíra", toc: "Křest svatého Vladimíra", pages: ["Tyrolské elegie", "Král Lávra"] },
    { author: "Nebeský", work: "Protichůdci", toc: "Protichůdci" },
    { author: "Mayer", work: "Písně v bouři; Znělky noční", pages: ["Písně v bouři", "Znělky noční"] },
    {
      author: "Neruda",
      work: "Hřbitovní kvítí; Knihy veršů; Písně kosmické; Balady a romance; Prosté motivy; Zpěvy páteční",
      toc: ["Hřbitovní kvítí", "Knihy veršů", "Písně kosmické", "Balady a romance", "Prosté motivy", "Zpěvy páteční"],
    },
    { author: "Hálek", work: "Večerní písně; V přírodě; Krásná Lejla", toc: ["Večerní písně", "V přírodě"], pages: ["Krásná Lejla"] },
    { author: "Heyduk", work: "Dřevorubec; Černé růže", toc: ["Dřevorubec", "Černé růže"] },
    {
      author: "Čech",
      work: "Písně otroka; Jitřní písně; Lešetínský kovář; Ve stínu lípy; Václav z Michalovic; Evropa; Dagmar; Sekáči; Hanuman; Husita na Baltu; Čerkes",
      toc: ["Písně otroka", "Jitřní písně", "Lešetínský kovář", "Ve stínu lípy", "Václav z Michalovic", "Evropa", "Dagmar", "Sekáči"],
      pages: ["Hanuman", "Husita na Baltu", "Čerkes"],
    },
    {
      author: "Sládek",
      work: "Básně; Na prahu ráje; Sluncem a stínem; Selské písně a české znělky; Starosvětské písničky; Skřivánčí písně; Zlatý máj; Zvony a zvonky; Směska; V zimním slunci; Za soumraku; České písně",
      toc: ["Básně (Sládek)", "Na prahu ráje", "Sluncem a stínem", "Selské písně a české znělky", "Starosvětské písničky a jiné písně", "Skřivánčí písně", "Zlatý máj", "Zvony a zvonky", "Směska", "V zimním slunci", "Za soumraku", "České písně"],
    },
    { author: "Krásnohorská", work: "Z máje žití; Rozpomínky; Bajky velkých", toc: ["Z máje žití", "Rozpomínky", "Bajky velkých"] },
    { author: "Zeyer", work: "Čechův příchod", toc: "Čechův příchod" },
    {
      author: "Vrchlický",
      work: "Eklogy a písně; Nové básně epické; Selské ballady; Na domácí půdě; Hořká jádra; Dni a noci; Fanfáry a kadence; Bodláčí z Parnassu; Sny o štěstí; Věčné evangelium",
      toc: ["Eklogy a písně", "Nové básně epické", "Selské ballady", "Na domácí půdě", "Hořká jádra", "Dni a noci", "Fanfáry a kadence", "Bodláčí z Parnassu", "Sny o štěstí"],
      pages: ["Věčné evangelium"],
    },
    { author: "Geisslová", work: "Immortelly", toc: "Immortelly" },
    { author: "Hlaváček", work: "Pozdě k ránu; Mstivá kantilena; Žalmy", toc: ["Pozdě k ránu", "Mstivá kantilena", "Žalmy (Hlaváček)"] },
    {
      author: "Sova",
      work: "Zlomená duše; Vybouřené smutky; Soumračnem věku; Ještě jednou se vrátíme; Lyrika lásky a života; Z mého kraje; Mladé bolesti",
      toc: ["Zlomená duše", "Vybouřené smutky", "Soumračnem věku", "Ještě jednou se vrátíme (1900)", "Lyrika lásky a života", "Z mého kraje", "Mladé bolesti"],
    },
    { author: "Březina", work: "Tajemné dálky; Svítání na západě; Větry od pólů; Stavitelé chrámu; Ruce", toc: ["Tajemné dálky", "Svítání na západě", "Větry od pólů", "Stavitelé chrámu", "Ruce"] },
    {
      author: "Dyk",
      work: "A porta inferi; Marnosti; Buřiči; Milá sedmi loupežníků; Giuseppe Moro; Lehké a těžké kroky; Devátá vlna; Okno; Noci chiméry; Pohádky z naší vesnice",
      toc: ["A porta inferi", "Marnosti", "Buřiči", "Milá sedmi loupežníků", "Giuseppe Moro", "Lehké a těžké kroky (1915)", "Devátá vlna", "Okno", "Noci chiméry", "Pohádky z naší vesnice (Dyk)"],
    },
    { author: "Gellner", work: "Po nás ať přijde potopa; Radosti života; Nové verše; Básnická pozůstalost", toc: ["Po nás ať přijde potopa", "Radosti života", "Nové verše", "Básnická pozůstalost"] },
    { author: "Mahen", work: "Plamínky", toc: "Plamínky" },
    { author: "Neumann", work: "Kniha lesů, vod a strání", toc: "Kniha lesů, vod a strání" },
    { author: "Wolker", work: "Host do domu; Těžká hodina; uncollected poems", toc: ["Host do domu", "Těžká hodina"], links: "Autor:Jiří Wolker", skip: /^(?:Dopis|Závěť|Host do domu$|Těžká hodina$)/ },
    { author: "Hora", work: "Strom v květu; Srdce a vřava světa; Tonoucí stíny; Dvě minuty ticha; Tvůj hlas; Máchovské variace", toc: ["Strom v květu", "Srdce a vřava světa", "Tonoucí stíny", "Dvě minuty ticha", "Tvůj hlas", "Máchovské variace"] },
    { author: "Orten", work: "poems", links: "Autor:Jiří Orten" },
    {
      author: "Halas",
      work: "Sepie; Kohout plaší smrt; Tvář; Hořec; Dokořán; Torso naděje; Naše paní Božena Němcová; Ladění; Thyrsos; A co?; V řadě; Staré ženy; Mladé ženy",
      toc: ["Sepie", "Kohout plaší smrt", "Tvář", "Hořec", "Dokořán", "Torso naděje", "Naše paní Božena Němcová", "Ladění", "Thyrsos", "A co?", "V řadě"],
      pages: ["Staré ženy", "Mladé ženy"],
    },
  ],
};

/** Subpages that are never poems, whatever the work. */
const SKIP_TITLE = {
  en: /\/(?:Contents|Index( of .*)?|Preface.*|Introduction.*|Notes?( .*)?|Front matter|Title( page)?|Errata|Advert.*|Appendix.*|Glossary|Bibliography|Memoir.*|Life of .*)$/i,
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
const MAX_RATE_WAITS = 120;
/** Shared with any other run of this script on the same checkout, so that together they stay sequential. */
const PACE_FILE = path.join(CACHE_DIR, ".pace");
const net = { requests: 0, cacheHits: 0, retries: 0 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.error(...a);
const warned = new Set();
/** A warning about SOURCES, printed once however often the API repeats the cause. */
const warn = (msg) => {
  if (!warned.has(msg)) log(`  ! ${msg}`);
  warned.add(msg);
};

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

/**
 * One polite HTTP request; returns the body text. A 429 is waited out for as long as Retry-After says
 * (up to MAX_RATE_WAITS times); server and network errors are retried `tries` times with backoff.
 */
async function politeFetch(url, init = {}, tries = 4) {
  let rateWaits = 0;
  let errors = 0;
  for (;;) {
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
    const what = `${status || failure} for ${url.slice(0, 120)}`;
    if (res && status !== 429 && status < 500) throw new Error(`HTTP ${what}: ${body.slice(0, 200)}`);
    net.retries++;
    const retryAfter = Number(res?.headers.get("retry-after"));
    let delay;
    if (status === 429) {
      if (++rateWaits > MAX_RATE_WAITS) throw new Error(`still rate-limited after ${MAX_RATE_WAITS} waits: ${what}`);
      delay = retryAfter > 0 ? Math.min(300_000, retryAfter * 1000 + 1000) : 15_000;
      if (pauseMs < SLOW_PAUSE_MS) {
        pauseMs = SLOW_PAUSE_MS;
        log(`  rate-limited (HTTP 429): slowing down to one request every ${SLOW_PAUSE_MS / 1000} s`);
      }
      if (process.env.LEXICON_DEBUG) log(`  [debug] 429 (${res.headers.get("x-cache") ?? "?"}), Retry-After ${retryAfter || "none"}; wait ${rateWaits}`);
      else if (rateWaits % 10 === 0) log(`  still rate-limited (HTTP 429), ${rateWaits} waits so far for this request`);
    } else {
      if (++errors >= tries) throw new Error(`giving up after ${errors} tries: ${what}`);
      delay = retryAfter > 0 ? Math.min(300_000, retryAfter * 1000 + 1000) : Math.min(120_000, 4000 * 2 ** (errors - 1));
      log(`  ${status || failure} — retry ${errors} in ${Math.round(delay / 1000)} s`);
    }
    await sleep(delay);
  }
}

/** MediaWiki API call (cached by its parameters); null when offline and not cached. POST when long. */
async function api(lang, params, { cache = true, tries = 4 } = {}) {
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
  if (OFFLINE) return null;
  const endpoint = `https://${lang}.wikisource.org/w/api.php`;
  const qs = new URLSearchParams({ ...sorted, maxlag: "5" }).toString();
  for (let attempt = 1; ; attempt++) {
    const body =
      qs.length > 1800
        ? await politeFetch(endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: qs }, tries)
        : await politeFetch(`${endpoint}?${qs}`, {}, tries);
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
    if (!j) {
      warn(`${lang}: offline, and the listing of "${prefix}" is not in the cache`);
      return [];
    }
    if (j.error) throw new Error(`${lang} allpages "${prefix}": ${j.error.info}`);
    for (const p of j.query?.pages ?? []) out.push({ title: p.title, length: p.length ?? 0 });
    cont = j.continue ?? null;
  }
  if (!out.length) warn(`${lang}: nothing under the prefix "${prefix}"`);
  return out.sort(byTitle);
}

/**
 * Main-namespace links of the given pages: Map(page title -> [linked titles], or null for no such page).
 * Asked for 50 pages per request and cached per page, so adding a work to SOURCES costs one request.
 */
async function listLinks(lang, titles) {
  const out = new Map();
  const todo = [];
  for (const t of titles) {
    const hit = readCache(lang, "links", t);
    if (hit !== undefined) out.set(t, hit);
    else todo.push(t);
  }
  for (let i = 0; i < todo.length; i += 50) {
    const chunk = todo.slice(i, i + 50);
    const found = new Map(chunk.map((t) => [t, []]));
    const missing = new Set();
    let cont = {};
    while (cont) {
      const j = await api(lang, { action: "query", prop: "links", plnamespace: 0, pllimit: "max", redirects: 1, titles: chunk.join("|"), ...cont }, { cache: false });
      if (!j) {
        for (const t of chunk) warn(`${lang}: offline, and the links of "${t}" are not in the cache`);
        found.clear();
        break;
      }
      if (j.error) throw new Error(`${lang} links of "${chunk[0]}" …: ${j.error.info}`);
      const asked = new Map(); // title as answered -> title as asked
      for (const r of [...(j.query?.normalized ?? []), ...(j.query?.redirects ?? [])]) asked.set(r.to, asked.get(r.from) ?? r.from);
      for (const p of j.query?.pages ?? []) {
        const title = asked.get(p.title) ?? p.title;
        if (p.missing || p.invalid) missing.add(title);
        else found.get(title)?.push(...(p.links ?? []).map((l) => l.title));
      }
      cont = j.continue ?? null;
    }
    for (const [t, links] of found) {
      out.set(t, missing.has(t) ? null : links);
      writeCache(lang, "links", t, out.get(t));
    }
  }
  for (const [t, links] of out) if (links === null) warn(`${lang}: no such page "${t}"`);
  return out; // titles that could not be asked for (offline) are simply absent
}

const MAX_BATCH_PAGES = Number(process.env.LEXICON_BATCH ?? 400); // pages per parse request, at most
/** The parser stops transcluding at 2 MiB of expanded wikitext; batches aim well below it. */
const INCLUDE_LIMIT = 2_097_152;
const INCLUDE_TARGET = 1_800_000;
/** The API gateway answers 504 after about 60 s; batches aim at this many seconds of parsing. */
const PARSE_SECONDS_TARGET = 25;
const MARK = (i) => `@@VERSO-PAGE-${i}@@`;
const MARK_RE = /@@VERSO-PAGE-(\d+|END)@@/g;
const OMITTED_RE = /template omitted, post-expand include size too large/;

/**
 * Makes sure the rendered HTML of all these pages is in the cache, in as few requests as possible. Each
 * request has the parser render a wikitext that transcludes a batch of pages; the result is cut at the
 * markers and cached per page, so editing SOURCES later only fetches what is new. The batch size follows
 * the expansion size and the parsing time the parser reports. When a batch runs into the parser's include
 * limit, the pages rendered before that point are kept and the rest goes into the next request.
 */
async function fetchPages(lang, pages, onProgress = () => {}) {
  let queue = pages.filter((p) => readCache(lang, "page", p.title) === undefined);
  if (OFFLINE) {
    if (queue.length) log(`  ! offline: ${queue.length} uncached pages skipped (first: "${queue[0].title}")`);
    return;
  }
  const keep = (title, html) => writeCache(lang, "page", title, { html });
  let perPage = 9000; // expanded bytes per page …
  let secPerPage = 0.35; // … and seconds of parsing per page, both corrected after every answer
  let cap = MAX_BATCH_PAGES;
  while (queue.length) {
    let n = 0;
    let bytes = 0;
    while (n < queue.length && n < cap && (n + 1) * secPerPage <= PARSE_SECONDS_TARGET) {
      const weight = Math.max(queue[n].length * 1.3, perPage);
      if (n && bytes + weight > INCLUDE_TARGET) break;
      bytes += weight;
      n++;
    }
    n = Math.max(n, 1);
    const batch = queue.slice(0, n);
    const res = await parseBatch(lang, batch.map((p) => p.title));
    if (res.failed) {
      if (n === 1) {
        // Last resort: the page's own rendering. If that fails too the page is left for the next run.
        log(`  ! ${lang}: "${batch[0].title}" — ${res.failed}; falling back to action=parse&page=`);
        let one = null;
        try {
          one = await api(lang, { action: "parse", page: batch[0].title, prop: "text", disableeditsection: 1, disabletoc: 1, redirects: 1 }, { cache: false });
        } catch (e) {
          one = { error: { info: e.message } };
        }
        if (typeof one?.parse?.text === "string") keep(batch[0].title, one.parse.text);
        else log(`  ! ${lang}: "${batch[0].title}" could not be fetched (${one?.error?.info ?? "no text"}); skipped`);
        queue = queue.slice(1);
      } else {
        log(`  ${lang}: batch of ${n} failed (${res.failed}); trying ${Math.ceil(n / 2)}`);
        cap = Math.ceil(n / 2);
        secPerPage *= 2;
      }
      continue;
    }
    for (let i = 0; i < res.complete; i++) keep(batch[i].title, res.segments[i]);
    if (res.complete < n) {
      log(`  ${lang}: include limit reached after ${res.complete} of ${n} pages; the rest is asked for again`);
      if (res.complete === 0) {
        // One page alone exceeds the limit: keep what was rendered of it.
        log(`  ! ${lang}: "${batch[0].title}" is larger than the parser's include limit; its end is missing`);
        keep(batch[0].title, res.segments[0]);
        res.complete = 1;
      }
    }
    queue = queue.slice(res.complete);
    if (res.includeSize && res.complete) perPage = Math.max(1500, Math.round(Math.min(res.includeSize, INCLUDE_LIMIT) / res.complete));
    if (res.seconds) secPerPage = Math.max(0.02, res.seconds / n, secPerPage * 0.6); // forget a slow batch only gradually
    cap = Math.min(MAX_BATCH_PAGES, Math.max(cap, n) + 10);
    onProgress(pages.length - queue.length, pages.length);
  }
}

/**
 * One parse request for a batch of titles: { segments, complete, includeSize } or { failed: reason }.
 * `complete` counts the leading pages that were rendered in full.
 */
async function parseBatch(lang, titles) {
  const wikitext =
    titles.map((t, i) => `<div class="verso-mark">${MARK(i)}</div>\n{{:${t}}}\n`).join("") + `<div class="verso-mark">${MARK("END")}</div>`;
  let j;
  try {
    j = await api(
      lang,
      { action: "parse", contentmodel: "wikitext", prop: "text|limitreportdata", disableeditsection: 1, disabletoc: 1, text: wikitext },
      { cache: false, tries: 1 }, // a batch that times out will time out again: make it smaller instead
    );
  } catch (e) {
    return { failed: String(e.message ?? e) };
  }
  if (j.error) return { failed: `${j.error.code}: ${j.error.info}` };
  const text = j.parse?.text ?? "";
  const report = Object.fromEntries((j.parse?.limitreportdata ?? []).map((r) => [r.name.replace("limitreport-", ""), r]));
  const includeSize = Number(report.postexpandincludesize?.[0] ?? 0);
  if (process.env.LEXICON_DEBUG) {
    log(`  [debug] ${titles.length} pages: html ${text.length} chars, include ${includeSize}, cpu ${report.cputime?.[0]} s, wall ${report.walltime?.[0]} s`);
  }
  const marks = [...text.matchAll(MARK_RE)];
  if (marks.length !== titles.length + 1) return { failed: `found ${marks.length} of ${titles.length + 1} page markers` };
  const segments = titles.map((_, i) => text.slice(marks[i].index + marks[i][0].length, marks[i + 1].index));
  let complete = titles.length;
  if (includeSize >= INCLUDE_LIMIT || OMITTED_RE.test(text)) {
    complete = segments.findIndex((seg) => OMITTED_RE.test(seg));
    if (complete < 0) return { failed: "include limit reached, but not clear where" };
  }
  return { segments, complete, includeSize, seconds: Number(report.walltime?.[0] ?? 0) };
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
      "textinfo", // cs: the "Údaje o textu" box (title, author, source, licence)
      "navigacePaP", // cs: previous / next
      "redakcniPoznamky", // cs: notes added by the Wikisource editors
      "wst-header", // en: {{header}}
      "wst-header-[a-z-]+",
      "header_notes",
      "licenseContainer", // en: {{PD-old}} and friends
      "licence-?[a-zA-Z]*",
      "license-?[a-zA-Z]*",
      "pagenum",
      "ws-pagenum",
      "pagenumber",
      "wst-pline", // en: verse line numbers …
      "wst-verse", // … in their several templates
      "ws-poem-linenum",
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
/** A <p> with this many letters and no line break inside is prose, not verse. */
const PROSE_CHARS = 150;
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
      // Verse typed without <poem> or <br> still has one capitalised verse per source line; keep that.
      const lines = out.slice(para.start).join("").split("\n").map((l) => l.trim()).filter(Boolean);
      const capitalised = lines.filter((l) => /^[^\p{L}]*\p{Lu}/u.test(l)).length;
      const runOnVerse = lines.length >= 3 && capitalised >= lines.length * 0.8 && lines.every((l) => l.length < 120);
      if (!runOnVerse) {
        out.length = para.start;
        prose += len;
        linked = para.linked;
        total = para.total;
      }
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
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, "") // soft hyphens and zero-width characters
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
    .replace(/[\u2019\u2018\u02BC\u201B\u2032\u0060\u00B4]/g, "'") // every kind of apostrophe
    .replace(/[\u2010\u2011]/g, "-") // typographic hyphens
    .replace(/\u017F/g, "s"); // long s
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

/** Markup that must never survive the stripping; any hit is reported after a build … */
const SUSPECTS = ["wikisource", "wikipedia", "wikimedia", "span", "class", "align", "isbn", "http", "https", "www", "html", "div", "href", "px", "nbsp", "colspan", "djvu", "pdf", "jpg", "png", "svg", "thumb", "mw", "ws"];
/** … except where it is a word of the language (Czech « div », a wonder). */
const REAL_WORDS = { en: new Set(["span", "class", "align", "thumb"]), fr: new Set(), cs: new Set(["div"]) };

const list = (v) => [v ?? []].flat();
const linkCache = new Map(); // lang -> Map(page -> linked titles)

/** Links of a `toc` or `links` page. All such pages of a language are asked for together, once. */
async function linksOf(lang, page) {
  if (!linkCache.has(lang)) {
    const wanted = SOURCES[lang].flatMap((s) => [...list(s.toc), ...list(s.links)]);
    linkCache.set(lang, await listLinks(lang, [...new Set(wanted)]));
  }
  return linkCache.get(lang).get(page) ?? [];
}

/** Pages of one source, filtered, without those an earlier source already took. */
async function resolveSource(lang, src, taken) {
  const pages = [];
  for (const prefix of list(src.prefix)) pages.push(...(await listPrefix(lang, prefix)));
  for (const toc of list(src.toc)) {
    const sub = (await linksOf(lang, toc)).filter((t) => t.startsWith(toc + "/"));
    if (!sub.length) warn(`${lang}: "${toc}" links to no subpage of its own`);
    pages.push(...sub.sort().map((title) => ({ title, length: 0 })));
  }
  for (const page of list(src.links)) {
    const linked = await linksOf(lang, page);
    if (!linked.length) warn(`${lang}: no links found on "${page}"`);
    pages.push(...linked.sort().map((title) => ({ title, length: 0 })));
  }
  for (const title of list(src.pages)) pages.push({ title, length: 0 });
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
  const resolved = [];
  for (const src of SOURCES[lang]) resolved.push({ src, label: `${src.author}, ${src.work}`, pages: await resolveSource(lang, src, taken) });
  if (listOnly) {
    for (const { label, pages } of resolved) {
      console.log(`\n## ${label} — ${pages.length} pages`);
      for (const p of pages) console.log(`${String(p.length).padStart(8)}  ${p.title}`);
    }
    return;
  }
  const all = resolved.flatMap((r) => r.pages);
  log(`  ${all.length} pages listed`);
  await fetchPages(lang, all, (done, total) => log(`  ${lang}: ${done}/${total} pages in the cache`));
  for (const { src, label, pages } of resolved) {
    const row = { label, pages: pages.length, used: 0, tokens: 0, contents: 0, empty: 0, absent: 0, missing: 0, dupLines: 0, prose: 0 };
    report.push(row);
    for (const p of pages) {
      const cached = readCache(lang, "page", p.title);
      if (cached === undefined) {
        row.missing++;
        continue;
      }
      const { text, linked, prose } = htmlToText(cached.html);
      row.prose += prose;
      if (text === p.title && /class="new"/.test(cached.html)) {
        warn(`${lang}: no such page "${p.title}"`); // a red link is all the parser made of it
        row.absent++;
        continue;
      }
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
        if (src.dropLines?.test(line)) continue;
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
  }

  const tiers = bucket(counts);
  const tokens = report.reduce((s, r) => s + r.tokens, 0);
  const pagesUsed = report.reduce((s, r) => s + r.used, 0);
  const kept = tiers.reduce((s, t) => s + t.length, 0);
  const out = [];
  out.push(`\n== ${LANGS[lang].name} ==`);
  out.push(`sources:`);
  for (const r of report) {
    const notes = [
      r.missing && `${r.missing} NOT FETCHED`,
      r.absent && `${r.absent} do not exist`,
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
  const hits = SUSPECTS.filter((w) => counts.has(w));
  const suspects = hits.filter((w) => !REAL_WORDS[lang].has(w)).map((w) => `${w}×${counts.get(w)}`);
  const real = hits.filter((w) => REAL_WORDS[lang].has(w)).map((w) => `${w}×${counts.get(w)}`);
  out.push(
    `markup check:   ${suspects.length ? `LOOK AT THESE: ${suspects.join(" ")}` : "clean"}` +
      (real.length ? ` (words of the language, left alone: ${real.join(" ")})` : "") +
      (hits.length ? ` — --find ${hits.join(",")} shows the lines they come from` : ""),
  );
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

/**
 * One tier as a single template literal followed by `suffix`. The source is wrapped at `width` columns
 * with line continuations (a backslash before the line break), so the string itself holds no line
 * breaks: its words are separated by single spaces whichever way it is split.
 */
function renderTier(words, suffix, width = 110) {
  const lines = [];
  let line = "  `";
  words.forEach((w, i) => {
    const tail = i === words.length - 1 ? 1 + suffix.length : 2; // closing backtick and suffix, or " \"
    if (line.length + w.length + tail > width && line !== "  `" && line !== "") {
      lines.push(line + "\\");
      line = "";
    }
    line += w + " ";
  });
  lines.push(line.replace(/ $/, "") + "`" + suffix);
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
    ...tiers.map((words, i) => renderTier(words, `, // tier ${i}`)),
    "];",
    "",
  ].join("\n");
}

/* ------------------------------------------------------------------------------------------------
 * CLI
 * ---------------------------------------------------------------------------------------------- */

const valueOf = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);

async function main() {
  if (flag("--api")) {
    const [lang, query] = argv.slice(argv.indexOf("--api") + 1);
    console.log(JSON.stringify(await api(lang, Object.fromEntries(new URLSearchParams(query))), null, 1));
  } else if (flag("--text")) {
    const [lang, titles] = argv.slice(argv.indexOf("--text") + 1);
    const pages = titles.split("|").map((title) => ({ title, length: 0 }));
    await fetchPages(lang, pages);
    for (const { title } of pages) {
      const { text, linked, prose } = htmlToText(readCache(lang, "page", title)?.html ?? "");
      console.log(`\n======== ${title} — ${text.length} chars kept, ${Math.round(linked * 100)}% linked, ${prose} chars of prose dropped\n${text}`);
    }
  } else {
    const find = (valueOf("--find") ?? "").split(",").filter(Boolean);
    const langs = argv.filter((a) => a in SOURCES);
    for (const lang of langs.length ? langs : Object.keys(SOURCES)) {
      await build(lang, { write: !flag("--no-write") && !flag("--list") && !find.length, listOnly: flag("--list"), find });
    }
  }
}

// Run only when started as a script, so that the pieces below can be imported and tested on their own.
if (path.resolve(process.argv[1] ?? "") === import.meta.filename) await main();

export { SOURCES, LANGS, htmlToText, tokenize, bucket, tierOf, readCache, writeCache };
