# VERSO — a poetry harness

**Make any poem. Read any poem. Move any rhythm.** English · French · Czech — from Petrarch to drill.

VERSO is a self-hosted poetry workbench built like a modernist spaceship: a deterministic prosody engine that hears verse the way a trained poet does, a model behind Vercel AI Gateway that writes like one, and an interface where **you author by choosing** — every line is a decision you sign.

```
Bridge ─┬─ Lab ........ reverse-engineer any poem: scansion with feet, rhyme families, form, a line inspector — and hear it
        ├─ Loom ....... compose line by line: curate living candidates, or write your own against a live meter
        ├─ Transpose .. carry a poem's rhythm into another story / language / genre — and relay it onward
        ├─ Dojo ....... train the ear: seven drills cut from the library, a daily five, a streak
        ├─ Atlas ...... the semantic net: forms, metres, devices, movements, poets; lit by what you write
        ├─ Library .... public-domain specimens in three languages — and your own shelf
        └─ Babel ...... the parallel lexicon: rhymes at home (by syllable count), sound-twins in the other two languages
```

Paste Shakespeare, Mácha, Baudelaire — or the verse you love from MF DOOM — and the Lab maps it. Then transpose Sonnet 18 into Czech contemporary rap, and that into French Symbolism, keeping the skeleton every step of the way.

## Hear it

Every poem in VERSO can be played (`lib/prosody/score.ts`, `lib/client/player.ts` — Web Audio, synthesised, no samples):

- **Pulse** taps the metre: one slot per syllable, beats accented, a short breath where a line runs on and a longer one where it stops, the alexandrine hinging at its césure. With **Rhymes** on, every line-end rings a bell and the same rhyme letter is the same bell — a couplet is a repeated note, ABAB an alternation you can hear.
- **Beat** lays the verse over a drum loop the way a verse sits on an instrumental: the last stress of each bar lands on the four, and every rhyme family is plucked at its own pitch, so multis become a melody.
- **Voice** reads it with the device's speech synthesis (where the browser has a voice for the language).

The syllable being sounded lights up in the poem. `space` plays and stops in the Lab.

## Read a line the way a teacher would

Click a line number in the Lab and the **line inspector** (`lib/prosody/inspect.ts`) lays it out foot by foot and says, in plain words and in your interface language, what the line does: *initial inversion* (“Sometime too hot…”), *spondee* (“Rough winds”), *pyrrhic*, *feminine ending*, *headless*, *catalectic*, *anacrusis*; in French which e muets are counted, elided or dropped at the line end, where the diérèse falls, the césure and the *coupes* (`2/4//2/4`); in Czech the proclitic groups (*ku lásce*), syllabic r / l, the monosyllabic upbeat and the dactylic incipit. The scansion view marks the **beats** (`/ \ x`) over the words' own stress (shading), with foot bars — the tension between the two is the poem's rhythm.

It also reads down the margin. Paste the poem that closes *Through the Looking-Glass* and the engine finds **ALICE PLEASANCE LIDDELL**; paste Villon's ballade for his mother and he signs it (`lib/prosody/acrostic.ts`).

The same panel lists **what the engine heard** (every device, hover to see it in the poem), and from there a poem can be **saved** to your shelf, sent as a **share link** (the poem rides compressed in the URL fragment — nothing is uploaded), or exported as a **poem card** (PNG): the text underlined by its own scansion, rhyme letters, the 5D signature.

## Train the ear — the Dojo (`lib/server/dojo.ts`)

Seven drills, generated from the library and refereed by the engine — no model, no opinions:

| drill | you do | languages |
|---|---|---|
| Tap the beats | mark the syllables the metre stresses | EN · CS |
| Count the syllables | count a line the way its poet did (e muet, elision, syllabic r/l) | FR · CS |
| Name the metre | listen to two lines, name the foot | EN · CS |
| Letter the rhymes | pick the scheme of a stanza | all |
| Rhyme or not? | true rhyme, near rhyme or none — eye rhymes, *rime normande*, final devoicing | all |
| The missing rhyme | choose the word that rhymes **and** keeps the count | all |
| Name the form | recognise a whole poem's form | all |

**The daily five** are seeded by the date, so they are the same five for everyone that day; finish them to keep a streak and copy a spoiler-free result. Practice mode runs any drill endlessly. Every answer comes with the engine's reading and a link to the poem in the Lab.

## The engine (`lib/prosody`)

Deterministic, fast, offline. No model is asked to count.

| | English | French | Czech |
|---|---|---|---|
| syllables | CMU Pronouncing Dictionary (134k) + spelling fallback, prefix stems (*untrimm'd*) | classical counting: e muet counted / elided / silent at line end, `-es`/`-ent` before vowels, h aspiré, diérèse in `-ion` & after consonant + liquid, synérèse, `qu`/`gu` | vowel nuclei, diphthong *ou*, **syllabic r and l** (*vlk, prst, bratr*) |
| stress | lexical stress; monosyllables metrically flexible; poetic variants chosen by the poem's own norm (*ev'ry, temp'rate, fire*) | accent tonique on the word's last full syllable; **césure** at 6 (alexandrin) or 4/5/6 (décasyllabe) | fixed initial stress; **prepositions take the stress** of their noun (ambivalent in metre); enclitics (*se, si, mi, jsem…*) unstressed; vowel length marked separately |
| rhyme | from the last stressed vowel; promoted rhymes (*temperate / date*), slant & consonance only nearby and same gender | phoneme rhyme from a rough G2P, **masculine never with feminine**, richness (pauvre / suffisante / riche) | from the **penultimate vowel** for two-syllable endings (*odbila / svítila*), one syllable for monosyllables, final devoicing (*květ / pohled*) |

Shared: metre fitting by edit-distance against foot templates (with licences: feminine ending, headless line, catalexis, anacrusis, initial inversion) — close calls between two feet are settled by a strict, syllable-for-slot hearing, and a line with the right count is always read against the poem's own metre — ambiguity reporting (Czech iamb ↔ trochee), rhyme-scheme lettering, devices (alliteration, assonance, internal rhyme, anaphora, epistrophe, refrain, enjambment, rejet, caesura, apostrophe, volta, lipogram, **acrostic**, diérèse, e muet), **form detection** (Shakespearean / Petrarchan / French / Spenserian sonnet, ottava rima, rhyme royal, rubai, villanelle, terza rima, triolet, pantoum, ghazal, sestina, rondeau, limerick, haiku, tanka, cinquain, ballad stanza, blank verse, couplets, free verse, **rap verse**), and a **5D signature** — Sound, Measure, Shape, Image, Voice.

**Flow** (`lib/prosody/flow.ts`) hears rhyme the way rappers do: runs of 1–4 vowel sounds, across word boundaries, recurring within four bars — multisyllabic, internal, mosaic and chained families mapped onto every syllable, with density and syllables-per-bar.

**Skeletons** (`lib/prosody/skeleton.ts`) are a poem with the words taken out — line lengths, stress patterns, rhyme letters, endings, césures, refrains, returning end words — exportable as JSON and fillable in any of the three languages. `fitSkeleton` scores how well a new poem fills one, and says why not in your language. Twenty-three forms come built in, including the ones that are hard to hold in your head: the **sestina** (six end words rotated by *retrogradatio cruciata*), the **pantoum** (lines 2 and 4 returning as 1 and 3), the **ghazal** (its radif), the **rondeau**, the villanelle, the triolet.

Tests pin the engine to real readings of real poems: `npm test`.

## Models — everything through Vercel AI Gateway

All model calls use AI SDK v7 with plain gateway model strings (`lib/ai/config.ts`):

| role | default | used for |
|---|---|---|
| poet | `anthropic/claude-opus-5.5` | Loom candidates & drafts, transpositions, AI remixes |
| reader | `anthropic/claude-opus-5.5` | the Lens (generative reading) |
| fallbacks | `anthropic/claude-sonnet-5.5` | gateway `models` fallback chain |
| judge | `typesafe-ai/jev` | *second reader*: image & freshness scores via `experimental_decide` — it advises, you decide |

Every generated candidate is re-analysed by the engine and scored against the target skeleton before you see it — and **the loop is closed** (`lib/ai/repair.ts`): lines that miss the contract are sent back to the poet with the engine's exact notes (“9 for 10 syllables; should rhyme with line 2”), at most twice, and a rewrite is kept only if the poem as a whole then measures better. The engine never rewrites a word; it only measures. Transpose reports what it did (“4 lines rewritten on the engine's notes · fit 93% → 100%”), the Loom marks a repaired candidate.

**When a model fails** the station says so, with the reason, and keeps what had already arrived: a passing failure is retried, a call that hangs is given up at its time limit, and closing the page stops the model. Each call has a token ceiling (see [Configuration](#configuration)).

**Offline twins.** Without a gateway key (or with `VERSO_OFFLINE=1`) nothing breaks: the engine, the player, the Dojo, the line inspector and the lexicon are fully local, the Lens composes its reading deterministically, and the Loom/Transpose become a **cento machine** — lines drawn from the public-domain library that fit the skeleton's syllables and rhymes.

## The Loom is also a desk

Besides choosing among candidates you can simply write. As you type a line the **draft meter** reads it against its slot — count, your stresses under the stresses the form wants, whether it rhymes yet — and the slot offers **rhymes for the word it must answer**, an end word to return to, a refrain to repeat. Every line shows its count and a fit light; click one to edit, move or delete it; `⌘Z` undoes anything. Play the draft, save it to your shelf with its provenance trail.

## Generative UI — the Lens (`lib/genui`, `components/genui`)

The reading of a poem is composed live by the model as a [json-render](https://json-render.dev) spec, streamed as JSON-Patch lines and rendered progressively. The model may only use VERSO's glyph catalog — `Spread, Section, Margin, Lines, Device, Lineage, Meter, Pentagon, FlowMap, Quote, Compare, Exercise, Fork` — and glyphs that show data (scansion, rhyme families, metre) are rendered **from the engine**, referenced by line number: the model decides what to show and what to say, never the facts. Unknown glyphs are dropped server-side.

## Run it

Needs Node 22.12 or newer. No key is required: without one VERSO runs on its offline twins.

```bash
npm ci
cp .env.example .env.local   # optional: add AI_GATEWAY_API_KEY for the model-written parts
npm run dev
```

Open http://localhost:3000. Number keys `1`–`8` jump between stations and `?` shows the whole keyboard map; in the Loom, `⏎` asks for candidates and `1`–`6` keep one; in the Dojo, digits answer and `⏎` checks.

The stations are thin: everything they know comes from the API, so you can try the engine from a terminal while the server runs (syllables, rhyme letter, metre):

```bash
curl -s localhost:3000/api/analyze -H 'content-type: application/json' \
  -d '{"text":"She walks in beauty, like the night\nOf cloudless climes and starry skies;\nAnd all that’s best of dark and bright\nMeet in her aspect and her eyes;"}' \
  | node -pe 'const {analysis: a} = JSON.parse(require("fs").readFileSync(0)); a.lines.map(l => [l.count, l.letter, l.meter.template, l.text].join("  ")).join("\n")'
```

```
8  A  x/x/x/x/  She walks in beauty, like the night
8  B  x/x/x/x/  Of cloudless climes and starry skies;
8  A  x/x/x/x/  And all that’s best of dark and bright
8  B  x/x/x/x/  Meet in her aspect and her eyes;
```

| script | does |
|---|---|
| `npm run dev` · `npm run build` · `npm start` | develop · build · serve the build |
| `npm test` | engine, drills, and the model routes against a scripted gateway: no key, no network |
| `npm run typecheck` · `npm run lint` | types (generates Next's route types first) · ESLint |

CI runs all of them on every pull request.

### Configuration

Everything is an environment variable, and everything is optional (`.env.example`):

| variable | default | |
|---|---|---|
| `AI_GATEWAY_API_KEY` | — | the gateway key; on Vercel the deployment's OIDC token is used instead |
| `VERSO_POET_MODEL`, `VERSO_READER_MODEL`, `VERSO_JUDGE_MODEL` | see [Models](#models--everything-through-vercel-ai-gateway) | any gateway model id, e.g. `anthropic/claude-haiku-5.5` for cheap drafts |
| `VERSO_FALLBACK_MODELS` | `anthropic/claude-sonnet-5.5` | comma-separated, tried in order; `none` for no fallback |
| `VERSO_MAX_OUTPUT_TOKENS` | 8 000–32 000 by task | the most one call may write, reasoning included |
| `VERSO_TIMEOUT_MS` | 20–110 s by task | when a call is given up |
| `VERSO_MAX_RETRIES` | 2 | retries after an overload or a rate limit |
| `VERSO_OFFLINE` | — | `1` forces the offline twins |

Deploy on Vercel: import the repo; the gateway authenticates with the deployment's OIDC token, no key needed. VERSO has no login, so a public deployment spends your credit on anyone's poems: protect the deployment, or set a budget in the gateway.

> Behind an HTTPS proxy (some sandboxes), Node's built-in `fetch` ignores `HTTPS_PROXY`; start with `NODE_USE_ENV_PROXY=1 npm run dev` (Node ≥ 22.21).

## Data & licences

- Library texts are public domain (authors who died long ago; standard modern editions; excerpts marked). No copyrighted lyrics are bundled — paste your own; nothing leaves your browser except to your own server.
- Czech and French word lists are original compilations for this project. The rhyme finder additionally ranks words by how often the public-domain poets used them: `scripts/build-lexicon.mjs` rebuilds those frequency tiers (`lib/lexicon/*-freq.ts`) from public-domain poetry on Wikisource.
- CMU Pronouncing Dictionary via `cmu-pronouncing-dictionary` (ISC). Fonts are self-hosted via Fontsource: Newsreader, Inter Tight, IBM Plex Mono (OFL).
- State is local-first (`localStorage`): your drafts, relay chains, curation trails, saved poems and Dojo streak stay in your browser. The shelf exports and imports as JSON; a share link carries the poem in its fragment, which never reaches a server.

## Map

```
app/                 stations (Bridge, Lab, Loom, Transpose, Dojo, Atlas, Library, Babel) + API routes
  api/analyze        engine → analysis + skeleton + lit Atlas nodes
  api/compose        Loom candidates (NDJSON), validated against the skeleton, repaired once
  api/transpose      skeleton-preserving transposition (NDJSON, line by line) + repair pass
  api/lens           json-render patch stream (model or deterministic twin)
  api/judge          decision-model second reader
  api/remix          reverse · mirror · erasure · cento · compress · explode · invert · answer
  api/dojo           a seeded set of drills
  api/babel          parallel lexicon
lib/prosody/         the engine (en, fr, cs, meter, rhyme, devices, form, flow, skeleton)
  inspect.ts         the line inspector: feet, licences, counting decisions — explained in three languages
  score.ts           a poem as timed events (pulse / beat) for the player
  acrostic.ts        what the line initials spell, read downward
  slice.ts           an excerpt of an analysed poem as an analysis of its own
lib/dojo/            drill types; lib/server/dojo.ts sets the questions
lib/atlas/           the semantic net (trilingual nodes)
lib/ai/              gateway config and call limits, failure watch, the poet's voice, registers, the repair loop, offline twins
lib/genui/           Lens catalog + deterministic spec
lib/client/          local-first store, player, share links, poem cards, toasts
lib/lexicon/         word lists and the poets' frequency tiers
components/          tactile UI kit (keys, dials, tracks, screens), poem views, player, inspector, Atlas graph, Lens registry
scripts/             build-lexicon.mjs — rebuild the frequency tiers from Wikisource
tests/               engine regression tests on real poems; inspector, score, forms, Dojo, share links;
                     the model routes against a scripted gateway (fake-gateway.ts)
```
