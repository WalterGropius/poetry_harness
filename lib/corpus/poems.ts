import type { Lang } from "@/lib/atlas/types";

export interface Poem {
  id: string;
  title: string;
  author: string;
  /** Atlas node id of the poet, when there is one. */
  poet?: string;
  year: number;
  lang: Lang;
  text: string;
  /** Short note from the master: what to listen for. */
  note: { en: string; fr: string; cs: string };
  /** Excerpt of a longer work. */
  excerpt?: boolean;
}

/** Public-domain library. Texts follow standard modern editions; excerpts are marked. */
export const POEMS: Poem[] = [
  {
    id: "sonnet-18",
    title: "Sonnet 18",
    author: "William Shakespeare",
    poet: "shakespeare",
    year: 1609,
    lang: "en",
    text: `Shall I compare thee to a summer's day?
Thou art more lovely and more temperate:
Rough winds do shake the darling buds of May,
And summer's lease hath all too short a date;
Sometime too hot the eye of heaven shines,
And often is his gold complexion dimm'd;
And every fair from fair sometime declines,
By chance or nature's changing course untrimm'd;
But thy eternal summer shall not fade,
Nor lose possession of that fair thou ow'st;
Nor shall Death brag thou wander'st in his shade,
When in eternal lines to time thou grow'st:
So long as men can breathe or eyes can see,
So long lives this, and this gives life to thee.`,
    note: {
      en: "Listen for the turn at line 9 (“But”) and how the couplet makes the poem itself the thing that lasts.",
      fr: "Écoutez la volta du vers 9 (« But ») : le distique final fait du poème lui-même ce qui demeure.",
      cs: "Poslouchejte obrat na 9. verši („But“): závěrečné dvojverší udělá z básně samotné to, co přetrvá.",
    },
  },
  {
    id: "sonnet-130",
    title: "Sonnet 130",
    author: "William Shakespeare",
    poet: "shakespeare",
    year: 1609,
    lang: "en",
    text: `My mistress' eyes are nothing like the sun;
Coral is far more red than her lips' red;
If snow be white, why then her breasts are dun;
If hairs be wires, black wires grow on her head.
I have seen roses damask'd, red and white,
But no such roses see I in her cheeks;
And in some perfumes is there more delight
Than in the breath that from my mistress reeks.
I love to hear her speak, yet well I know
That music hath a far more pleasing sound;
I grant I never saw a goddess go;
My mistress, when she walks, treads on the ground:
And yet, by heaven, I think my love as rare
As any she belied with false compare.`,
    note: {
      en: "An anti-blazon: every Petrarchan comparison is refused, so the final praise lands as plain truth.",
      fr: "Un contre-blason : chaque comparaison pétrarquiste est refusée, et l'éloge final sonne vrai.",
      cs: "Anti-blason: každé petrarkovské přirovnání odmítne, a tak závěrečná chvála zní jako prostá pravda.",
    },
  },
  {
    id: "the-tyger",
    title: "The Tyger",
    author: "William Blake",
    poet: "blake",
    year: 1794,
    lang: "en",
    text: `Tyger Tyger, burning bright,
In the forests of the night;
What immortal hand or eye,
Could frame thy fearful symmetry?

In what distant deeps or skies.
Burnt the fire of thine eyes?
On what wings dare he aspire?
What the hand, dare seize the fire?

And what shoulder, & what art,
Could twist the sinews of thy heart?
And when thy heart began to beat,
What dread hand? & what dread feet?

What the hammer? what the chain,
In what furnace was thy brain?
What the anvil? what dread grasp,
Dare its deadly terrors clasp!

When the stars threw down their spears
And water'd heaven with their tears:
Did he smile his work to see?
Did he who made the Lamb make thee?

Tyger Tyger burning bright,
In the forests of the night:
What immortal hand or eye,
Dare frame thy fearful symmetry?`,
    note: {
      en: "Trochaic tetrameter with the last syllable cut off — seven syllables that hammer. The one change in the last stanza, “Could” to “Dare”, is the whole poem.",
      fr: "Tétramètre trochaïque catalectique : sept syllabes qui martèlent. Le seul changement de la dernière strophe, « Could » → « Dare », est tout le poème.",
      cs: "Trochejský tetrametr s useknutou poslední slabikou: sedm slabik jako údery kladiva. Jediná změna v poslední sloce, „Could“ na „Dare“, je celá báseň.",
    },
  },
  {
    id: "because-i-could-not-stop",
    title: "Because I could not stop for Death",
    author: "Emily Dickinson",
    poet: "dickinson",
    year: 1890,
    lang: "en",
    excerpt: true,
    text: `Because I could not stop for Death –
He kindly stopped for me –
The Carriage held but just Ourselves –
And Immortality.

We slowly drove – He knew no haste
And I had put away
My labor and my leisure too,
For His Civility –

We passed the School, where Children strove
At Recess – in the Ring –
We passed the Fields of Gazing Grain –
We passed the Setting Sun –`,
    note: {
      en: "Hymn metre (8·6·8·6) slowed by dashes; the rhymes slip from exact (me / Immortality) to slant (Ring / Sun).",
      fr: "Mètre d'hymne (8·6·8·6) freiné par les tirets ; les rimes glissent de l'exact (me / Immortality) à l'approximatif (Ring / Sun).",
      cs: "Hymnický metr (8·6·8·6) zpomalený pomlčkami; rýmy kloužou od přesných (me / Immortality) k nepřesným (Ring / Sun).",
    },
  },
  {
    id: "hope-is-the-thing",
    title: "“Hope” is the thing with feathers",
    author: "Emily Dickinson",
    poet: "dickinson",
    year: 1891,
    lang: "en",
    text: `“Hope” is the thing with feathers –
That perches in the soul –
And sings the tune without the words –
And never stops – at all –

And sweetest – in the Gale – is heard –
And sore must be the storm –
That could abash the little Bird
That kept so many warm –

I’ve heard it in the chillest land –
And on the strangest Sea –
Yet – never – in Extremity,
It asked a crumb – of me.`,
    note: {
      en: "One extended metaphor carried for twelve lines; watch the feminine first line give way to masculine closes.",
      fr: "Une seule métaphore filée sur douze vers ; le premier vers féminin cède la place à des fins masculines.",
      cs: "Jediná rozvinutá metafora na dvanácti verších; ženské zakončení prvního verše ustoupí mužským.",
    },
  },
  {
    id: "pied-beauty",
    title: "Pied Beauty",
    author: "Gerard Manley Hopkins",
    poet: "hopkins",
    year: 1877,
    lang: "en",
    text: `Glory be to God for dappled things –
For skies of couple-colour as a brinded cow;
For rose-moles all in stipple upon trout that swim;
Fresh-firecoal chestnut-falls; finches’ wings;
Landscape plotted and pieced – fold, fallow, and plough;
And all trades, their gear and tackle and trim.

All things counter, original, spare, strange;
Whatever is fickle, freckled (who knows how?)
With swift, slow; sweet, sour; adazzle, dim;
He fathers-forth whose beauty is past change:
Praise him.`,
    note: {
      en: "A curtal sonnet in sprung rhythm: count the stresses, not the syllables. Alliteration does the work rhyme usually does.",
      fr: "Un sonnet écourté en « sprung rhythm » : comptez les accents, pas les syllabes. L'allitération fait le travail de la rime.",
      cs: "Zkrácený sonet v „sprung rhythm“: počítejte přízvuky, ne slabiky. Aliterace tu dělá práci, kterou jinde dělá rým.",
    },
  },
  {
    id: "the-raven",
    title: "The Raven",
    author: "Edgar Allan Poe",
    poet: "poe",
    year: 1845,
    lang: "en",
    excerpt: true,
    text: `Once upon a midnight dreary, while I pondered, weak and weary,
Over many a quaint and curious volume of forgotten lore—
While I nodded, nearly napping, suddenly there came a tapping,
As of some one gently rapping, rapping at my chamber door.
“’Tis some visitor,” I muttered, “tapping at my chamber door—
Only this and nothing more.”`,
    note: {
      en: "Trochaic octameter split by internal rhyme (dreary / weary, napping / tapping): a long line built as a machine for refrain.",
      fr: "Octamètre trochaïque coupé de rimes internes (dreary / weary) : un vers long construit comme une machine à refrain.",
      cs: "Trochejský oktametr rozťatý vnitřními rýmy (dreary / weary): dlouhý verš postavený jako stroj na refrén.",
    },
  },
  {
    id: "song-of-myself",
    title: "Song of Myself, 1",
    author: "Walt Whitman",
    poet: "whitman",
    year: 1855,
    lang: "en",
    excerpt: true,
    text: `I celebrate myself, and sing myself,
And what I assume you shall assume,
For every atom belonging to me as good belongs to you.

I loafe and invite my soul,
I lean and loafe at my ease observing a spear of summer grass.`,
    note: {
      en: "Free verse held together by anaphora and parallelism instead of metre — the line breathes rather than counts.",
      fr: "Vers libre tenu par l'anaphore et le parallélisme plutôt que par le mètre : le vers respire au lieu de compter.",
      cs: "Volný verš držený anaforou a paralelismem místo metra: verš dýchá, místo aby počítal.",
    },
  },
  {
    id: "daffodils",
    title: "I wandered lonely as a cloud",
    author: "William Wordsworth",
    poet: "wordsworth",
    year: 1815,
    lang: "en",
    excerpt: true,
    text: `I wandered lonely as a cloud
That floats on high o'er vales and hills,
When all at once I saw a crowd,
A host, of golden daffodils;
Beside the lake, beneath the trees,
Fluttering and dancing in the breeze.`,
    note: {
      en: "Iambic tetrameter, ABABCC; the sixth line opens with a trochee (“Flut-tering”) so the flowers move before the metre does.",
      fr: "Tétramètre iambique, ABABCC ; le sixième vers s'ouvre sur un trochée (« Flut-tering ») : les fleurs bougent avant le mètre.",
      cs: "Jambický tetrametr, ABABCC; šestý verš začíná trochejem („Flut-tering“), takže se narcisy pohnou dřív než metrum.",
    },
  },
  // ─── Français ───────────────────────────────────────────────────────────────
  {
    id: "albatros",
    title: "L'Albatros",
    author: "Charles Baudelaire",
    poet: "baudelaire",
    year: 1861,
    lang: "fr",
    text: `Souvent, pour s'amuser, les hommes d'équipage
Prennent des albatros, vastes oiseaux des mers,
Qui suivent, indolents compagnons de voyage,
Le navire glissant sur les gouffres amers.

À peine les ont-ils déposés sur les planches,
Que ces rois de l'azur, maladroits et honteux,
Laissent piteusement leurs grandes ailes blanches
Comme des avirons traîner à côté d'eux.

Ce voyageur ailé, comme il est gauche et veule !
Lui, naguère si beau, qu'il est comique et laid !
L'un agace son bec avec un brûle-gueule,
L'autre mime, en boitant, l'infirme qui volait !

Le Poète est semblable au prince des nuées
Qui hante la tempête et se rit de l'archer ;
Exilé sur le sol au milieu des huées,
Ses ailes de géant l'empêchent de marcher.`,
    note: {
      en: "Alexandrines in crossed rhyme with strict alternation of feminine and masculine endings; count the e muet in “hom-mes”.",
      fr: "Alexandrins en rimes croisées, alternance stricte féminines / masculines ; comptez l'e muet de « hom-mes ».",
      cs: "Alexandríny ve střídavém rýmu s přísným střídáním ženských a mužských zakončení; započítejte němé e v „hom-mes“.",
    },
  },
  {
    id: "correspondances",
    title: "Correspondances",
    author: "Charles Baudelaire",
    poet: "baudelaire",
    year: 1857,
    lang: "fr",
    text: `La Nature est un temple où de vivants piliers
Laissent parfois sortir de confuses paroles ;
L'homme y passe à travers des forêts de symboles
Qui l'observent avec des regards familiers.

Comme de longs échos qui de loin se confondent
Dans une ténébreuse et profonde unité,
Vaste comme la nuit et comme la clarté,
Les parfums, les couleurs et les sons se répondent.

Il est des parfums frais comme des chairs d'enfants,
Doux comme les hautbois, verts comme les prairies,
— Et d'autres, corrompus, riches et triomphants,

Ayant l'expansion des choses infinies,
Comme l'ambre, le musc, le benjoin et l'encens,
Qui chantent les transports de l'esprit et des sens.`,
    note: {
      en: "The founding text of Symbolist synaesthesia; note the diérèse in “ex-pan-si-on” that stretches the line toward the infinite it names.",
      fr: "Le texte fondateur de la synesthésie symboliste ; la diérèse « ex-pan-si-on » étire le vers vers l'infini qu'il nomme.",
      cs: "Zakládající text symbolistní synestezie; dierese „ex-pan-si-on“ natahuje verš k nekonečnu, které jmenuje.",
    },
  },
  {
    id: "chanson-d-automne",
    title: "Chanson d'automne",
    author: "Paul Verlaine",
    poet: "verlaine",
    year: 1866,
    lang: "fr",
    text: `Les sanglots longs
Des violons
De l'automne
Blessent mon cœur
D'une langueur
Monotone.

Tout suffocant
Et blême, quand
Sonne l'heure,
Je me souviens
Des jours anciens
Et je pleure ;

Et je m'en vais
Au vent mauvais
Qui m'emporte
Deçà, delà,
Pareil à la
Feuille morte.`,
    note: {
      en: "Four, four, three syllables — music before meaning. “vi-o-lons” takes a diérèse to make its four.",
      fr: "Quatre, quatre, trois syllabes : « De la musique avant toute chose ». « vi-o-lons » prend la diérèse pour faire ses quatre.",
      cs: "Čtyři, čtyři, tři slabiky: hudba dřív než význam. „vi-o-lons“ potřebuje dierezi, aby měl svá čtyři.",
    },
  },
  {
    id: "dormeur-du-val",
    title: "Le Dormeur du val",
    author: "Arthur Rimbaud",
    poet: "rimbaud",
    year: 1870,
    lang: "fr",
    text: `C'est un trou de verdure où chante une rivière
Accrochant follement aux herbes des haillons
D'argent ; où le soleil, de la montagne fière,
Luit : c'est un petit val qui mousse de rayons.

Un soldat jeune, bouche ouverte, tête nue,
Et la nuque baignant dans le frais cresson bleu,
Dort ; il est étendu dans l'herbe, sous la nue,
Pâle dans son lit vert où la lumière pleut.

Les pieds dans les glaïeuls, il dort. Souriant comme
Sourirait un enfant malade, il fait un somme :
Nature, berce-le chaudement : il a froid.

Les parfums ne font pas frissonner sa narine ;
Il dort dans le soleil, la main sur sa poitrine
Tranquille. Il a deux trous rouges au côté droit.`,
    note: {
      en: "A sonnet built on rejets — “D'argent”, “Luit”, “Dort”, “Tranquille” — words thrown over the line end until the last one reveals the wound.",
      fr: "Un sonnet bâti sur des rejets — « D'argent », « Luit », « Dort », « Tranquille » — jusqu'au dernier qui révèle la blessure.",
      cs: "Sonet postavený na přesazích — „D'argent“, „Luit“, „Dort“, „Tranquille“ — až poslední odhalí ránu.",
    },
  },
  {
    id: "demain-des-l-aube",
    title: "Demain, dès l'aube…",
    author: "Victor Hugo",
    poet: "hugo",
    year: 1856,
    lang: "fr",
    text: `Demain, dès l'aube, à l'heure où blanchit la campagne,
Je partirai. Vois-tu, je sais que tu m'attends.
J'irai par la forêt, j'irai par la montagne.
Je ne puis demeurer loin de toi plus longtemps.

Je marcherai les yeux fixés sur mes pensées,
Sans rien voir au dehors, sans entendre aucun bruit,
Seul, inconnu, le dos courbé, les mains croisées,
Triste, et le jour pour moi sera comme la nuit.

Je ne regarderai ni l'or du soir qui tombe,
Ni les voiles au loin descendant vers Harfleur,
Et quand j'arriverai, je mettrai sur ta tombe
Un bouquet de houx vert et de bruyère en fleur.`,
    note: {
      en: "The address to “tu” hides its addressee until “ta tombe”; note “de houx” — an h aspiré that refuses elision.",
      fr: "Le « tu » cache sa destinataire jusqu'à « ta tombe » ; notez « de houx » : un h aspiré qui refuse l'élision.",
      cs: "Oslovení „tu“ skrývá adresátku až do „ta tombe“; všimněte si „de houx“ — h aspiré, které nedovolí elizi.",
    },
  },
  {
    id: "el-desdichado",
    title: "El Desdichado",
    author: "Gérard de Nerval",
    poet: "nerval",
    year: 1854,
    lang: "fr",
    text: `Je suis le Ténébreux, – le Veuf, – l'Inconsolé,
Le Prince d'Aquitaine à la Tour abolie :
Ma seule Étoile est morte, – et mon luth constellé
Porte le Soleil noir de la Mélancolie.

Dans la nuit du Tombeau, Toi qui m'as consolé,
Rends-moi le Pausilippe et la mer d'Italie,
La fleur qui plaisait tant à mon cœur désolé,
Et la treille où le Pampre à la Rose s'allie.

Suis-je Amour ou Phébus ?… Lusignan ou Biron ?
Mon front est rouge encor du baiser de la Reine ;
J'ai rêvé dans la Grotte où nage la sirène…

Et j'ai deux fois vainqueur traversé l'Achéron :
Modulant tour à tour sur la lyre d'Orphée
Les soupirs de la Sainte et les cris de la Fée.`,
    note: {
      en: "Rimes riches (Inconsolé / constellé / consolé / désolé) bind a hermetic sonnet; the “Soleil noir” is an oxymoron that became a century's emblem.",
      fr: "Des rimes riches (Inconsolé / constellé / consolé / désolé) lient un sonnet hermétique ; le « Soleil noir » est devenu l'emblème d'un siècle.",
      cs: "Bohaté rýmy (Inconsolé / constellé / consolé / désolé) svazují hermetický sonet; „černé slunce“ se stalo znakem celého století.",
    },
  },
  {
    id: "mignonne",
    title: "Mignonne, allons voir si la rose",
    author: "Pierre de Ronsard",
    poet: "ronsard",
    year: 1545,
    lang: "fr",
    excerpt: true,
    text: `Mignonne, allons voir si la rose
Qui ce matin avait déclose
Sa robe de pourpre au soleil,
A point perdu cette vesprée
Les plis de sa robe pourprée,
Et son teint au vôtre pareil.`,
    note: {
      en: "Octosyllabic sizain, AABCCB: the carpe diem of the Pléiade, in modernised spelling.",
      fr: "Sizain d'octosyllabes, AABCCB : le carpe diem de la Pléiade (orthographe modernisée).",
      cs: "Šestiverší osmislabičných veršů, AABCCB: carpe diem Plejády (v modernizovaném pravopise).",
    },
  },
  // ─── Čeština ────────────────────────────────────────────────────────────────
  {
    id: "maj",
    title: "Máj",
    author: "Karel Hynek Mácha",
    poet: "macha",
    year: 1836,
    lang: "cs",
    excerpt: true,
    text: `Byl pozdní večer – první máj –
večerní máj – byl lásky čas.
Hrdliččin zval ku lásce hlas,
kde borový zaváněl háj.
O lásce šeptal tichý mech;
květoucí strom lhal lásky žel,
svou lásku slavík růži pěl,
růžinu jevil vonný vzdech.
Jezero hladké v křovích stinných
zvučelo temně tajný bol,
břeh je objímal kol a kol;
a slunce jasná světů jiných
bloudila blankytnými pásky,
planoucí tam co slzy lásky.`,
    note: {
      en: "Czech iambs are a paradox: the language stresses first syllables, so the line must open on a monosyllable (“Byl”) to let the iamb walk.",
      fr: "L'iambe tchèque est un paradoxe : la langue accentue la première syllabe, il faut donc ouvrir sur un monosyllabe (« Byl »).",
      cs: "Český jamb je paradox: čeština přízvukuje první slabiku, a tak musí verš otevřít jednoslabičné slovo („Byl“), aby jamb mohl kráčet.",
    },
  },
  {
    id: "svatebni-kosile",
    title: "Svatební košile",
    author: "Karel Jaromír Erben",
    poet: "erben",
    year: 1853,
    lang: "cs",
    excerpt: true,
    text: `Již jedenáctá odbila,
a lampa ještě svítila,
a lampa ještě hořela,
co nad klekadlem visela.`,
    note: {
      en: "Ballad tetrameter in couplets; the repeated “a lampa ještě” is a refrain in miniature, the clock and the flame keeping vigil.",
      fr: "Tétramètre de ballade en distiques ; la reprise « a lampa ještě » est un refrain en miniature.",
      cs: "Baladický čtyřstopý verš ve sdružených rýmech; opakované „a lampa ještě“ je refrén v malém — hodiny a plamen bdí.",
    },
  },
  {
    id: "kde-domov-muj",
    title: "Kde domov můj",
    author: "Josef Kajetán Tyl",
    year: 1834,
    lang: "cs",
    text: `Kde domov můj, kde domov můj,
voda hučí po lučinách,
bory šumí po skalinách,
v sadě skví se jara květ,
zemský ráj to na pohled!
A to je ta krásná země,
země česká domov můj,
země česká domov můj!`,
    note: {
      en: "Trochaic, as Czech naturally is: the stress falls on the first syllable, so the trochee is the language's own heartbeat.",
      fr: "Trochaïque, comme le tchèque l'est naturellement : l'accent tombe sur la première syllabe.",
      cs: "Trochej, jak je češtině vlastní: přízvuk padá na první slabiku, takže trochej je tep samotného jazyka.",
    },
  },
  {
    id: "prsi-prsi",
    title: "Prší, prší",
    author: "lidová",
    year: 1850,
    lang: "cs",
    text: `Prší, prší, jen se leje,
kam koníčky pojedeme?
Pojedeme na luka,
až kukačka zakuká.`,
    note: {
      en: "A folk song: trochees, couplets, and an onomatopoeic rhyme (luka / zakuká) that children hear before they can read.",
      fr: "Chanson populaire : trochées, distiques et une rime onomatopéique (luka / zakuká).",
      cs: "Lidová říkadla: trocheje, sdružené rýmy a zvukomalebný rým (luka / zakuká), který děti slyší dřív, než umějí číst.",
    },
  },
  // ─── Library expansion · English ─────────────────────────────────────────
  {
    id: "sonnet-116",
    title: "Sonnet 116",
    author: "William Shakespeare",
    poet: "shakespeare",
    year: 1609,
    lang: "en",
    text: `Let me not to the marriage of true minds
Admit impediments. Love is not love
Which alters when it alteration finds,
Or bends with the remover to remove:
O, no! it is an ever-fixed mark,
That looks on tempests and is never shaken;
It is the star to every wandering bark,
Whose worth's unknown, although his height be taken.
Love's not Time's fool, though rosy lips and cheeks
Within his bending sickle's compass come;
Love alters not with his brief hours and weeks,
But bears it out even to the edge of doom.
If this be error, and upon me prov'd,
I never writ, nor no man ever lov'd.`,
    note: {
      en: "Three quatrains define love by what it is not, then the couplet stakes the whole poem on the claim. Line 5 needs “fixèd” in two syllables, and lines 6 and 8 run to eleven on feminine rhymes (shaken / taken).",
      fr: "Trois quatrains définissent l'amour par ce qu'il n'est pas, puis le distique joue tout le poème sur cette affirmation. Le vers 5 veut « fixèd » en deux syllabes ; les vers 6 et 8 comptent onze syllabes sur rimes féminines (shaken / taken).",
      cs: "Tři čtyřverší vymezují lásku tím, čím není, a závěrečné dvojverší na to tvrzení vsadí celou báseň. Pátý verš potřebuje dvouslabičné „fixèd“; šestý a osmý verš mají jedenáct slabik a ženský rým (shaken / taken).",
    },
  },
  {
    id: "sonnet-73",
    title: "Sonnet 73",
    author: "William Shakespeare",
    poet: "shakespeare",
    year: 1609,
    lang: "en",
    text: `That time of year thou mayst in me behold
When yellow leaves, or none, or few, do hang
Upon those boughs which shake against the cold,
Bare ruin'd choirs, where late the sweet birds sang.
In me thou see'st the twilight of such day
As after sunset fadeth in the west;
Which by and by black night doth take away,
Death's second self, that seals up all in rest.
In me thou see'st the glowing of such fire,
That on the ashes of his youth doth lie,
As the death-bed whereon it must expire,
Consum'd with that which it was nourish'd by.
This thou perceiv'st, which makes thy love more strong,
To love that well which thou must leave ere long.`,
    note: {
      en: "Three metaphors for one life, each quatrain shrinking the time left: a season, a day, a fire. The couplet turns on “This thou perceiv'st” — from his dying to your loving.",
      fr: "Trois métaphores pour une seule vie, chaque quatrain réduisant le temps qui reste : une saison, un jour, un feu. Le distique pivote sur « This thou perceiv'st » : de sa mort à ton amour.",
      cs: "Tři metafory jednoho života a každé čtyřverší zkracuje zbývající čas: roční doba, den, oheň. Dvojverší se láme na „This thou perceiv'st“ — od jeho umírání k tvé lásce.",
    },
  },
  {
    id: "amoretti-75",
    title: "Amoretti LXXV",
    author: "Edmund Spenser",
    year: 1595,
    lang: "en",
    text: `One day I wrote her name upon the strand,
but came the waves and washed it away:
again I wrote it with a second hand,
but came the tide, and made my pains his prey.
Vain man, said she, that dost in vain assay,
a mortal thing so to immortalize,
for I myself shall like to this decay,
and eke my name be wiped out likewise.
Not so, (quod I) let baser things devise,
to die in dust, but you shall live by fame:
my verse your virtues rare shall eternize,
and in the heavens write your glorious name.
Where when as death shall all the world subdue,
our love shall live, and later life renew.`,
    note: {
      en: "The Spenserian sonnet: ABAB BCBC CDCD EE, each quatrain hooked to the next by its last rhyme. “washèd” and “wipèd” keep their second syllable to fill the pentameter.",
      fr: "Le sonnet spensérien : ABAB BCBC CDCD EE, chaque quatrain accroché au suivant par sa dernière rime. « washèd » et « wipèd » gardent leur seconde syllabe pour remplir le pentamètre.",
      cs: "Spenserovský sonet: ABAB BCBC CDCD EE, každé čtyřverší se posledním rýmem zahákne do dalšího. „washèd“ a „wipèd“ si ponechávají druhou slabiku, aby pentametr vyšel.",
    },
  },
  {
    id: "death-be-not-proud",
    title: "Death be not proud (Holy Sonnet X)",
    author: "John Donne",
    year: 1633,
    lang: "en",
    text: `Death be not proud, though some have callèd thee
Mighty and dreadfull, for, thou art not so,
For, those, whom thou think'st, thou dost overthrow,
Die not, poore death, nor yet canst thou kill me.
From rest and sleepe, which but thy pictures bee,
Much pleasure, then from thee, much more must flow,
And soonest our best men with thee doe goe,
Rest of their bones, and soules deliverie.
Thou art slave to Fate, Chance, kings, and desperate men,
And dost with poyson, warre, and sicknesse dwell,
And poppie, or charmes can make us sleepe as well,
And better than thy stroake; why swell'st thou then;
One short sleepe past, wee wake eternally,
And death shall be no more, death, thou shalt die.`,
    note: {
      en: "A Petrarchan octave (ABBA ABBA) closed English-style: the sestet is CDDC plus a couplet that kills Death with its own verb. Printed in the old spelling (“sleepe”, “poyson”, “wee”).",
      fr: "Une octave pétrarquiste (ABBA ABBA) fermée à l'anglaise : le sizain fait CDDC puis un distique qui tue la Mort avec son propre verbe. Texte dans l'orthographe ancienne (« sleepe », « poyson », « wee »).",
      cs: "Petrarkovská oktáva (ABBA ABBA) uzavřená po anglicku: sestet tvoří CDDC a dvojverší, které Smrt zabije jejím vlastním slovesem. Text je ve starém pravopise („sleepe“, „poyson“, „wee“).",
    },
  },
  {
    id: "when-i-consider",
    title: "When I consider how my light is spent",
    author: "John Milton",
    year: 1673,
    lang: "en",
    text: `When I consider how my light is spent
Ere half my days, in this dark world and wide.
And that one talent which is death to hide,
Lodg'd with me useless, though my soul more bent
To serve therewith my Maker, and present
My true account, lest He, returning, chide;
Doth God exact day-labour, light denied?
I fondly ask: but Patience, to prevent
That murmur, soon replies, God doth not need
Either man's work, or His own gifts; who best
Bear His mild yoke, they serve Him best; His state
Is kingly; thousands at His bidding speed,
And post o'er land and ocean without rest;
They also serve who only stand and wait.`,
    note: {
      en: "A Petrarchan sonnet (ABBA ABBA CDE CDE) whose volta arrives half a line early, inside line 8: “but Patience, to prevent / That murmur”. Enjambment carries Patience's answer down to the certainty of the last line.",
      fr: "Un sonnet pétrarquiste (ABBA ABBA CDE CDE) dont la volta arrive un demi-vers trop tôt, à l'intérieur du vers 8 : « but Patience, to prevent / That murmur ». Les enjambements portent la réponse de la Patience jusqu'à la certitude du dernier vers.",
      cs: "Petrarkovský sonet (ABBA ABBA CDE CDE), jehož volta přichází o půl verše dřív, uvnitř osmého verše: „but Patience, to prevent / That murmur“. Přesahy nesou odpověď Trpělivosti až k jistotě posledního verše.",
    },
  },
  {
    id: "how-do-i-love-thee",
    title: "How do I love thee? (Sonnets from the Portuguese, XLIII)",
    author: "Elizabeth Barrett Browning",
    year: 1850,
    lang: "en",
    text: `How do I love thee? Let me count the ways.
I love thee to the depth and breadth and height
My soul can reach, when feeling out of sight
For the ends of Being and Ideal Grace.
I love thee to the level of everyday's
Most quiet need, by sun and candlelight.
I love thee freely, as men strive for Right;
I love thee purely, as they turn from Praise;
I love thee with the passion put to use
In my old griefs, and with my childhood's faith;
I love thee with a love I seemed to lose
With my lost saints,—I love thee with the breath,
Smiles, tears, of all my life!—and, if God choose,
I shall but love thee better after death.`,
    note: {
      en: "A Petrarchan sonnet carried by anaphora: “I love thee” returns seven times and becomes the pulse of the poem. The rhymes are deliberately loose (ways / Grace / Praise; use / lose / choose; faith / breath / death).",
      fr: "Un sonnet pétrarquiste porté par l'anaphore : « I love thee » revient sept fois et devient le pouls du poème. Les rimes sont volontairement lâches (ways / Grace / Praise ; use / lose / choose ; faith / breath / death).",
      cs: "Petrarkovský sonet nesený anaforou: „I love thee“ se vrací sedmkrát a stává se tepem básně. Rýmy jsou záměrně volné (ways / Grace / Praise; use / lose / choose; faith / breath / death).",
    },
  },
  {
    id: "remember",
    title: "Remember",
    author: "Christina Rossetti",
    year: 1862,
    lang: "en",
    text: `Remember me when I am gone away,
Gone far away into the silent land;
When you can no more hold me by the hand,
Nor I half turn to go yet turning stay.
Remember me when no more day by day
You tell me of our future that you planned:
Only remember me; you understand
It will be late to counsel then or pray.
Yet if you should forget me for a while
And afterwards remember, do not grieve:
For if the darkness and corruption leave
A vestige of the thoughts that once I had,
Better by far you should forget and smile
Than that you should remember and be sad.`,
    note: {
      en: "A Petrarchan sonnet, ABBA ABBA CDD ECE; the volta is the “Yet” of line 9, where “remember” gives way to “forget”. Watch the imperative soften from command to permission.",
      fr: "Un sonnet pétrarquiste, ABBA ABBA CDD ECE ; la volta est le « Yet » du vers 9, où « remember » cède à « forget ». L'impératif s'adoucit : de l'ordre à la permission.",
      cs: "Petrarkovský sonet, ABBA ABBA CDD ECE; volta je „Yet“ na 9. verši, kde „remember“ ustoupí slovu „forget“. Sledujte, jak rozkazovací způsob měkne z příkazu v dovolení.",
    },
  },
  {
    id: "ozymandias",
    title: "Ozymandias",
    author: "Percy Bysshe Shelley",
    year: 1818,
    lang: "en",
    text: `I met a traveller from an antique land
Who said: Two vast and trunkless legs of stone
Stand in the desert . . . Near them, on the sand,
Half sunk, a shattered visage lies, whose frown,
And wrinkled lip, and sneer of cold command,
Tell that its sculptor well those passions read
Which yet survive, stamped on these lifeless things,
The hand that mocked them, and the heart that fed:
And on the pedestal these words appear:
'My name is Ozymandias, king of kings:
Look on my works, ye Mighty, and despair!'
Nothing beside remains. Round the decay
Of that colossal wreck, boundless and bare
The lone and level sands stretch far away.`,
    note: {
      en: "A sonnet that fits neither model: ABAB ACDC EDE FEF, with slant rhymes (stone / frown, appear / despair) eroding the form like the statue. Three voices are nested — the speaker, the traveller, the king — and only the sand has the last word.",
      fr: "Un sonnet qui n'obéit à aucun modèle : ABAB ACDC EDE FEF, avec des rimes approximatives (stone / frown, appear / despair) qui érodent la forme comme la statue. Trois voix s'emboîtent — le narrateur, le voyageur, le roi — et c'est le sable qui a le dernier mot.",
      cs: "Sonet, který nesedí do žádného vzorce: ABAB ACDC EDE FEF, s nepřesnými rýmy (stone / frown, appear / despair), jež formu nahlodávají jako sochu. Tři hlasy jsou vloženy do sebe — mluvčí, poutník, král — a poslední slovo má písek.",
    },
  },
  {
    id: "ode-to-the-west-wind",
    title: "Ode to the West Wind, I",
    author: "Percy Bysshe Shelley",
    year: 1820,
    lang: "en",
    excerpt: true,
    text: `O, wild West Wind, thou breath of Autumn's being,
Thou, from whose unseen presence the leaves dead
Are driven, like ghosts from an enchanter fleeing,

Yellow, and black, and pale, and hectic red,
Pestilence-stricken multitudes: O, thou,
Who chariotest to their dark wintry bed

The winged seeds, where they lie cold and low,
Each like a corpse within its grave, until
Thine azure sister of the spring shall blow

Her clarion o'er the dreaming earth, and fill
(Driving sweet buds like flocks to feed in air)
With living hues and odours plain and hill:

Wild Spirit, which art moving every where;
Destroyer and preserver; hear, O, hear!`,
    note: {
      en: "Terza rima (ABA BCB CDC DED) closed by a couplet, fourteen lines in all: each tercet's middle rhyme seeds the next, like the wind driving leaves. One sentence runs the whole length to its command — “hear, O, hear!”",
      fr: "Terza rima (ABA BCB CDC DED) fermée par un distique, quatorze vers en tout : la rime médiane de chaque tercet ensemence le suivant, comme le vent chasse les feuilles. Une seule phrase court d'un bout à l'autre jusqu'à son ordre : « hear, O, hear! »",
      cs: "Tercíny (ABA BCB CDC DED) uzavřené dvojverším, celkem čtrnáct veršů: střední rým každé tercíny zasévá tu další, jako vítr žene listí. Jediná věta běží od začátku až k rozkazu „hear, O, hear!“",
    },
  },
  {
    id: "bright-star",
    title: "Bright star, would I were steadfast as thou art",
    author: "John Keats",
    poet: "keats",
    year: 1838,
    lang: "en",
    text: `Bright star, would I were steadfast as thou art!
Not in lone splendour hung aloft the night,
And watching, with eternal lids apart,
Like Nature's patient sleepless Eremite,
The moving waters at their priestlike task
Of pure ablution round earth's human shores
Or gazing on the new soft fallen mask
Of snow upon the mountains and the moors:
No—yet still steadfast, still unchangeable,
Pillow'd upon my fair love's ripening breast,
To feel for ever its soft fall and swell,
Awake for ever in a sweet unrest,
Still, still to hear her tender-taken breath,
And so live ever—or else swoon to death.`,
    note: {
      en: "A Shakespearean sonnet (ABAB CDCD EFEF GG) with a Petrarchan hinge: “No—” at line 9 refuses the star's solitude and keeps only its steadfastness. The couplet ends on the choice the dashes have been holding open: “or else swoon to death”.",
      fr: "Un sonnet shakespearien (ABAB CDCD EFEF GG) à charnière pétrarquiste : le « No— » du vers 9 refuse la solitude de l'étoile et n'en garde que la constance. Le distique s'achève sur l'alternative que les tirets tenaient ouverte : « or else swoon to death ».",
      cs: "Shakespearovský sonet (ABAB CDCD EFEF GG) s petrarkovským zlomem: „No—“ na 9. verši odmítá osamělost hvězdy a ponechává si jen její stálost. Dvojverší končí volbou, kterou pomlčky držely otevřenou: „or else swoon to death“.",
    },
  },
  {
    id: "london",
    title: "London",
    author: "William Blake",
    poet: "blake",
    year: 1794,
    lang: "en",
    text: `I wander thro' each charter'd street
Near where the charter'd Thames does flow.
And mark in every face I meet
Marks of weakness, marks of woe.

In every cry of every man,
In every infant's cry of fear,
In every voice, in every ban,
The mind-forged manacles I hear.

How the chimney-sweeper's cry
Every blackening church appals;
And the hapless soldier's sigh
Runs in blood down palace-walls.

But most thro' midnight streets I hear
How the youthful harlot's curse
Blasts the new-born infant's tear,
And blights with plagues the marriage hearse.`,
    note: {
      en: "Iambic tetrameter in ABAB quatrains, with headless seven-syllable lines that begin on the beat (“Marks of weakness, marks of woe”). Anaphora does the walking: “In every… In every…”, until “I hear” lands on the mind-forged manacles.",
      fr: "Tétramètre iambique en quatrains ABAB, avec des vers acéphales de sept syllabes qui attaquent sur le temps fort (« Marks of weakness, marks of woe »). L'anaphore fait la marche : « In every… In every… », jusqu'à ce que « I hear » tombe sur les menottes forgées par l'esprit.",
      cs: "Jambický tetrametr ve čtyřverších ABAB, se sedmislabičnými verši bez předrážky, které začínají těžkou dobou („Marks of weakness, marks of woe“). Chůzi obstarává anafora: „In every… In every…“, dokud „I hear“ nedopadne na okovy ukuté myslí.",
    },
  },
  {
    id: "the-sick-rose",
    title: "The Sick Rose",
    author: "William Blake",
    poet: "blake",
    year: 1794,
    lang: "en",
    text: `O Rose, thou art sick:
The invisible worm,
That flies in the night
In the howling storm,

Has found out thy bed
Of crimson joy;
And his dark secret love
Does thy life destroy.`,
    note: {
      en: "Two beats to a line and a rising, anapestic lilt (“That FLIES in the NIGHT”); only the even lines rhyme (worm / storm, joy / destroy). One sentence, eight lines, and the apostrophe “O Rose” makes the reader the patient.",
      fr: "Deux accents par vers et un élan montant, anapestique (« That FLIES in the NIGHT ») ; seuls les vers pairs riment (worm / storm, joy / destroy). Une seule phrase, huit vers, et l'apostrophe « O Rose » fait du lecteur le malade.",
      cs: "Dva přízvuky na verš a vzestupný, anapestický spád („That FLIES in the NIGHT“); rýmují se jen sudé verše (worm / storm, joy / destroy). Jediná věta, osm veršů, a apostrofa „O Rose“ dělá nemocného ze čtenáře.",
    },
  },
  {
    id: "she-walks-in-beauty",
    title: "She Walks in Beauty",
    author: "George Gordon, Lord Byron",
    year: 1815,
    lang: "en",
    text: `She walks in Beauty, like the night
Of cloudless climes and starry skies;
And all that's best of dark and bright
Meet in her aspect and her eyes:
Thus mellowed to that tender light
Which Heaven to gaudy day denies.

One shade the more, one ray the less,
Had half impaired the nameless grace
Which waves in every raven tress,
Or softly lightens o'er her face;
Where thoughts serenely sweet express,
How pure, how dear their dwelling-place.

And on that cheek, and o'er that brow,
So soft, so calm, yet eloquent,
The smiles that win, the tints that glow,
But tell of days in goodness spent,
A mind at peace with all below,
A heart whose love is innocent!`,
    note: {
      en: "Iambic tetrameter in three sixains, ABABAB — one pair of rhymes held for a whole stanza, like a balance. The opening enjambment (“like the night / Of cloudless climes”) lets the line walk before it rests.",
      fr: "Tétramètre iambique en trois sizains ABABAB : une seule paire de rimes tenue toute la strophe, comme une balance. L'enjambement initial (« like the night / Of cloudless climes ») laisse le vers marcher avant de se poser.",
      cs: "Jambický tetrametr ve třech šestiverších ABABAB — jediná dvojice rýmů držená celou sloku jako váhy. Úvodní přesah („like the night / Of cloudless climes“) nechá verš jít, než spočine.",
    },
  },
  {
    id: "destruction-of-sennacherib",
    title: "The Destruction of Sennacherib",
    author: "George Gordon, Lord Byron",
    year: 1815,
    lang: "en",
    text: `The Assyrian came down like the wolf on the fold,
And his cohorts were gleaming in purple and gold;
And the sheen of their spears was like stars on the sea,
When the blue wave rolls nightly on deep Galilee.

Like the leaves of the forest when Summer is green,
That host with their banners at sunset were seen;
Like the leaves of the forest when Autumn hath blown
That host on the morrow lay withered and strown.

For the Angel of Death spread his wings on the blast,
And breathed in the face of the foe as he passed;
And the eyes of the sleepers waxed deadly and chill,
And their hearts but once heaved—and for ever grew still!

And there lay the steed with his nostril all wide,
But through it there rolled not the breath of his pride;
And the foam of his gasping lay white on the turf,
And cold as the spray of the rock-beating surf.

And there lay the rider distorted and pale,
With the dew on his brow, and the rust on his mail:
And the tents were all silent—the banners alone—
The lances unlifted—the trumpet unblown.

And the widows of Ashur are loud in their wail,
And the idols are broke in the temple of Baal;
And the might of the Gentile, unsmote by the sword,
Hath melted like snow in the glance of the Lord!`,
    note: {
      en: "Anapestic tetrameter in couplets: two light syllables and a beat, four times a line — the gallop of the cavalry it describes. “And” opens more than half the lines; the polysyndeton keeps the charge from pausing until the last couplet melts it.",
      fr: "Tétramètre anapestique en distiques : deux syllabes légères puis un temps fort, quatre fois par vers — le galop de la cavalerie qu'il décrit. « And » ouvre plus de la moitié des vers ; la polysyndète empêche la charge de s'arrêter jusqu'au dernier distique, qui la fait fondre.",
      cs: "Anapestický tetrametr ve sdružených rýmech: dvě lehké slabiky a přízvuk, čtyřikrát za verš — cval jízdy, kterou líčí. „And“ začíná víc než polovinu veršů; polysyndeton nedovolí útoku zastavit až do posledního dvojverší, které jej nechá roztát.",
    },
  },
  {
    id: "charge-of-the-light-brigade",
    title: "The Charge of the Light Brigade",
    author: "Alfred, Lord Tennyson",
    year: 1854,
    lang: "en",
    excerpt: true,
    text: `Half a league, half a league,
Half a league onward,
All in the valley of Death
Rode the six hundred.
"Forward, the Light Brigade!
Charge for the guns!" he said:
Into the valley of Death
Rode the six hundred.

"Forward, the Light Brigade!"
Was there a man dismay'd?
Not tho' the soldier knew
Some one had blunder'd:
Theirs not to make reply,
Theirs not to reason why,
Theirs but to do and die:
Into the valley of Death
Rode the six hundred.

Cannon to right of them,
Cannon to left of them,
Cannon in front of them
Volley'd and thunder'd;
Storm'd at with shot and shell,
Boldly they rode and well,
Into the jaws of Death,
Into the mouth of Hell
Rode the six hundred.`,
    note: {
      en: "Dactylic dimeter — ONE-two-three, ONE-two-three — the hoofbeat in the line itself (“Half a league, half a league”). The refrain “Rode the six hundred” closes every stanza on a falling slant rhyme (onward / hundred / blunder'd / thunder'd).",
      fr: "Dimètre dactylique — UN-deux-trois, UN-deux-trois — le bruit des sabots dans le vers même (« Half a league, half a league »). Le refrain « Rode the six hundred » ferme chaque strophe sur une rime approximative et tombante (onward / hundred / blunder'd / thunder'd).",
      cs: "Daktylský dimetr — RAZ-dva-tři, RAZ-dva-tři — dusot kopyt přímo ve verši („Half a league, half a league“). Refrén „Rode the six hundred“ uzavírá každou sloku sestupným nepřesným rýmem (onward / hundred / blunder'd / thunder'd).",
    },
  },
  {
    id: "the-eagle",
    title: "The Eagle",
    author: "Alfred, Lord Tennyson",
    year: 1851,
    lang: "en",
    text: `He clasps the crag with crooked hands;
Close to the sun in lonely lands,
Ring'd with the azure world, he stands.

The wrinkled sea beneath him crawls;
He watches from his mountain walls,
And like a thunderbolt he falls.`,
    note: {
      en: "Two triplets, AAA BBB, in iambic tetrameter: three rhymes hold the bird still, three let him go. The hard c's of line 1 (“clasps the crag with crooked hands”) grip like claws; the whole poem waits for its last verb, “falls”.",
      fr: "Deux tercets monorimes, AAA BBB, en tétramètre iambique : trois rimes tiennent l'oiseau immobile, trois le lâchent. Les c durs du premier vers (« clasps the crag with crooked hands ») serrent comme des serres ; tout le poème attend son dernier verbe, « falls ».",
      cs: "Dvě trojverší, AAA BBB, v jambickém tetrametru: tři rýmy drží ptáka bez hnutí, tři ho pustí. Tvrdá c prvního verše („clasps the crag with crooked hands“) svírají jako pařáty; celá báseň čeká na své poslední sloveso, „falls“.",
    },
  },
  {
    id: "essay-on-criticism",
    title: "An Essay on Criticism",
    author: "Alexander Pope",
    year: 1711,
    lang: "en",
    excerpt: true,
    text: `True ease in writing comes from art, not chance,
As those move easiest who have learn'd to dance.
'Tis not enough no harshness gives offence,
The sound must seem an echo to the sense.
Soft is the strain when Zephyr gently blows,
And the smooth stream in smoother numbers flows;
But when loud billows lash the sounding shore,
The hoarse, rough verse should like the torrent roar.
When Ajax strives, some rock's vast weight to throw,
The line too labours, and the words move slow;
Not so, when swift Camilla scours the plain,
Flies o'er th'unbending corn, and skims along the main.`,
    note: {
      en: "Heroic couplets that do what they say: clogged monosyllables when Ajax heaves (“The line too labours, and the words move slow”), then a twelve-syllable alexandrine that skims along with Camilla. The thesis is line 4: “The sound must seem an echo to the sense.”",
      fr: "Des distiques héroïques qui font ce qu'ils disent : monosyllabes encombrés quand Ajax peine (« The line too labours, and the words move slow »), puis un alexandrin de douze syllabes qui file avec Camille. La thèse est au vers 4 : « The sound must seem an echo to the sense. »",
      cs: "Hrdinská dvojverší, která dělají, co říkají: jedno těžké jednoslabičné slovo za druhým, když se Ajax lopotí („The line too labours, and the words move slow“), a pak dvanáctislabičný alexandrin, který letí s Kamillou. Teze stojí ve 4. verši: „The sound must seem an echo to the sense.“",
    },
  },
  {
    id: "rubaiyat",
    title: "Rubáiyát of Omar Khayyám",
    author: "Edward FitzGerald",
    year: 1859,
    lang: "en",
    excerpt: true,
    text: `Awake! for Morning in the Bowl of Night
Has flung the Stone that puts the Stars to Flight:
And Lo! the Hunter of the East has caught
The Sultán's Turret in a Noose of Light.

Here with a Loaf of Bread beneath the Bough,
A Flask of Wine, a Book of Verse—and Thou
Beside me singing in the Wilderness—
And Wilderness is Paradise enow.

The Moving Finger writes; and, having writ,
Moves on: nor all thy Piety nor Wit
Shall lure it back to cancel half a Line,
Nor all thy Tears wash out a Word of it.`,
    note: {
      en: "The rubai: four iambic pentameters rhymed AABA, the unrhymed third line a held breath before the rhyme returns. Three quatrains from the first edition (I, XI, LI); note “enow” rhyming with “Bough” and “Thou”.",
      fr: "Le robaï : quatre pentamètres iambiques rimés AABA, le troisième vers, sans rime, comme un souffle retenu avant le retour de la rime. Trois quatrains de la première édition (I, XI, LI) ; notez « enow » qui rime avec « Bough » et « Thou ».",
      cs: "Rubá'í: čtyři jambické pentametry rýmované AABA, třetí verš bez rýmu jako zadržený dech před návratem rýmu. Tři čtyřverší z prvního vydání (I, XI, LI); všimněte si, že „enow“ se rýmuje s „Bough“ a „Thou“.",
    },
  },
  {
    id: "old-man-with-a-beard",
    title: "There was an Old Man with a beard",
    author: "Edward Lear",
    year: 1846,
    lang: "en",
    text: `There was an Old Man with a beard,
Who said, "It is just as I feared!—
Two Owls and a Hen,
Four Larks and a Wren,
Have all built their nests in my beard!"`,
    note: {
      en: "The limerick: AABBA, three beats in the long lines and two in the short ones, in a triple (anapestic) lilt. Lear's signature is to end line 5 on the same word as line 1 — “beard” — a return, not a punchline.",
      fr: "Le limerick : AABBA, trois accents dans les vers longs et deux dans les courts, sur un rythme ternaire (anapestique). La signature de Lear est de finir le vers 5 sur le même mot que le vers 1 — « beard » : un retour, pas une chute.",
      cs: "Limerik: AABBA, tři přízvuky v dlouhých verších a dva v krátkých, v třídobém (anapestickém) spádu. Learovým podpisem je zakončit 5. verš stejným slovem jako 1. — „beard“: návrat, ne pointa.",
    },
  },
  {
    id: "jabberwocky",
    title: "Jabberwocky",
    author: "Lewis Carroll",
    year: 1871,
    lang: "en",
    text: `’Twas brillig, and the slithy toves
Did gyre and gimble in the wabe;
All mimsy were the borogoves,
And the mome raths outgrabe.

"Beware the Jabberwock, my son!
The jaws that bite, the claws that catch!
Beware the Jubjub bird, and shun
The frumious Bandersnatch!"

He took his vorpal sword in hand:
Long time the manxome foe he sought—
So rested he by the Tumtum tree,
And stood awhile in thought.

And as in uffish thought he stood,
The Jabberwock, with eyes of flame,
Came whiffling through the tulgey wood,
And burbled as it came!

One, two! One, two! And through and through
The vorpal blade went snicker-snack!
He left it dead, and with its head
He went galumphing back.

"And hast thou slain the Jabberwock?
Come to my arms, my beamish boy!
O frabjous day! Callooh! Callay!"
He chortled in his joy.

’Twas brillig, and the slithy toves
Did gyre and gimble in the wabe;
All mimsy were the borogoves,
And the mome raths outgrabe.`,
    note: {
      en: "Ballad quatrains (three four-beat lines and a three-beat close, mostly ABAB) made of invented words: the syntax and the metre are so regular that nonsense parses. The first stanza returns as the last; hear the internal rhymes (“He left it dead, and with its head”).",
      fr: "Des quatrains de ballade (trois vers de quatre accents et une chute de trois, le plus souvent ABAB) faits de mots inventés : la syntaxe et le mètre sont si réguliers que le non-sens se laisse analyser. La première strophe revient à la fin ; écoutez les rimes internes (« He left it dead, and with its head »).",
      cs: "Baladická čtyřverší (tři čtyřpřízvučné verše a třípřízvučný závěr, většinou ABAB) z vymyšlených slov: větná stavba i metrum jsou tak pravidelné, že nesmysl dává smysl. První sloka se vrací jako poslední; poslouchejte vnitřní rýmy („He left it dead, and with its head“).",
    },
  },
  {
    id: "house-on-the-hill",
    title: "The House on the Hill",
    author: "Edwin Arlington Robinson",
    year: 1894,
    lang: "en",
    text: `They are all gone away,
The House is shut and still,
There is nothing more to say.

Through broken walls and gray
The winds blow bleak and shrill:
They are all gone away.

Nor is there one to-day
To speak them good or ill:
There is nothing more to say.

Why is it then we stray
Around that sunken sill?
They are all gone away,

And our poor fancy-play
For them is wasted skill:
There is nothing more to say.

There is ruin and decay
In the House on the Hill:
They are all gone away,
There is nothing more to say.`,
    note: {
      en: "A villanelle: nineteen lines on two rhymes, with lines 1 and 3 returning in turn at the end of each tercet and together in the final quatrain. Robinson shortens the line to three beats, so the refrains sound like doors closing.",
      fr: "Une villanelle : dix-neuf vers sur deux rimes, les vers 1 et 3 revenant tour à tour à la fin de chaque tercet, puis ensemble dans le quatrain final. Robinson réduit le vers à trois accents, et les refrains sonnent comme des portes qui se ferment.",
      cs: "Villanella: devatenáct veršů na dva rýmy, první a třetí verš se střídavě vracejí na konci každého trojverší a společně v závěrečném čtyřverší. Robinson zkracuje verš na tři přízvuky, takže refrény znějí jako zavírané dveře.",
    },
  },
  {
    id: "we-wear-the-mask",
    title: "We Wear the Mask",
    author: "Paul Laurence Dunbar",
    year: 1895,
    lang: "en",
    text: `We wear the mask that grins and lies,
It hides our cheeks and shades our eyes,—
This debt we pay to human guile;
With torn and bleeding hearts we smile,
And mouth with myriad subtleties.

Why should the world be over-wise,
In counting all our tears and sighs?
Nay, let them only see us, while
We wear the mask.

We smile, but, O great Christ, our cries
To thee from tortured souls arise.
We sing, but oh the clay is vile
Beneath our feet, and long the mile;
But let the world dream otherwise,
We wear the mask!`,
    note: {
      en: "A rondeau: fifteen lines on two rhymes (AABBA AABR AABBAR), the opening half-line returning unrhymed as the rentrement “We wear the mask”. Iambic tetrameter; each return of the refrain means something harder.",
      fr: "Un rondeau : quinze vers sur deux rimes (AABBA AABR AABBAR), le premier hémistiche revenant sans rime en rentrement : « We wear the mask ». Tétramètre iambique ; à chaque retour, le refrain pèse plus lourd.",
      cs: "Rondeau: patnáct veršů na dva rýmy (AABBA AABR AABBAR), úvodní půlverš se vrací bez rýmu jako refrén „We wear the mask“. Jambický tetrametr; s každým návratem znamená refrén něco tvrdšího.",
    },
  },
  {
    id: "in-flanders-fields",
    title: "In Flanders Fields",
    author: "John McCrae",
    year: 1915,
    lang: "en",
    text: `In Flanders fields the poppies blow
Between the crosses, row on row,
That mark our place; and in the sky
The larks, still bravely singing, fly
Scarce heard amid the guns below.

We are the Dead. Short days ago
We lived, felt dawn, saw sunset glow,
Loved and were loved, and now we lie,
In Flanders fields.

Take up our quarrel with the foe:
To you from failing hands we throw
The torch; be yours to hold it high.
If ye break faith with us who die
We shall not sleep, though poppies grow
In Flanders fields.`,
    note: {
      en: "A rondeau (AABBA AABR AABBAR) in iambic tetrameter: the opening words “In Flanders fields” come back as the short unrhymed refrain. The turn is stanza 3 — the dead stop describing and start commanding (“Take up our quarrel”).",
      fr: "Un rondeau (AABBA AABR AABBAR) en tétramètre iambique : les premiers mots, « In Flanders fields », reviennent en refrain court et sans rime. Le tournant est la strophe 3 : les morts cessent de décrire et se mettent à ordonner (« Take up our quarrel »).",
      cs: "Rondeau (AABBA AABR AABBAR) v jambickém tetrametru: úvodní slova „In Flanders fields“ se vracejí jako krátký nerýmovaný refrén. Obrat přichází ve 3. sloce — mrtví přestanou popisovat a začnou přikazovat („Take up our quarrel“).",
    },
  },
  {
    id: "triolet-bridges",
    title: "Triolet",
    author: "Robert Bridges",
    year: 1873,
    lang: "en",
    text: `When first we met, we did not guess
That Love would prove so hard a master;
Of more than common friendliness
When first we met we did not guess.
Who could foretell the sore distress,
This irretrievable disaster,
When first we met?—we did not guess
That Love would prove so hard a master.`,
    note: {
      en: "The triolet: eight lines, two rhymes, ABaAabAB — line 1 returns as lines 4 and 7, line 2 as line 8. Bridges shifts only the punctuation of the refrain (“When first we met?—we did not guess”), and the meaning shifts with it.",
      fr: "Le triolet : huit vers, deux rimes, ABaAabAB — le vers 1 revient aux vers 4 et 7, le vers 2 au vers 8. Bridges ne déplace que la ponctuation du refrain (« When first we met?—we did not guess »), et le sens se déplace avec elle.",
      cs: "Triolet: osm veršů, dva rýmy, ABaAabAB — první verš se vrací jako čtvrtý a sedmý, druhý jako osmý. Bridges posouvá jen interpunkci refrénu („When first we met?—we did not guess“) a s ní se posune i smysl.",
    },
  },
  {
    id: "gods-grandeur",
    title: "God's Grandeur",
    author: "Gerard Manley Hopkins",
    poet: "hopkins",
    year: 1877,
    lang: "en",
    text: `The world is charged with the grandeur of God.
It will flame out, like shining from shook foil;
It gathers to a greatness, like the ooze of oil
Crushed. Why do men then now not reck his rod?
Generations have trod, have trod, have trod;
And all is seared with trade; bleared, smeared with toil;
And wears man's smudge and shares man's smell: the soil
Is bare now, nor can foot feel, being shod.

And for all this, nature is never spent;
There lives the dearest freshness deep down things;
And though the last lights off the black West went
Oh, morning, at the brown brink eastward, springs—
Because the Holy Ghost over the bent
World broods with warm breast and with ah! bright wings.`,
    note: {
      en: "A Petrarchan sonnet (ABBA ABBA CDCDCD) in what Hopkins called “standard rhythm counterpointed”: iambic pentameter crossed by extra stresses, on the way to sprung rhythm (“Generations have trod, have trod, have trod”). The volta is “And for all this” at line 9; internal rhyme (seared / bleared / smeared) does the grinding.",
      fr: "Un sonnet pétrarquiste (ABBA ABBA CDCDCD) dans ce que Hopkins appelait « standard rhythm counterpointed » : un pentamètre iambique traversé d'accents supplémentaires, en route vers le « sprung rhythm » (« Generations have trod, have trod, have trod »). La volta est « And for all this » au vers 9 ; les rimes internes (seared / bleared / smeared) font le broyage.",
      cs: "Petrarkovský sonet (ABBA ABBA CDCDCD) v tom, čemu Hopkins říkal „standard rhythm counterpointed“: jambický pentametr křížený přízvuky navíc, na cestě ke „sprung rhythm“ („Generations have trod, have trod, have trod“). Volta je „And for all this“ na 9. verši; vnitřní rýmy (seared / bleared / smeared) obstarávají drcení.",
    },
  },
  {
    id: "strange-meeting",
    title: "Strange Meeting",
    author: "Wilfred Owen",
    year: 1918,
    lang: "en",
    excerpt: true,
    text: `It seemed that out of the battle I escaped
Down some profound dull tunnel, long since scooped
Through granites which titanic wars had groined.
Yet also there encumbered sleepers groaned,
Too fast in thought or death to be bestirred.
Then, as I probed them, one sprang up, and stared
With piteous recognition in fixed eyes,
Lifting distressful hands as if to bless.
And by his smile, I knew that sullen hall;
With a thousand fears that vision's face was grained;
Yet no blood reached there from the upper ground,
And no guns thumped, or down the flues made moan.
"Strange friend," I said, "Here is no cause to mourn."`,
    note: {
      en: "Couplets in pararhyme: the consonants match and the vowel changes, usually falling in pitch (escaped / scooped, groined / groaned, moan / mourn). The 1920 edition followed here leaves “hall” in line 9 without its partner.",
      fr: "Des distiques en pararime : les consonnes concordent et la voyelle change, le plus souvent en descendant (escaped / scooped, groined / groaned, moan / mourn). L'édition de 1920 suivie ici laisse « hall », au vers 9, sans partenaire.",
      cs: "Dvojverší v pararýmu: souhlásky se shodují a samohláska se mění, většinou směrem dolů (escaped / scooped, groined / groaned, moan / mourn). Vydání z roku 1920, jímž se tu řídíme, nechává „hall“ v 9. verši bez protějšku.",
    },
  },
  {
    id: "loveliest-of-trees",
    title: "Loveliest of trees, the cherry now",
    author: "Alfred Edward Housman",
    year: 1896,
    lang: "en",
    text: `Loveliest of trees, the cherry now
Is hung with bloom along the bough,
And stands about the woodland ride
Wearing white for Eastertide.

Now, of my threescore years and ten,
Twenty will not come again,
And take from seventy springs a score,
It only leaves me fifty more.

And since to look at things in bloom
Fifty springs are little room,
About the woodlands I will go
To see the cherry hung with snow.`,
    note: {
      en: "Iambic tetrameter couplets, with three seven-syllable lines that start on the beat (“Wearing white for Eastertide”). The middle stanza is plain subtraction — seventy minus twenty — and the arithmetic is the feeling.",
      fr: "Des distiques de tétramètres iambiques, avec trois vers de sept syllabes qui attaquent sur le temps fort (« Wearing white for Eastertide »). La strophe centrale est une simple soustraction — soixante-dix moins vingt — et c'est le calcul qui porte l'émotion.",
      cs: "Sdružené rýmy v jambickém tetrametru, se třemi sedmislabičnými verši, které začínají těžkou dobou („Wearing white for Eastertide“). Prostřední sloka je prosté odčítání — sedmdesát minus dvacet — a právě ten výpočet nese cit.",
    },
  },
  {
    id: "lake-isle-of-innisfree",
    title: "The Lake Isle of Innisfree",
    author: "William Butler Yeats",
    year: 1890,
    lang: "en",
    text: `I will arise and go now, and go to Innisfree,
And a small cabin build there, of clay and wattles made:
Nine bean-rows will I have there, a hive for the honey-bee,
And live alone in the bee-loud glade.

And I shall have some peace there, for peace comes dropping slow,
Dropping from the veils of the morning to where the cricket sings;
There midnight's all a glimmer, and noon a purple glow,
And evening full of the linnet's wings.

I will arise and go now, for always night and day
I hear lake water lapping with low sounds by the shore;
While I stand on the roadway, or on the pavements grey,
I hear it in the deep heart's core.`,
    note: {
      en: "Three long lines of six beats, each with a pause at the middle, then a short fourth line of four: the stanza breathes out and settles. ABAB; the last line is almost all stresses — “deep heart's core”.",
      fr: "Trois longs vers de six accents, chacun avec une pause au milieu, puis un quatrième vers court de quatre : la strophe expire et se pose. ABAB ; le dernier vers n'est presque qu'accents — « deep heart's core ».",
      cs: "Tři dlouhé verše o šesti přízvucích, každý s pauzou uprostřed, a pak krátký čtvrtý verš o čtyřech: sloka vydechne a usadí se. ABAB; poslední verš tvoří skoro samé přízvuky — „deep heart's core“.",
    },
  },
  {
    id: "paradise-lost",
    title: "Paradise Lost, I.1–16",
    author: "John Milton",
    year: 1667,
    lang: "en",
    excerpt: true,
    text: `Of Man's first disobedience, and the fruit
Of that forbidden tree whose mortal taste
Brought death into the World, and all our woe,
With loss of Eden, till one greater Man
Restore us, and regain the blissful seat,
Sing, Heavenly Muse, that, on the secret top
Of Oreb, or of Sinai, didst inspire
That shepherd who first taught the chosen seed
In the beginning how the heavens and earth
Rose out of Chaos: or, if Sion hill
Delight thee more, and Siloa's brook that flowed
Fast by the oracle of God, I thence
Invoke thy aid to my adventurous song,
That with no middle flight intends to soar
Above th' Aonian mount, while it pursues
Things unattempted yet in prose or rhyme.`,
    note: {
      en: "Blank verse: unrhymed iambic pentameter. The main verb, “Sing”, is held back until line 6, and the sentence runs sixteen lines without a full stop — the sense, as Milton said, “variously drawn out from one verse into another”.",
      fr: "Vers blanc : pentamètre iambique sans rime. Le verbe principal, « Sing », est retenu jusqu'au vers 6, et la phrase court seize vers sans point final — le sens, disait Milton, « variously drawn out from one verse into another ».",
      cs: "Blankvers: nerýmovaný jambický pentametr. Hlavní sloveso „Sing“ je zadrženo až do 6. verše a věta běží šestnáct veršů bez tečky — smysl je, jak řekl Milton, „variously drawn out from one verse into another“.",
    },
  },
  {
    id: "i-heard-a-fly-buzz",
    title: "I heard a fly buzz when I died",
    author: "Emily Dickinson",
    poet: "dickinson",
    year: 1896,
    lang: "en",
    text: `I heard a fly buzz when I died;
The stillness round my form
Was like the stillness in the air
Between the heaves of storm.

The eyes beside had wrung them dry,
And breaths were gathering sure
For that last onset, when the king
Be witnessed in his power.

I willed my keepsakes, signed away
What portion of me I
Could make assignable,—and then
There interposed a fly,

With blue, uncertain, stumbling buzz,
Between the light and me;
And then the windows failed, and then
I could not see to see.`,
    note: {
      en: "Hymn metre (8·6·8·6), rhymed only on the even lines, and loosely: form / storm, then the slant pair sure / power, before I / fly and me / see close exactly. This is the printed text of 1896, without the manuscript's dashes and capitals.",
      fr: "Mètre d'hymne (8·6·8·6), rimé aux seuls vers pairs, et librement : form / storm, puis la rime approximative sure / power, avant que I / fly et me / see ne ferment juste. C'est le texte imprimé en 1896, sans les tirets ni les majuscules du manuscrit.",
      cs: "Hymnický metr (8·6·8·6), rýmovaný jen v sudých verších, a volně: form / storm, pak nepřesná dvojice sure / power, než I / fly a me / see uzavřou přesně. Jde o tištěný text z roku 1896, bez pomlček a velkých písmen rukopisu.",
    },
  },
  // ─── Library expansion · Français ────────────────────────────────────────
  {
    id: "quand-vous-serez-bien-vieille",
    title: "Quand vous serez bien vieille",
    author: "Pierre de Ronsard",
    poet: "ronsard",
    year: 1578,
    lang: "fr",
    text: `Quand vous serez bien vieille, au soir à la chandelle,
Assise aupres du feu, devidant et filant,
Direz chantant mes vers, en vous esmerveillant,
Ronsard me celebroit du temps que j’estois belle.

Lors vous n’aurez servante oyant telle nouvelle,
Desja sous le labeur à demy sommeillant,
Qui au bruit de mon nom ne s’aille resveillant,
Benissant vostre nom de louange immortelle.

Je seray sous la terre et fantôme sans os
Par les ombres myrteux je prendray mon repos :
Vous serez au fouyer une vieille accroupie.

Regrettant mon amour et vostre fier desdain.
Vivez, si m’en croyez, n’attendez à demain :
Cueillez dés aujourd’huy les roses de la vie.`,
    note: {
      en: "A sonnet in alexandrines, ABBA ABBA CCD EED, and a carpe diem that argues from the future: you will be old, I will be dead, therefore “Cueillez dés aujourd'huy”. Sixteenth-century spelling (“estois”, “vostre”); Ronsard names himself in line 4.",
      fr: "Un sonnet en alexandrins, ABBA ABBA CCD EED, et un carpe diem qui raisonne depuis l'avenir : vous serez vieille, je serai mort, donc « Cueillez dés aujourd'huy ». Orthographe du XVIe siècle (« estois », « vostre ») ; Ronsard se nomme lui-même au vers 4.",
      cs: "Sonet v alexandrinech, ABBA ABBA CCD EED, a carpe diem, které argumentuje z budoucnosti: vy budete stará, já mrtvý, a proto „Cueillez dés aujourd'huy“. Pravopis 16. století („estois“, „vostre“); Ronsard se ve 4. verši sám jmenuje.",
    },
  },
  {
    id: "heureux-qui-comme-ulysse",
    title: "Heureux qui, comme Ulysse",
    author: "Joachim du Bellay",
    year: 1558,
    lang: "fr",
    text: `Heureux qui, comme Ulysse, a fait un beau voyage,
Ou comme cestui là qui conquit la toison,
Et puis est retourné, plein d’usage et raison,
Vivre entre ses parents le reste de son aage !

Quand reverray-je, helas, de mon petit village
Fumer la cheminee, et en quelle saison
Reverray-je le clos de ma pauvre maison,
Qui m’est une province, et beaucoup d’avantage ?

Plus me plaist le sejour qu’ont basty mes ayeux,
Que des palais Romains le front audacieux ;
Plus que le marbre dur me plaist l’ardoise fine,

Plus mon Loyre Gaulois, que le Tibre Latin,
Plus mon petit Lyré, que le mont Palatin,
Et plus que l’air marin la douceur Angevine.`,
    note: {
      en: "A sonnet in alexandrines (ABBA ABBA CCD EED). The tercets are one long comparison built on anaphora — “Plus… que…” five times — each line weighing home against Rome, down to the last soft word, “Angevine”.",
      fr: "Un sonnet en alexandrins (ABBA ABBA CCD EED). Les tercets ne sont qu'une longue comparaison bâtie sur l'anaphore — « Plus… que… » cinq fois —, chaque vers pesant le pays natal contre Rome, jusqu'au dernier mot, tout en douceur : « Angevine ».",
      cs: "Sonet v alexandrinech (ABBA ABBA CCD EED). Terceta jsou jediné dlouhé přirovnání postavené na anafoře — pětkrát „Plus… que…“ —, každý verš váží domov proti Římu až k poslednímu měkkému slovu „Angevine“.",
    },
  },
  {
    id: "je-vis-je-meurs",
    title: "Je vis, je meurs",
    author: "Louise Labé",
    year: 1555,
    lang: "fr",
    text: `Je vis, je meurs ; je me brûle et me noie ;
J’ai chaud extrême en endurant froidure ;
La vie m’est et trop molle et trop dure ;
J’ai grands ennuis entremeslés de joye.

Tout à un coup je ris et je larmoye,
Et en plaisir maint grief tourment j’endure ;
Mon bien s’en va, et à jamais il dure ;
Tout en un coup je sèche et je verdoye.

Ainsi Amour inconstamment me mène :
Et quand je pense avoir plus de douleur,
Sans y penser je me treuve hors de peine.

Puis quand je crois ma joye estre certaine,
Et estre au haut de mon désiré heur,
Il me remet en mon premier malheur.`,
    note: {
      en: "A sonnet in decasyllables (4 + 6) built on antithesis: every line of the quatrains holds two opposites (“je me brûle et me noie”). All the rhymes of the quatrains are feminine; the tercets (CDC CDD) give the cause — “Ainsi Amour”.",
      fr: "Un sonnet en décasyllabes (4 + 6) bâti sur l'antithèse : chaque vers des quatrains tient deux contraires (« je me brûle et me noie »). Toutes les rimes des quatrains sont féminines ; les tercets (CDC CDD) donnent la cause : « Ainsi Amour ».",
      cs: "Sonet v desetislabičných verších (4 + 6) postavený na antitezi: každý verš kvartet drží dva protiklady („je me brûle et me noie“). Všechny rýmy kvartet jsou ženské; terceta (CDC CDD) udávají příčinu — „Ainsi Amour“.",
    },
  },
  {
    id: "la-cigale-et-la-fourmi",
    title: "La Cigale et la Fourmi",
    author: "Jean de La Fontaine",
    year: 1668,
    lang: "fr",
    text: `La cigale, ayant chanté
Tout l’été,
Se trouva fort dépourvue
Quand la bise fut venue :
Pas un seul petit morceau
De mouche ou de vermisseau.
Elle alla crier famine
Chez la fourmi, sa voisine,
La priant de lui prêter
Quelque grain pour subsister
Jusqu’à la saison nouvelle.
Je vous paierai, lui dit-elle,
Avant l’oût, foi d’animal,
Intérêt et principal.
La fourmi n’est pas prêteuse :
C’est là son moindre défaut.
Que faisiez-vous au temps chaud ?
Dit-elle à cette emprunteuse. —
Nuit et jour à tout venant
Je chantais, ne vous déplaise. —
Vous chantiez, j’en suis fort aise !
Eh bien ! dansez maintenant.`,
    note: {
      en: "Seven-syllable lines in mixed rhymes, with one line cut to three syllables — “Tout l'été” — so the summer is over as soon as it is named. The moral is not stated; it is the ant's last rhyme, “dansez maintenant”.",
      fr: "Des heptasyllabes à rimes mêlées, avec un seul vers réduit à trois syllabes — « Tout l'été » : l'été est fini à peine nommé. La morale n'est pas dite ; c'est la dernière rime de la fourmi, « dansez maintenant ».",
      cs: "Sedmislabičné verše se smíšenými rýmy a jediný verš zkrácený na tři slabiky — „Tout l'été“ —, takže léto skončí, sotva je vysloveno. Poučení není řečeno; je jím poslední mravenčí rým, „dansez maintenant“.",
    },
  },
  {
    id: "les-djinns",
    title: "Les Djinns",
    author: "Victor Hugo",
    poet: "hugo",
    year: 1829,
    lang: "fr",
    excerpt: true,
    text: `Murs, ville,
Et port.
Asile
De mort,
Mer grise
Où brise
La brise,
Tout dort.

Dans la plaine
Naît un bruit.
C’est l’haleine
De la nuit.
Elle brame
Comme une âme
Qu’une flamme
Toujours suit !

La voix plus haute
Semble un grelot.
D’un nain qui saute
C’est le galop.
Il fuit, s’élance,
Puis en cadence
Sur un pied danse
Au bout d’un flot.

La rumeur approche.
L’écho la redit.
C’est comme la cloche
D’un couvent maudit ;
Comme un bruit de foule,
Qui tonne et qui roule,
Et tantôt s’écroule,
Et tantôt grandit.

Dieu ! la voix sépulcrale
Des Djinns !… Quel bruit ils font !
Fuyons sous la spirale
De l’escalier profond.
Déjà s’éteint ma lampe,
Et l’ombre de la rampe,
Qui le long du mur rampe,
Monte jusqu’au plafond.`,
    note: {
      en: "A crescendo in syllables: each eight-line stanza (ABABCCCB) lengthens the line by one — two, three, four, five, six — as the swarm approaches. The whole poem swells to ten syllables and shrinks back to two; these are its first five stanzas.",
      fr: "Un crescendo en syllabes : chaque huitain (ABABCCCB) allonge le vers d'une syllabe — deux, trois, quatre, cinq, six — à mesure que l'essaim approche. Le poème entier enfle jusqu'au décasyllabe puis retombe à deux syllabes ; voici ses cinq premières strophes.",
      cs: "Crescendo ve slabikách: každá osmiveršová sloka (ABABCCCB) prodlužuje verš o jednu slabiku — dvě, tři, čtyři, pět, šest —, jak se roj blíží. Celá báseň naroste do deseti slabik a zase klesne ke dvěma; zde je jejích prvních pět slok.",
    },
  },
  {
    id: "le-lac",
    title: "Le Lac",
    author: "Alphonse de Lamartine",
    year: 1820,
    lang: "fr",
    excerpt: true,
    text: `Ainsi, toujours poussés vers de nouveaux rivages,
Dans la nuit éternelle emporté sans retour,
Ne pourrons-nous jamais sur l’océan des âges
Jeter l’ancre un seul jour ?

Ô lac ! l’année à peine a fini sa carrière,
Et près des flots chéris qu’elle devait revoir,
Regarde ! je viens seul m’asseoir sur cette pierre
Où tu la vis s’asseoir !

Tu mugissais ainsi sous ces roches profondes ;
Ainsi tu te brisais sur leurs flancs déchirés ;
Ainsi le vent jetait l’écume de tes ondes
Sur ses pieds adorés.

Un soir, t’en souvient-il ? nous voguions en silence ;
On n’entendait au loin, sur l’onde et sous les cieux,
Que le bruit des rameurs qui frappaient en cadence
Tes flots harmonieux.`,
    note: {
      en: "Quatrains of three alexandrines and a six-syllable close (12·12·12·6), in crossed rhyme: the short line is where the voice gives out. The first stanza is a single question about time, anchored on its last word, “jour”.",
      fr: "Des quatrains de trois alexandrins et d'un hexasyllabe final (12·12·12·6), en rimes croisées : le vers court est l'endroit où la voix cède. La première strophe est une seule question sur le temps, ancrée sur son dernier mot, « jour ».",
      cs: "Čtyřverší ze tří alexandrinů a šestislabičného závěru (12·12·12·6) ve střídavém rýmu: krátký verš je místo, kde hlas povolí. První sloka je jediná otázka o čase, zakotvená na posledním slově „jour“.",
    },
  },
  {
    id: "harmonie-du-soir",
    title: "Harmonie du soir",
    author: "Charles Baudelaire",
    poet: "baudelaire",
    year: 1857,
    lang: "fr",
    text: `Voici venir les temps où vibrant sur sa tige
Chaque fleur s’évapore ainsi qu’un encensoir ;
Les sons et les parfums tournent dans l’air du soir ;
Valse mélancolique et langoureux vertige !

Chaque fleur s’évapore ainsi qu’un encensoir ;
Le violon frémit comme un cœur qu’on afflige ;
Valse mélancolique et langoureux vertige !
Le ciel est triste et beau comme un grand reposoir.

Le violon frémit comme un cœur qu’on afflige,
Un cœur tendre, qui hait le néant vaste et noir !
Le ciel est triste et beau comme un grand reposoir ;
Le soleil s’est noyé dans son sang qui se fige.

Un cœur tendre, qui hait le néant vaste et noir,
Du passé lumineux recueille tout vestige !
Le soleil s’est noyé dans son sang qui se fige……
Ton souvenir en moi luit comme un ostensoir !`,
    note: {
      en: "A pantoum on two rhymes only (-ige / -oir): lines 2 and 4 of each quatrain return as lines 1 and 3 of the next, so the poem turns like the waltz it names. Count the diérèse in “vi-o-lon”.",
      fr: "Un pantoum sur deux rimes seulement (-ige / -oir) : les vers 2 et 4 de chaque quatrain reviennent comme vers 1 et 3 du suivant, et le poème tourne comme la valse qu'il nomme. Comptez la diérèse de « vi-o-lon ».",
      cs: "Pantoum na pouhé dva rýmy (-ige / -oir): druhý a čtvrtý verš každého čtyřverší se vracejí jako první a třetí verš dalšího, takže báseň krouží jako valčík, o němž mluví. Započítejte dierezi ve „vi-o-lon“.",
    },
  },
  {
    id: "invitation-au-voyage",
    title: "L'Invitation au voyage",
    author: "Charles Baudelaire",
    poet: "baudelaire",
    year: 1855,
    lang: "fr",
    excerpt: true,
    text: `Mon enfant, ma sœur,
Songe à la douceur
D’aller là-bas vivre ensemble !
Aimer à loisir,
Aimer et mourir
Au pays qui te ressemble !
Les soleils mouillés
De ces ciels brouillés
Pour mon esprit ont les charmes
Si mystérieux
De tes traîtres yeux,
Brillant à travers leurs larmes.

Là, tout n’est qu’ordre et beauté,
Luxe, calme et volupté.`,
    note: {
      en: "Odd-numbered lines only: two of five syllables, then one of seven, four times over, and a refrain couplet of two sevens. The masculine pairs (sœur / douceur) rock, the feminine sevens (ensemble / ressemble) carry them off.",
      fr: "Rien que des vers impairs : deux pentasyllabes puis un heptasyllabe, quatre fois de suite, et un refrain de deux heptasyllabes. Les paires masculines (sœur / douceur) bercent, les heptasyllabes féminins (ensemble / ressemble) emportent.",
      cs: "Samé liché verše: dva pětislabičné a jeden sedmislabičný, čtyřikrát za sebou, a refrén ze dvou sedmislabičných. Mužské dvojice (sœur / douceur) kolébají, ženské sedmislabičné verše (ensemble / ressemble) odnášejí.",
    },
  },
  {
    id: "a-une-passante",
    title: "À une passante",
    author: "Charles Baudelaire",
    poet: "baudelaire",
    year: 1860,
    lang: "fr",
    text: `La rue assourdissante autour de moi hurlait.
Longue, mince, en grand deuil, douleur majestueuse,
Une femme passa, d’une main fastueuse
Soulevant, balançant le feston et l’ourlet ;

Agile et noble, avec sa jambe de statue.
Moi, je buvais, crispé comme un extravagant,
Dans son œil, ciel livide où germe l’ouragan,
La douceur qui fascine et le plaisir qui tue.

Un éclair… puis la nuit ! — Fugitive beauté
Dont le regard m’a fait soudainement renaître,
Ne te verrai-je plus que dans l’éternité ?

Ailleurs, bien loin d’ici ! trop tard ! jamais peut-être !
Car j’ignore où tu fuis, tu ne sais où je vais,
Ô toi que j’eusse aimée, ô toi qui le savais !`,
    note: {
      en: "A sonnet in alexandrines: the quatrains are one long look, and line 9 breaks it with a flash — “Un éclair… puis la nuit !”. The last line balances two hemistichs on “ô toi”; the whole love affair fits in one past conditional, “que j'eusse aimée”.",
      fr: "Un sonnet en alexandrins : les quatrains ne sont qu'un long regard, et le vers 9 le brise d'un éclair — « Un éclair… puis la nuit ! ». Le dernier vers équilibre deux hémistiches sur « ô toi » ; tout l'amour tient dans un conditionnel passé : « que j'eusse aimée ».",
      cs: "Sonet v alexandrinech: kvarteta jsou jediný dlouhý pohled a 9. verš jej přetne bleskem — „Un éclair… puis la nuit !“. Poslední verš vyvažuje dva půlverše na „ô toi“; celá láska se vejde do jednoho minulého kondicionálu, „que j'eusse aimée“.",
    },
  },
  {
    id: "spleen-lxxviii",
    title: "Spleen (« Quand le ciel bas et lourd… »)",
    author: "Charles Baudelaire",
    poet: "baudelaire",
    year: 1857,
    lang: "fr",
    text: `Quand le ciel bas et lourd pèse comme un couvercle
Sur l’esprit gémissant en proie aux longs ennuis,
Et que de l’horizon embrassant tout le cercle
Il nous verse un jour noir plus triste que les nuits ;

Quand la terre est changée en un cachot humide,
Où l’Espérance, comme une chauve-souris,
S’en va battant les murs de son aile timide
Et se cognant la tête à des plafonds pourris ;

Quand la pluie étalant ses immenses traînées
D’une vaste prison imite les barreaux,
Et qu’un peuple muet d’infâmes araignées
Vient tendre ses filets au fond de nos cerveaux,

Des cloches tout à coup sautent avec furie
Et lancent vers le ciel un affreux hurlement,
Ainsi que des esprits errants et sans patrie
Qui se mettent à geindre opiniâtrement.

— Et de longs corbillards, sans tambours ni musique,
Défilent lentement dans mon âme ; l’Espoir,
Vaincu, pleure, et l’Angoisse atroce, despotique,
Sur mon crâne incliné plante son drapeau noir.`,
    note: {
      en: "Five quatrains of alexandrines in crossed rhyme, and one sentence for the first sixteen lines: three “Quand” clauses pile up before the main verb arrives with the bells in line 13. The dash before the last stanza is the collapse.",
      fr: "Cinq quatrains d'alexandrins en rimes croisées, et une seule phrase pour les seize premiers vers : trois subordonnées en « Quand » s'entassent avant que le verbe principal n'arrive avec les cloches, au vers 13. Le tiret qui précède la dernière strophe est l'effondrement.",
      cs: "Pět čtyřverší alexandrinů ve střídavém rýmu a jediná věta na prvních šestnáct veršů: tři vedlejší věty s „Quand“ se vrší, než ve 13. verši dorazí se zvony hlavní sloveso. Pomlčka před poslední slokou je zhroucení.",
    },
  },
  {
    id: "il-pleure-dans-mon-coeur",
    title: "Il pleure dans mon cœur",
    author: "Paul Verlaine",
    poet: "verlaine",
    year: 1874,
    lang: "fr",
    text: `Il pleure dans mon cœur
Comme il pleut sur la ville,
Quelle est cette langueur
Qui pénètre mon cœur ?

Ô bruit doux de la pluie
Par terre et sur les toits !
Pour un cœur qui s’ennuie
Ô le chant de la pluie !

Il pleure sans raison
Dans ce cœur qui s’écœure.
Quoi ! nulle trahison ?
Ce deuil est sans raison.

C’est bien la pire peine
De ne savoir pourquoi,
Sans amour et sans haine,
Mon cœur a tant de peine !`,
    note: {
      en: "Hexasyllables in quatrains rhymed ABAA: the first line's end-word comes back to close the stanza (cœur… cœur, pluie… pluie), and one line in each stanza rhymes with nothing. The impersonal “Il pleure”, modelled on “il pleut”, is the whole idea.",
      fr: "Des hexasyllabes en quatrains rimés ABAA : le mot final du premier vers revient clore la strophe (cœur… cœur, pluie… pluie), et un vers par strophe ne rime avec rien. L'impersonnel « Il pleure », calqué sur « il pleut », est toute l'idée.",
      cs: "Šestislabičné verše ve čtyřverších ABAA: koncové slovo prvního verše se vrací a sloku uzavírá (cœur… cœur, pluie… pluie) a jeden verš v každé sloce se nerýmuje s ničím. Neosobní „Il pleure“, utvořené podle „il pleut“, je celá myšlenka.",
    },
  },
  {
    id: "mon-reve-familier",
    title: "Mon rêve familier",
    author: "Paul Verlaine",
    poet: "verlaine",
    year: 1866,
    lang: "fr",
    text: `Je fais souvent ce rêve étrange et pénétrant
D’une femme inconnue, et que j’aime, et qui m’aime,
Et qui n’est, chaque fois, ni tout à fait la même
Ni tout à fait une autre, et m’aime et me comprend.

Car elle me comprend, et mon cœur, transparent
Pour elle seule, hélas ! cesse d’être un problème
Pour elle seule, et les moiteurs de mon front blême,
Elle seule les sait rafraîchir, en pleurant.

Est-elle brune, blonde ou rousse ? — Je l’ignore.
Son nom ? Je me souviens qu’il est doux et sonore
Comme ceux des aimés que la Vie exila.

Son regard est pareil au regard des statues,
Et, pour sa voix, lointaine, et calme, et grave, elle a
L’inflexion des voix chères qui se sont tues.`,
    note: {
      en: "A sonnet in alexandrines that blurs its own edges: “et” returns eleven times, and line 13 runs over on “elle a / L'inflexion”. Count the diérèse in “in-fle-xi-on” — the voice lingers there before it falls silent.",
      fr: "Un sonnet en alexandrins qui estompe ses propres contours : « et » revient onze fois, et le vers 13 enjambe sur « elle a / L'inflexion ». Comptez la diérèse de « in-fle-xi-on » : la voix s'y attarde avant de se taire.",
      cs: "Sonet v alexandrinech, který rozmazává vlastní obrysy: „et“ se vrací jedenáctkrát a 13. verš přesahuje slovy „elle a / L'inflexion“. Započítejte dierezi v „in-fle-xi-on“ — hlas se tam zdrží, než utichne.",
    },
  },
  {
    id: "art-poetique",
    title: "Art poétique",
    author: "Paul Verlaine",
    poet: "verlaine",
    year: 1882,
    lang: "fr",
    excerpt: true,
    text: `De la musique avant toute chose,
Et pour cela préfère l’Impair
Plus vague et plus soluble dans l’air,
Sans rien en lui qui pèse ou qui pose.

Il faut aussi que tu n’ailles point
Choisir tes mots sans quelque méprise :
Rien de plus cher que la chanson grise
Où l’Indécis au Précis se joint.

C’est des beaux yeux derrière des voiles,
C’est le grand jour tremblant de midi,
C’est, par un ciel d’automne attiédi,
Le bleu fouillis des claires étoiles !

Car nous voulons la Nuance encor,
Pas la Couleur, rien que la nuance !
Oh ! la nuance seule fiance
Le rêve au rêve et la flûte au cor !

Fuis du plus loin la Pointe assassine,
L’Esprit cruel et le Rire impur,
Qui font pleurer les yeux de l’Azur,
Et tout cet ail de basse cuisine !`,
    note: {
      en: "Nine syllables to the line — the “Impair” the poem recommends, practised as it is preached — in quatrains of enclosed rhyme (ABBA). With no fixed caesura the line floats: “Plus vague et plus soluble dans l'air”.",
      fr: "Neuf syllabes par vers — l'« Impair » que le poème recommande, pratiqué en même temps que prêché — en quatrains à rimes embrassées (ABBA). Sans césure fixe, le vers flotte : « Plus vague et plus soluble dans l'air ».",
      cs: "Devět slabik na verš — onen „Impair“, který báseň doporučuje a zároveň sama předvádí — ve čtyřverších s obkročným rýmem (ABBA). Bez pevné césury se verš vznáší: „Plus vague et plus soluble dans l'air“.",
    },
  },
  {
    id: "voyelles",
    title: "Voyelles",
    author: "Arthur Rimbaud",
    poet: "rimbaud",
    year: 1883,
    lang: "fr",
    text: `A noir, E blanc, I rouge, U vert, O bleu, voyelles,
Je dirai quelque jour vos naissances latentes.
A, noir corset velu des mouches éclatantes
Qui bombillent autour des puanteurs cruelles,

Golfe d’ombre ; E, candeur des vapeurs et des tentes,
Lance des glaciers fiers, rois blancs, frissons d’ombelles ;
I, pourpres, sang craché, rire des lèvres belles
Dans la colère ou les ivresses pénitentes ;

U, cycles, vibrements divins des mers virides,
Paix des pâtis semés d’animaux, paix des rides
Que l’alchimie imprime aux grands fronts studieux ;

O, suprême Clairon plein des strideurs étranges,
Silences traversés des Mondes et des Anges :
— O l’Oméga, rayon violet de Ses Yeux !`,
    note: {
      en: "A sonnet in alexandrines with feminine rhymes throughout the quatrains (ABBA BAAB) and one masculine pair held for the tercets (studieux / Yeux). Each vowel opens a list of appositions; note the diérèses “stu-di-eux” and “vi-o-let”.",
      fr: "Un sonnet en alexandrins aux rimes toutes féminines dans les quatrains (ABBA BAAB), avec une seule paire masculine, gardée pour les tercets (studieux / Yeux). Chaque voyelle ouvre une liste d'appositions ; notez les diérèses « stu-di-eux » et « vi-o-let ».",
      cs: "Sonet v alexandrinech se samými ženskými rýmy v kvartetech (ABBA BAAB) a jedinou mužskou dvojicí, schovanou pro terceta (studieux / Yeux). Každá samohláska otevírá výčet přístavků; všimněte si dierezí „stu-di-eux“ a „vi-o-let“.",
    },
  },
  {
    id: "ma-boheme",
    title: "Ma Bohème",
    author: "Arthur Rimbaud",
    poet: "rimbaud",
    year: 1889,
    lang: "fr",
    text: `Je m’en allais, les poings dans mes poches crevées ;
Mon paletot aussi devenait idéal ;
J’allais sous le ciel, Muse ! et j’étais ton féal ;
Oh ! là là ! que d’amours splendides j’ai rêvées !

Mon unique culotte avait un large trou.
— Petit Poucet rêveur, j’égrenais dans ma course
Des rimes. Mon auberge était à la Grande-Ourse ;
— Mes étoiles au ciel avaient un doux frou-frou.

Et je les écoutais, assis au bord des routes,
Ces bons soirs de septembre où je sentais des gouttes
De rosée à mon front, comme un vin de vigueur ;

Où, rimant au milieu des ombres fantastiques,
Comme des lyres, je tirais les élastiques
De mes souliers blessés, un pied près de mon cœur !`,
    note: {
      en: "A sonnet in alexandrines (ABBA CDDC EEF GGF) that keeps tripping its own metre: “Des rimes.” is thrown over the line-end as a rejet, and the caesura of line 13 falls on an unstressed “je”. The last image turns boot elastics into lyre strings.",
      fr: "Un sonnet en alexandrins (ABBA CDDC EEF GGF) qui ne cesse de faire trébucher son mètre : « Des rimes. » est jeté par-dessus la fin du vers en rejet, et la césure du vers 13 tombe sur un « je » atone. La dernière image fait des élastiques de ses souliers les cordes d'une lyre.",
      cs: "Sonet v alexandrinech (ABBA CDDC EEF GGF), který vlastnímu metru neustále podráží nohy: „Des rimes.“ je přehozeno přes konec verše jako přesah a césura 13. verše padá na nepřízvučné „je“. Poslední obraz dělá z gum u bot struny lyry.",
    },
  },
  {
    id: "sensation",
    title: "Sensation",
    author: "Arthur Rimbaud",
    poet: "rimbaud",
    year: 1889,
    lang: "fr",
    text: `Par les soirs bleus d’été, j’irai dans les sentiers,
Picoté par les blés, fouler l’herbe menue :
Rêveur, j’en sentirai la fraîcheur à mes pieds.
Je laisserai le vent baigner ma tête nue !

Je ne parlerai pas, je ne penserai rien :
Mais l’amour infini me montera dans l’âme,
Et j’irai loin, bien loin, comme un bohémien
Par la Nature, — heureux comme avec une femme.`,
    note: {
      en: "Two quatrains of alexandrines in crossed rhyme, all in the future tense: “j'irai… je ne parlerai pas… je ne penserai rien”. “bo-hé-mi-en” takes a diérèse to make its four syllables; the dash before “heureux” is the only halt the walker allows himself.",
      fr: "Deux quatrains d'alexandrins en rimes croisées, tout au futur : « j'irai… je ne parlerai pas… je ne penserai rien ». « bo-hé-mi-en » prend la diérèse pour faire ses quatre syllabes ; le tiret devant « heureux » est la seule halte que le marcheur s'accorde.",
      cs: "Dvě čtyřverší alexandrinů ve střídavém rýmu, celá v budoucím čase: „j'irai… je ne parlerai pas… je ne penserai rien“. „bo-hé-mi-en“ potřebuje dierezi, aby mělo své čtyři slabiky; pomlčka před „heureux“ je jediná zastávka, kterou si chodec dovolí.",
    },
  },
  {
    id: "brise-marine",
    title: "Brise marine",
    author: "Stéphane Mallarmé",
    poet: "mallarme",
    year: 1866,
    lang: "fr",
    text: `La chair est triste, hélas ! et j’ai lu tous les livres.
Fuir ! là-bas fuir ! Je sens que des oiseaux sont ivres
D’être parmi l’écume inconnue et les cieux !
Rien, ni les vieux jardins reflétés par les yeux
Ne retiendra ce cœur qui dans la mer se trempe
Ô nuits ! ni la clarté déserte de ma lampe
Sur le vide papier que la blancheur défend
Et ni la jeune femme allaitant son enfant.
Je partirai ! Steamer balançant ta mâture,
Lève l’ancre pour une exotique nature !
Un Ennui, désolé par les cruels espoirs,
Croit encore à l’adieu suprême des mouchoirs !
Et, peut-être, les mâts, invitant les orages
Sont-ils de ceux qu’un vent penche sur les naufrages
Perdus, sans mâts, sans mâts, ni fertiles îlots…
Mais, ô mon cœur, entends le chant des matelots !`,
    note: {
      en: "Sixteen alexandrines in couplets (rimes plates), alternating feminine and masculine pairs. Exclamations break the first hemistichs — “Fuir ! là-bas fuir !” — and the repeated “sans mâts, sans mâts” is a shipwreck inside the line, before the last one turns on “Mais”.",
      fr: "Seize alexandrins à rimes plates, alternant paires féminines et masculines. Les exclamations brisent les premiers hémistiches — « Fuir ! là-bas fuir ! » — et la répétition « sans mâts, sans mâts » est un naufrage à l'intérieur du vers, avant que le dernier ne tourne sur « Mais ».",
      cs: "Šestnáct alexandrinů ve sdružených rýmech, střídavě ženské a mužské dvojice. Zvolání lámou první půlverše — „Fuir ! là-bas fuir !“ — a opakované „sans mâts, sans mâts“ je ztroskotání uvnitř verše, než se ten poslední obrátí na slově „Mais“.",
    },
  },
  {
    id: "le-pont-mirabeau",
    title: "Le Pont Mirabeau",
    author: "Guillaume Apollinaire",
    poet: "apollinaire",
    year: 1912,
    lang: "fr",
    text: `Sous le pont Mirabeau coule la Seine
Et nos amours
Faut-il qu’il m’en souvienne
La joie venait toujours après la peine

Vienne la nuit sonne l’heure
Les jours s’en vont je demeure

Les mains dans les mains restons face à face
Tandis que sous
Le pont de nos bras passe
Des éternels regards l’onde si lasse

Vienne la nuit sonne l’heure
Les jours s’en vont je demeure

L’amour s’en va comme cette eau courante
L’amour s’en va
Comme la vie est lente
Et comme l’Espérance est violente

Vienne la nuit sonne l’heure
Les jours s’en vont je demeure

Passent les jours et passent les semaines
Ni temps passé
Ni les amours reviennent
Sous le pont Mirabeau coule la Seine

Vienne la nuit sonne l’heure
Les jours s’en vont je demeure`,
    note: {
      en: "Stanzas of 10·4·6·10 syllables — a decasyllable broken in two in the middle — on a single feminine rhyme, and a refrain of two sevens. No punctuation at all: the lines flow into each other like the water, and the first line returns to close the last stanza.",
      fr: "Des strophes de 10·4·6·10 syllabes — un décasyllabe coupé en deux au milieu — sur une seule rime féminine, et un refrain de deux heptasyllabes. Aucune ponctuation : les vers coulent l'un dans l'autre comme l'eau, et le premier vers revient clore la dernière strophe.",
      cs: "Sloky o 10·4·6·10 slabikách — uprostřed desetislabičný verš rozlomený vedví — na jediný ženský rým, a refrén ze dvou sedmislabičných veršů. Žádná interpunkce: verše plynou jeden do druhého jako voda a první verš se vrací, aby uzavřel poslední sloku.",
    },
  },
  {
    id: "les-conquerants",
    title: "Les Conquérants",
    author: "José-Maria de Heredia",
    year: 1869,
    lang: "fr",
    text: `Comme un vol de gerfauts hors du charnier natal,
Fatigués de porter leurs misères hautaines,
De Palos de Moguer, routiers et capitaines
Partaient, ivres d’un rêve héroïque et brutal.

Ils allaient conquérir le fabuleux métal
Que Cipango mûrit dans ses mines lointaines,
Et les vents alizés inclinaient leurs antennes
Aux bords mystérieux du monde Occidental.

Chaque soir, espérant des lendemains épiques,
L’azur phosphorescent de la mer des Tropiques
Enchantait leur sommeil d’un mirage doré ;

Ou penchés à l’avant des blanches caravelles,
Ils regardaient monter en un ciel ignoré
Du fond de l’Océan des étoiles nouvelles.`,
    note: {
      en: "A Parnassian sonnet in alexandrines (ABBA ABBA CCD EDE), every caesura in place. It ends not on a moral but on an image, rising with the enjambment of the last two lines: “monter en un ciel ignoré / … des étoiles nouvelles”.",
      fr: "Un sonnet parnassien en alexandrins (ABBA ABBA CCD EDE), chaque césure à sa place. Il ne s'achève pas sur une morale mais sur une image, qui monte avec l'enjambement des deux derniers vers : « monter en un ciel ignoré / … des étoiles nouvelles ».",
      cs: "Parnasistní sonet v alexandrinech (ABBA ABBA CCD EDE), každá césura na svém místě. Nekončí poučením, ale obrazem, který stoupá s přesahem posledních dvou veršů: „monter en un ciel ignoré / … des étoiles nouvelles“.",
    },
  },
  {
    id: "les-roses-de-saadi",
    title: "Les Roses de Saadi",
    author: "Marceline Desbordes-Valmore",
    year: 1860,
    lang: "fr",
    text: `J’ai voulu, ce matin, te rapporter des roses ;
Mais j’en avais tant pris dans mes ceintures closes
Que les nœuds trop serrés n’ont pu les contenir.

Les nœuds ont éclaté. Les roses envolées
Dans le vent, à la mer s’en sont toutes allées.
Elles ont suivi l’eau pour ne plus revenir.

La vague en a paru rouge et comme enflammée :
Ce soir ma robe encore en est toute embaumée…
Respires-en sur moi l’odorant souvenir.`,
    note: {
      en: "Three tercets of alexandrines, AAB CCB DDB: two feminine lines, then a masculine third whose rhyme (contenir / revenir / souvenir) ties the three stanzas together. The last word, “souvenir”, is both the rhyme and the subject.",
      fr: "Trois tercets d'alexandrins, AAB CCB DDB : deux vers féminins, puis un troisième, masculin, dont la rime (contenir / revenir / souvenir) noue les trois strophes. Le dernier mot, « souvenir », est à la fois la rime et le sujet.",
      cs: "Tři trojverší alexandrinů, AAB CCB DDB: dva ženské verše a pak třetí, mužský, jehož rým (contenir / revenir / souvenir) svazuje všechny tři sloky. Poslední slovo „souvenir“ je zároveň rýmem i tématem.",
    },
  },
  {
    id: "ballade-des-dames-du-temps-jadis",
    title: "Ballade des dames du temps jadis",
    author: "François Villon",
    poet: "villon",
    year: 1461,
    lang: "fr",
    text: `Dictes-moy où, n’en quel pays,
Est Flora, la belle Romaine ;
Archipiada, ne Thaïs,
Qui fut sa cousine germaine ;
Echo, parlant quand bruyt on maine
Dessus rivière ou sus estan,
Qui beauté eut trop plus qu’humaine ?
Mais où sont les neiges d’antan !

Où est la très sage Heloïs,
Pour qui fut chastré et puis moyne
Pierre Esbaillart à Sainct-Denys ?
Pour son amour eut cest essoyne.
Semblablement, où est la royne
Qui commanda que Buridan
Fust jetté en ung sac en Seine ?
Mais où sont les neiges d’antan !

La royne Blanche comme ung lys,
Qui chantoit à voix de sereine ;
Berthe au grand pied, Bietris, Allys ;
Harembourges, qui tint le Mayne,
Et Jehanne, la bonne Lorraine,
Qu’Anglois bruslèrent à Rouen ;
Où sont-ilz, Vierge souveraine ?…
Mais où sont les neiges d’antan !

Prince, n’enquerez de sepmaine
Où elles sont, ne de cest an,
Qu’à ce refrain ne vous remaine :
Mais où sont les neiges d’antan !`,
    note: {
      en: "A ballade: three eight-line stanzas of octosyllables on the same three rhymes (ABABBCBC), each closing on the refrain, then a four-line envoi (BCBC) addressed to the “Prince”. Fifteenth-century spelling; “antan” simply means last year.",
      fr: "Une ballade : trois huitains d'octosyllabes sur les trois mêmes rimes (ABABBCBC), chacun fermé par le refrain, puis un envoi de quatre vers (BCBC) adressé au « Prince ». Orthographe du XVe siècle ; « antan » veut simplement dire l'an passé.",
      cs: "Balada: tři osmiveršové sloky osmislabičných veršů na tytéž tři rýmy (ABABBCBC), každá uzavřená refrénem, a pak čtyřveršové poslání (BCBC) určené „Princi“. Pravopis 15. století; „antan“ znamená prostě loňský rok.",
    },
  },
  {
    id: "le-temps-a-laissie-son-manteau",
    title: "Le temps a laissié son manteau",
    author: "Charles d'Orléans",
    year: 1450,
    lang: "fr",
    text: `Le temps a laissié son manteau
De vent, de froidure et de pluye,
Et s’est vestu de brouderie,
De soleil luyant, cler et beau.
Il n’y a beste, ne oyseau,
Qu’en son jargon ne chante ou crie :
Le temps a laissié son manteau
De vent, de froidure et de pluye.
Riviere, fontaine et ruisseau
Portent, en livrée jolie,
Gouttes d’argent d’orfavrerie,
Chascun s’abille de nouveau :
Le temps a laissié son manteau.`,
    note: {
      en: "A rondel: thirteen octosyllables on two rhymes, the first two lines returning in the middle and the first alone at the end (ABba abAB abbaA). Fifteenth-century spelling — “laissié”, “pluye”, “cler”.",
      fr: "Un rondel : treize octosyllabes sur deux rimes, les deux premiers vers revenant au milieu et le premier seul à la fin (ABba abAB abbaA). Orthographe du XVe siècle : « laissié », « pluye », « cler ».",
      cs: "Rondel: třináct osmislabičných veršů na dva rýmy, první dva verše se vracejí uprostřed a první sám na konci (ABba abAB abbaA). Pravopis 15. století — „laissié“, „pluye“, „cler“.",
    },
  },
  {
    id: "fantaisie",
    title: "Fantaisie",
    author: "Gérard de Nerval",
    year: 1832,
    lang: "fr",
    text: `Il est un air pour qui je donnerais
Tout Rossini, tout Mozart et tout Weber ;
Un air très-vieux, languissant et funèbre,
Qui pour moi seul a des charmes secrets.

Or, chaque fois que je viens à l’entendre,
De deux cents ans mon âme rajeunit :
C’est sous Louis treize… et je crois voir s’étendre
Un coteau vert que le couchant jaunit,

Puis un château de brique à coins de pierre,
Aux vitraux teints de rougeâtres couleurs,
Ceint de grands parcs, avec une rivière
Baignant ses pieds, qui coule entre des fleurs.

Puis une dame, à sa haute fenêtre,
Blonde aux yeux noirs, en ses habits anciens…
Que, dans une autre existence peut-être,
J’ai déjà vue ! — et dont je me souviens !`,
    note: {
      en: "Decasyllables (4 + 6), not alexandrines: one quatrain of enclosed rhyme, then three of crossed. “Weber” is said the old French way, “Wèbre”, to rhyme with “funèbre”; the poem turns on “Or” at line 5 and ends on a memory from another life.",
      fr: "Des décasyllabes (4 + 6), et non des alexandrins : un quatrain à rimes embrassées, puis trois à rimes croisées. « Weber » se dit à l'ancienne, « Wèbre », pour rimer avec « funèbre » ; le poème bascule sur « Or » au vers 5 et s'achève sur un souvenir d'une autre vie.",
      cs: "Desetislabičné verše (4 + 6), ne alexandriny: jedno čtyřverší s obkročným rýmem a pak tři se střídavým. „Weber“ se čte po starofrancouzsku „Wèbre“, aby se rýmoval s „funèbre“; báseň se láme na „Or“ v 5. verši a končí vzpomínkou z jiného života.",
    },
  },
  // ─── Library expansion · Čeština ─────────────────────────────────────────
  {
    id: "kytice",
    title: "Kytice",
    author: "Karel Jaromír Erben",
    poet: "erben",
    year: 1853,
    lang: "cs",
    text: `Zemřela matka a do hrobu dána,
siroty po ní zůstaly;
i přicházely každičkého rána
a matičku svou hledaly.

I zželelo se matce milých dítek;
duše její se vrátila
a vtělila se v drobnolistý kvítek,
jímž mohylu svou pokryla.

Poznaly dítky matičku po dechu,
poznaly ji a plesaly;
a prostý kvítek, v něm majíc útěchu,
mateřídouškou nazvaly.

Mateřídouško vlasti naší milé,
vy prosté naše pověsti,
natrhal jsem tě na dávné mohyle -
komu mám tebe přinésti?

Ve skrovnou já tě kytici zavážu,
ozdobně stužkou ovinu;
do širých zemí cestu ti ukážu,
kde příbuznou máš rodinu.

Snad že se najde dcera mateřina,
jíž mile dech tvůj zavoní;
snad že i najdeš některého syna,
jenž k tobě srdce nakloní!`,
    note: {
      en: "Dactylic quatrains alternating eleven and eight syllables in crossed rhyme: four falling beats, then three. The first three stanzas tell the legend; the fourth turns to address the flower — “Mateřídouško” — and makes it a figure for the book.",
      fr: "Des quatrains dactyliques alternant onze et huit syllabes en rimes croisées : quatre temps forts descendants, puis trois. Les trois premières strophes racontent la légende ; la quatrième se tourne vers la fleur — « Mateřídouško » — et en fait l'image du livre.",
      cs: "Daktylská čtyřverší, v nichž se střídá jedenáct a osm slabik ve střídavém rýmu: čtyři sestupné doby, pak tři. První tři sloky vyprávějí pověst; čtvrtá se obrací ke květu — „Mateřídouško“ — a dělá z něj obraz celé knihy.",
    },
  },
  {
    id: "polednice",
    title: "Polednice",
    author: "Karel Jaromír Erben",
    poet: "erben",
    year: 1853,
    lang: "cs",
    text: `U lavice dítě stálo,
z plna hrdla křičelo.
„Bodejž jsi jen trochu málo,
ty cikáně, mlčelo.

Poledne v tom okamžení,
táta přijde z roboty:
a mně hasne u vaření
pro tebe, ty zlobo, ty!

Mlč, hle husar a kočárek —
hrej si — tu máš kohouta!“ —
Než kohout, vůz i husárek
bouch, bác! letí do kouta.

A zas do hrozného křiku —
„I bodejž tě sršeň sám — !
Že na tebe, nezvedníku,
polednici zavolám!

Pojď si proň, ty polednice,
pojď, vem si ho, zlostníka!“
A hle, tu kdos u světnice
dvéře zlehka odmyká.

Malá, hnědá, tváři divé
pod plachetkou osoba;
o berličce, hnáty křivé,
hlas — vichřice podoba!

„Dej sem dítě!“ — „Kriste Pane,
odpusť hříchy hříšníci!“
Div že smrt ji neovane,
ejhle tuť — polednici!

Ke stolu se plíží tiše
polednice jako stín:
matka hrůzou sotva dýše,
dítě chopíc na svůj klín.

A vinouc je, zpět pohlíží —
běda, běda dítěti!
Polednice blíž se plíží,
blíž — a již je v zápětí.

Již vztahuje po něm ruku —
matka tisknouc ramena:
„Pro Kristovu drahou muku!“ —
klesá smyslů zbavena.

Tu slyš: jedna — druhá — třetí —
poledne zvon udeří;
klika cvakla, dvéře letí —
táta vchází do dveří.

Ve mdlobách tu matka leží,
k ňadrám dítě přimknuté;
matku vzkřísil ještě stěží,
avšak dítě — zalknuté.`,
    note: {
      en: "Trochaic tetrameter in crossed rhyme (ABAB), eight syllables answered by a catalectic seven. The noon bell counts the climax aloud — “jedna — druhá — třetí” — and the last word, “zalknuté”, is held back by a dash.",
      fr: "Tétramètre trochaïque en rimes croisées (ABAB) : huit syllabes auxquelles répond un vers catalectique de sept. La cloche de midi compte le dénouement à voix haute — « jedna — druhá — třetí » — et le dernier mot, « zalknuté », est retenu par un tiret.",
      cs: "Čtyřstopý trochej ve střídavém rýmu (ABAB): na osm slabik odpovídá katalektický verš o sedmi. Polední zvon odpočítává vyvrcholení nahlas — „jedna — druhá — třetí“ — a poslední slovo „zalknuté“ zadrží pomlčka.",
    },
  },
  {
    id: "vodnik",
    title: "Vodník",
    author: "Karel Jaromír Erben",
    poet: "erben",
    year: 1853,
    lang: "cs",
    excerpt: true,
    text: `Na topole nad jezerem
seděl vodník podvečerem:
„Sviť, měsíčku, sviť,
ať mi šije niť.

Šiju, šiju si botičky
do sucha i do vodičky:
sviť, měsíčku, sviť,
ať mi šije niť.

Dnes je čtvrtek, zejtra pátek —
šiju, šiju si kabátek:
sviť, měsíčku, sviť,
ať mi šije niť.

Zelené šaty, botky rudé,
zejtra moje svatba bude:
sviť, měsíčku, sviť,
ať mi šije niť.“`,
    note: {
      en: "A song metre: two trochaic lines of eight syllables in couplet rhyme, then a refrain of two five-syllable lines that never changes — “Sviť, měsíčku, sviť, / ať mi šije niť.” The sewing rhythm is the spell; the repeated “šiju, šiju” is the needle.",
      fr: "Un mètre de chanson : deux vers trochaïques de huit syllabes à rimes plates, puis un refrain de deux vers de cinq syllabes qui ne change jamais — « Sviť, měsíčku, sviť, / ať mi šije niť. » Le rythme de la couture est le sortilège ; le « šiju, šiju » répété est l'aiguille.",
      cs: "Písňové metrum: dva trochejské osmislabičné verše se sdruženým rýmem a pak refrén ze dvou pětislabičných veršů, který se nikdy nemění — „Sviť, měsíčku, sviť, / ať mi šije niť.“ Rytmus šití je zaklínadlo; opakované „šiju, šiju“ je jehla.",
    },
  },
  {
    id: "maj-zaver",
    title: "Máj (závěr)",
    author: "Karel Hynek Mácha",
    poet: "macha",
    year: 1836,
    lang: "cs",
    excerpt: true,
    text: `Vidíš-li poutníka, an dlouhou lučinou
spěchá ku cíli, než červánky pohynou?
Tohoto poutníka již zrak neuzří tvůj,
jak zajde za onou v obzoru skalinou,
nikdy — ach nikdy! To budoucí život můj.
Kdo srdci takému utěchy jaké dá?
Bez konce láska je! — Zklamánať láska má!

Je pozdní večer — první máj —
večerní máj — je lásky čas;
hrdliččin zve ku lásce hlas:
„Hynku! Viléme!! Jarmilo!!!“`,
    note: {
      en: "The close of canto 4: seven iambic lines of twelve syllables with a break after the sixth, then the poem's opening returns in iambic tetrameter, moved into the present tense — “Byl” has become “Je”. The last line names the poet beside his two dead: “Hynku! Viléme!! Jarmilo!!!”",
      fr: "La fin du chant IV : sept vers iambiques de douze syllabes, coupés après la sixième, puis l'ouverture du poème revient en tétramètre iambique, passée au présent — « Byl » est devenu « Je ». Le dernier vers nomme le poète à côté de ses deux morts : « Hynku! Viléme!! Jarmilo!!! »",
      cs: "Závěr 4. zpěvu: sedm jambických dvanáctislabičných veršů s předělem po šesté slabice a pak se vrací začátek básně ve čtyřstopém jambu, převedený do přítomného času — z „Byl“ se stalo „Je“. Poslední verš jmenuje básníka vedle jeho dvou mrtvých: „Hynku! Viléme!! Jarmilo!!!“",
    },
  },
  {
    id: "jak-lvove-bijem-o-mrize",
    title: "Jak lvové bijem o mříže",
    author: "Jan Neruda",
    poet: "neruda-jan",
    year: 1878,
    lang: "cs",
    text: `Jak lvové bijem o mříže,
jak lvové v kleci jatí,
my bychom vzhůru k nebesům,
a jsme zde Zemí spjatí.

Nám zdá se, z hvězd že vane hlas:
„Nuž pojďte, páni, blíže,
jen trochu blíže, hrdobci,
jimž hrouda nohy víže!“

My přijdem! Odpusť, matičko,
již jsi nám, Země, malá,
my blesk k myšlénkám spřaháme
a noha parou cválá.

My přijdem! Duch náš roste v výš
a tepny touhou bijí,
zimniční touhou po světech
div srdce nerozbijí!

My přijdem blíž, my přijdem blíž,
my světů dožijeme,
my bijem o mříž, ducha lvi,
a my ji rozbijeme!`,
    note: {
      en: "Iambic quatrains of eight and seven syllables, rhymed on the even lines only; almost every line opens on a monosyllable (“Jak”, “my”, “a”) so the Czech iamb can rise. The anaphora “My přijdem!” builds to the last stanza, where bars and rhyme break together: “rozbijeme!”",
      fr: "Des quatrains iambiques de huit et sept syllabes, rimés aux seuls vers pairs ; presque chaque vers s'ouvre sur un monosyllabe (« Jak », « my », « a ») pour que l'iambe tchèque puisse monter. L'anaphore « My přijdem! » mène à la dernière strophe, où les barreaux cèdent avec la rime : « rozbijeme! »",
      cs: "Jambická čtyřverší o osmi a sedmi slabikách, rýmovaná jen v sudých verších; téměř každý verš začíná jednoslabičným slovem („Jak“, „my“, „a“), aby český jamb mohl stoupat. Anafora „My přijdem!“ směřuje k poslední sloce, kde mříže povolí zároveň s rýmem: „rozbijeme!“",
    },
  },
  {
    id: "sedely-zaby-v-kaluzi",
    title: "Seděly žáby v kaluži",
    author: "Jan Neruda",
    poet: "neruda-jan",
    year: 1878,
    lang: "cs",
    excerpt: true,
    text: `Seděly žáby v kaluži,
hleděly vzhůru k nebi,
starý jim žabák učený
odvíral tvrdé lebi.

Vysvětloval jim oblohu,
líčil ty světlé drtky,
mluvil o pánech hvězdářích
zove je „Světa krtky“.

Pravil, že jejich hvězdný zkum
zvláštní je mírou veden,
dvacet že milionů mil
teprv jim loket jeden.

Tedy že, řekněm pro příklad
- věříme-li v ty krtky -,
k Neptunu třicet loket je,
k Venuši jen tři čtvrtky.

Rozmluvil se pak o Slunci
- žáby jsou divem němy -,
ze Slunce že by nastrouhal
na tři sta tisíc Zemí.`,
    note: {
      en: "The 8·7 quatrain of the Cosmic Songs, here in a falling rhythm: every line starts on a stressed syllable, a dactyl and then trochees (“Seděly žáby v kaluži”), and only the even lines rhyme. The comedy is in the rhymes — “drtky / krtky / čtvrtky”; this excerpt stops before the frogs ask their question.",
      fr: "Le quatrain 8·7 des Chants cosmiques, ici en rythme descendant : chaque vers attaque sur une syllabe accentuée, un dactyle puis des trochées (« Seděly žáby v kaluži »), et seuls les vers pairs riment. Le comique est dans les rimes — « drtky / krtky / čtvrtky » ; l'extrait s'arrête avant la question des grenouilles.",
      cs: "Čtyřverší 8·7 z Písní kosmických, tentokrát v sestupném rytmu: každý verš začíná přízvučnou slabikou, daktyl a po něm trocheje („Seděly žáby v kaluži“), a rýmují se jen sudé verše. Komika je v rýmech — „drtky / krtky / čtvrtky“; úryvek končí dřív, než žáby položí svou otázku.",
    },
  },
  {
    id: "romance-o-karlu-iv",
    title: "Romance o Karlu IV.",
    author: "Jan Neruda",
    poet: "neruda-jan",
    year: 1882,
    lang: "cs",
    excerpt: true,
    text: `Král Karel s Buškem z Vilhartic
teď zasedli si k dubovému stolu —
ti dva už pili mnohou číši spolu
a zapěli si z plných plic.
»Nuž dej sem zlaté číše, páže,
a nalej vína — dolej výš —
dnes, pane Bušku, čehos zvíš!«
král Karel vesel káže.

»Zde po tom víně, Bušku, slyš,
domácí slunce naše vloni hrálo —
toť první víno, které v Čechách zrálo —
aj tedy vzhůru, pijme již!«
A pili — král však náhle prsknul:
»To že je víno? tenhle kvas?
vždyť křiví ústa, láme vaz!«
a zlostně rukou mrsknul.`,
    note: {
      en: "An eight-line stanza in iambs, ABBA CDDC, with mixed line lengths: four feet as the norm, five in lines 2 and 3, and a three-foot close (“král Karel vesel káže”). Dashes and direct speech carry the talk; this is the opening, before the wine wins the king over.",
      fr: "Un huitain iambique, ABBA CDDC, aux longueurs mêlées : quatre pieds pour norme, cinq aux vers 2 et 3, et une clôture de trois pieds (« král Karel vesel káže »). Tirets et discours direct portent la conversation ; c'est l'ouverture, avant que le vin ne gagne le roi.",
      cs: "Jambická osmiveršová sloka, ABBA CDDC, s proměnlivou délkou veršů: základem jsou čtyři stopy, ve 2. a 3. verši pět a závěr má tři stopy („král Karel vesel káže“). Hovor nesou pomlčky a přímá řeč; toto je začátek, než si víno krále získá.",
    },
  },
  {
    id: "sloky",
    title: "Sloky",
    author: "Jaroslav Vrchlický",
    poet: "vrchlicky",
    year: 1880,
    lang: "cs",
    text: `Tvůj pohled lunou padá v duše hloubí,
tvůj úsměv štěstím celé žití vroubí —
jak nebýt vděčný tobě?

Mých snů, mé touhy tvoje duše mladá
jest kolébkou. Ty všecky dáš a ráda, —
jak nebýt dobrý k tobě?

Čas netkne se tvých úbělových skrání;
co dýcháš, mír jest, co díš, požehnání —
jak nebýt věrný tobě?

Bůh zapomněl, že světy láskou žijí,
vdech všecku tobě řka: „Buď poesií!“ —
jak nebýt šťastný v tobě?`,
    note: {
      en: "Four tercets: two iambic pentameters with feminine couplet rhyme, then a short three-foot question that returns each time with one word changed — “vděčný”, “dobrý”, “věrný”, “šťastný”. Every stanza ends on the same word, “tobě”: epistrophe doing the work of a refrain.",
      fr: "Quatre tercets : deux pentamètres iambiques à rime plate féminine, puis une courte question de trois pieds qui revient chaque fois avec un seul mot changé — « vděčný », « dobrý », « věrný », « šťastný ». Chaque strophe finit sur le même mot, « tobě » : l'épiphore fait office de refrain.",
      cs: "Čtyři trojverší: dva pětistopé jamby se sdruženým ženským rýmem a pak krátká třístopá otázka, která se pokaždé vrací s jediným změněným slovem — „vděčný“, „dobrý“, „věrný“, „šťastný“. Každá sloka končí stejným slovem „tobě“: epifora tu zastává refrén.",
    },
  },
  {
    id: "velke-sire-rodne-lany",
    title: "Velké, širé, rodné lány",
    author: "Josef Václav Sládek",
    year: 1890,
    lang: "cs",
    text: `Velké, širé, rodné lány,
jak jste krásny na vše strany,
od souvratě ku souvrati
jak vás dnes to slunko zlatí!

Vlavé žito jako břehy,
květná luka plná něhy,
na úhoru, v žírné kráse,
pokojně se stádo pase.

Nad vámi se nebe klene
jako v květu pole lněné,
nad lesy jen z modrošíra
pára v tichý déšť se sbírá.

A jak slunce vás tak zhřívá
a jak cvrček v klasech zpívá,
v šíř i v dál, vy rodné lány,
buďte vy nám požehnány!`,
    note: {
      en: "Trochaic tetrameter in couplets (AABB), all feminine endings: four trochees to a line, the walking pace of a field path. The first line returns inside the last couplet — “vy rodné lány” — so the blessing closes the circle.",
      fr: "Tétramètre trochaïque à rimes plates (AABB), toutes féminines : quatre trochées par vers, le pas d'un chemin de champ. Le premier vers revient dans le dernier distique — « vy rodné lány » — et la bénédiction ferme le cercle.",
      cs: "Čtyřstopý trochej ve sdružených rýmech (AABB), samá ženská zakončení: čtyři trocheje na verš, krok polní cestou. První verš se vrací v posledním dvojverší — „vy rodné lány“ — a požehnání uzavírá kruh.",
    },
  },
  {
    id: "epitaf",
    title: "Epitaf",
    author: "Jiří Wolker",
    poet: "wolker",
    year: 1924,
    lang: "cs",
    text: `Zde leží Jiří Wolker, básník, jenž miloval svět
a pro spravedlnost jeho šel se bít.
Dřív než moh srdce k boji vytasit,
zemřel, mlád dvacet čtyři let.`,
    note: {
      en: "Four lines that shorten as they go — fourteen syllables, eleven, ten, eight — in enclosed rhyme (svět / bít / vytasit / let). The long first line holds the whole name and vocation; the last, the age, is cut as short as the life.",
      fr: "Quatre vers qui raccourcissent en avançant — quatorze syllabes, onze, dix, huit — en rimes embrassées (svět / bít / vytasit / let). Le long premier vers contient tout le nom et la vocation ; le dernier, l'âge, est coupé aussi court que la vie.",
      cs: "Čtyři verše, které se postupně zkracují — čtrnáct slabik, jedenáct, deset, osm — v obkročném rýmu (svět / bít / vytasit / let). Dlouhý první verš pojme celé jméno i poslání; poslední, s věkem, je uťat stejně krátce jako život.",
    },
  },
  {
    id: "postovni-schranka",
    title: "Poštovní schránka",
    author: "Jiří Wolker",
    poet: "wolker",
    year: 1921,
    lang: "cs",
    text: `Poštovní schránka na rohu ulice,
to není nějaká lecjaká věc.
Kvete modře,
lidé si jí váží velice,
svěřují se jí docela,
psaníčka do ní házejí ze dvou stran,
z jedné smutná a z druhé veselá.

Psaníčka jsou bílá jako pel
a čekají na vlaky, lodě a člověka,
aby jak čmelák a vítr je do dálek rozesel,
— tam, kde jsou srdce,
blizny červené,
schované v růžovém okvětí.

Když na ně psaní doletí,
narostou na nich plody
sladké nebo trpké.`,
    note: {
      en: "Free verse held by irregular rhyme (ulice / velice, docela / veselá, pel / rozesel, okvětí / doletí) and by line lengths that swell and shrink — from four syllables to fifteen. One metaphor is carried all the way: the box blossoms, letters are pollen, hearts are stigmas, replies are fruit.",
      fr: "Vers libre tenu par des rimes irrégulières (ulice / velice, docela / veselá, pel / rozesel, okvětí / doletí) et par des longueurs qui enflent et se resserrent — de quatre syllabes à quinze. Une seule métaphore est filée jusqu'au bout : la boîte fleurit, les lettres sont du pollen, les cœurs des stigmates, les réponses des fruits.",
      cs: "Volný verš držený nepravidelným rýmem (ulice / velice, docela / veselá, pel / rozesel, okvětí / doletí) a délkou veršů, která roste a zase se stahuje — od čtyř slabik po patnáct. Jediná metafora je dovedena až do konce: schránka kvete, psaníčka jsou pel, srdce blizny, odpovědi plody.",
    },
  },
  {
    id: "svou-violu",
    title: "Svou violu jsem naladil co možno nejhlouběji",
    author: "Karel Hlaváček",
    year: 1896,
    lang: "cs",
    text: `Svou violu jsem naladil co možno nejhlouběji
a tichý doprovod k ní pozdě za večera pěji.

Hráč náruživý zádumčivých, sešeřelých nálad,
chci míti divné kouzlo starých, ironických ballad.

A na zděděnou violu svou těm jen, těm jen hraji,
již k ránu v nocích nejistých do dálek naslouchají…

Mé melodie chtějí míti smutek všeho toho,
co rostlo, vykvetlo a zrálo marně, pro nikoho.

A míti toho naději a neurčitou něhu,
co vzklíčiti chce v těžké půdě dalekého břehu,

a míti zvuk, jenž nesmělý, přec jemný, smysly mámí
jak chvění silných drátů, utlumených sordinami,

a chtějí důvěrnost mít v tichu prodloužených staccat,
když na nejnižších polohách tmou chystají se plakat…

Na violu svou zděděnou jen tehdy, tehdy hraji,
když měsíc teprv vyjít má a tma je ještě v kraji,

a vigilie přísná padá za lesy a vodu,
a krajem velké tajemství jde slavných Božích Hodů.

Mé tenké prsty po strunách vždy nervósně se chvějí,
když tichý doprovod svůj pozdě za večera pěji…

Svou violu jsem naladil co možno nejhlouběji.`,
    note: {
      en: "Long iambic lines of fifteen syllables — seven feet and a feminine ending — in couplets, tuned low as the first line says. That line returns alone at the end as a twenty-first line, and the rhymes on foreign words (nálad / ballad, staccat / plakat) are part of the music.",
      fr: "De longs vers iambiques de quinze syllabes — sept pieds et une finale féminine — à rimes plates, accordés au plus grave, comme le dit le premier vers. Ce vers revient seul à la fin, en vingt et unième vers, et les rimes sur des mots étrangers (nálad / ballad, staccat / plakat) font partie de la musique.",
      cs: "Dlouhé jambické verše o patnácti slabikách — sedm stop a ženské zakončení — ve sdružených rýmech, naladěné co nejhlouběji, jak říká první verš. Ten se na konci vrací sám jako jedenadvacátý verš a rýmy na cizí slova (nálad / ballad, staccat / plakat) patří k hudbě.",
    },
  },
  {
    id: "vsichni-mi-lhali",
    title: "Všichni mi lhali",
    author: "František Gellner",
    year: 1903,
    lang: "cs",
    text: `Všichni mi lhali, všichni mi lhali,
blázna si ze mne dělali.
Přede mnou citem se rozplývali,
za zády se mi vysmáli.

Žurnály, básníci, učenci lhali
po léta za nos mě vodíce,
muži mi lhali a ženy mi lhaly.
Ženy ty lhaly mi nejvíce.

Srdce mé stále po lásce prahne,
nikomu však již nevěřím
Když někdo ke mně ruce své vztáhne,
ustoupím bojácně ke dveřím.

Řek' bych, že všechno je ztraceno v žití,
žití je však tak záhadné!
Klidný jsem, mohu-li pivo své píti.
Hořící tabák nezchladne.

Touha má bloudí těkavě světem,
a já popíjím v úzkých zdech.
Co je mi po tom, budu-li dětem
cestou k domovu na posměch!

Propil jsem peníze, na dluh pít budu.
Šťasten, kdo propije boty své!
Zřím oknem krčmy ven v rozmoklou půdu.
Podzim ze stromů listí rve.`,
    note: {
      en: "Dactylic quatrains in crossed rhyme: four beats in the odd lines, three in the even, in the cadence of a street song. The diction is deliberately flat — beer, tobacco, boots — and the repetition in line 1 sets the tone: complaint as refrain.",
      fr: "Des quatrains dactyliques en rimes croisées : quatre accents aux vers impairs, trois aux vers pairs, sur la cadence d'une chanson des rues. La langue est volontairement plate — bière, tabac, bottes — et la répétition du premier vers donne le ton : la plainte comme refrain.",
      cs: "Daktylská čtyřverší ve střídavém rýmu: čtyři přízvuky v lichých verších, tři v sudých, v kadenci pouliční písničky. Jazyk je záměrně všední — pivo, tabák, boty — a opakování v prvním verši udává tón: stížnost jako refrén.",
    },
  },
  {
    id: "zeme-mluvi",
    title: "Země mluví",
    author: "Viktor Dyk",
    year: 1921,
    lang: "cs",
    excerpt: true,
    text: `Nezahynu, věčna jsem,
ale žít budu s trapným úžasem:
kterak jsi zapomněl dědičný na díl?
Kterak jsi váhal? A kterak jsi zradil?
Jak možno kletý čin provésti vědomky?
Sebe jsi zradit moh'. Ale své potomky?
Dokavad dýchal jsi, proč ses vzdal?
Čeho ses bál?
Co je to smrt?
Smrt znamená jít ke mně.
Tvá matka země
otvírá náruč: možno bys jí zhrd?
Pojď, poznáš, jak je země náruč měkká
pro toho, který splnil, co čeká.
Prosím tě, matka tvá; braň si mne synu!
Jdi, třeba k smrti těžko jdeš.
Opustíš-li mne, nezahynu.
Opustíš-li mne, zahyneš.`,
    note: {
      en: "Free rhymed verse: the lines run from four syllables to twelve, the rhymes fall in couplets and then cross, and the weight sits on the short questions — “Čeho ses bál? / Co je to smrt?” The last two lines are a strict parallel that changes one word: “nezahynu” / “zahyneš”.",
      fr: "Vers libre rimé : les vers vont de quatre à douze syllabes, les rimes tombent en distiques puis se croisent, et le poids porte sur les questions brèves — « Čeho ses bál? / Co je to smrt? » Les deux derniers vers sont un parallélisme strict où un seul mot change : « nezahynu » / « zahyneš ».",
      cs: "Volný rýmovaný verš: verše mají od čtyř do dvanácti slabik, rýmy přicházejí ve dvojicích a pak se kříží a váha leží na krátkých otázkách — „Čeho ses bál? / Co je to smrt?“ Poslední dva verše jsou přísný paralelismus, v němž se změní jediné slovo: „nezahynu“ / „zahyneš“.",
    },
  },
  {
    id: "slavy-dcera-predzpev",
    title: "Slávy dcera: Předzpěv",
    author: "Ján Kollár",
    poet: "kollar",
    year: 1824,
    lang: "cs",
    excerpt: true,
    text: `Aj zde leží zem ta před okem mým slzy ronícím,
někdy kolébka, nyní národa mého rakev.
Stůj noho! posvátná místa jsou kamkoli kráčíš,
k obloze, Tatry synu, vznes se, vyvýše pohled,
neb raději k velikému přichyl tomu tam se dubisku,
jež vzdoruje zhoubným až dosaváde časům.
Však času ten horší je člověk, jenž berlu železnou
v těchto krajích na tvou, Slávie, šíji chopil.
Horši nežli divé války, hromu, ohně divější,
zaslepenec na své když zlobu plémě kydá.`,
    note: {
      en: "Quantitative verse (časomíra) in elegiac couplets: a dactylic hexameter answered by a pentameter, measured by long and short syllables, not by stress. Hear the pentameter's break in the middle — “někdy kolébka, nyní | národa mého rakev”.",
      fr: "Vers quantitatif (časomíra) en distiques élégiaques : un hexamètre dactylique auquel répond un pentamètre, mesurés par syllabes longues et brèves, non par l'accent. Écoutez la coupe au milieu du pentamètre — « někdy kolébka, nyní | národa mého rakev ».",
      cs: "Časomíra v elegickém distichu: na daktylský hexametr odpovídá pentametr, měřený délkou slabik, ne přízvukem. Poslouchejte předěl uprostřed pentametru — „někdy kolébka, nyní | národa mého rakev“.",
    },
  },
  {
    id: "epigramy",
    title: "Epigramy",
    author: "Karel Havlíček Borovský",
    year: 1853,
    lang: "cs",
    excerpt: true,
    text: `Nechoď, Vašku, s pány na led:
mnohý příklad máme,
že pán sklouzne a sedlák si
za něj nohu zláme.

Zloděj bližního prý nemiluje:
Vždyť on se s ním rozděluje.

Bůh, náš otec, pro chování
deset nám dal přikázání,
ale církev, naše máť,
zkrátila je v jedno: »Plať!«`,
    note: {
      en: "Three epigrams, each a few trochaic lines that save the sting for the last word: “zláme”, “rozděluje”, “Plať!”. The first is a song quatrain (8·6·8·6, rhymed on the even lines), the second a bare couplet, the third two couplets ending on a single stressed syllable.",
      fr: "Trois épigrammes, quelques vers trochaïques chacune, qui gardent la pointe pour le dernier mot : « zláme », « rozděluje », « Plať! ». La première est un quatrain de chanson (8·6·8·6, rimé aux vers pairs), la deuxième un simple distique, la troisième deux distiques qui s'achèvent sur une seule syllabe accentuée.",
      cs: "Tři epigramy, pokaždé pár trochejských veršů, které si žihadlo schovávají pro poslední slovo: „zláme“, „rozděluje“, „Plať!“. První je písňové čtyřverší (8·6·8·6, rýmované v sudých verších), druhý holé dvojverší, třetí dvě dvojverší končící jedinou přízvučnou slabikou.",
    },
  },
  {
    id: "prilitlo-jaro-z-daleka",
    title: "Přilítlo jaro z daleka",
    author: "Vítězslav Hálek",
    year: 1859,
    lang: "cs",
    text: `Přilítlo jaro z daleka,
a všude plno touhy,
vše tlačilo se k slunci ven,
že snilo sen tak dlouhý.

Vylítly z hnízda pěnkavy
a drobné děti z chýše,
a pestré kvítí na lukách
přesladkou vůni dýše.

Z větví se lístek tlačí ven
a ptáčkům z hrdla hlásky,
a v ňadrech v srdci mlaďounkém —
tam klíčí poupě lásky.`,
    note: {
      en: "The folk-song quatrain of Czech lyric: iambic lines of eight and seven syllables, rhymed on the even lines only (touhy / dlouhý, chýše / dýše, hlásky / lásky). Nature is listed for eleven lines so that the last can turn it inward: “tam klíčí poupě lásky”.",
      fr: "Le quatrain de chanson de la lyrique tchèque : des vers iambiques de huit et sept syllabes, rimés aux seuls vers pairs (touhy / dlouhý, chýše / dýše, hlásky / lásky). La nature est énumérée pendant onze vers pour que le dernier la retourne vers le dedans : « tam klíčí poupě lásky ».",
      cs: "Písňové čtyřverší české lyriky: jambické verše o osmi a sedmi slabikách, rýmované jen v sudých verších (touhy / dlouhý, chýše / dýše, hlásky / lásky). Příroda se vypočítává jedenáct veršů, aby ji poslední obrátil dovnitř: „tam klíčí poupě lásky“.",
    },
  },
  {
    id: "ach-synku-synku",
    title: "Ach synku, synku",
    author: "lidová",
    year: 1864,
    lang: "cs",
    text: `Ach synku, synku, doma-li jsi?
Tatíček se ptá, oral-li jsi?
Oral jsem, oral, ale málo,
kolečko se mně polámalo.
Oral jsem, oral cestu bílou,
kudy jsem chodil za svou milou.
Což je ta cesta ušlapaná,
šla po ní holka uplakaná.
Což je ta cesta tvrdá orat,
že se nedáme spolu oddat.
Dejme si, hoši, dejme zahrát,
však už nám šijou v Praze kabát,
a v Hoře Kutné kamizolku,
že jsme měli každý hezkou holku.`,
    note: {
      en: "A folk song in couplets of nine syllables, the lines split 5 + 4 by a pause (“Ach synku, synku, | doma-li jsi?”). Question and answer, then the ploughed road turns into the road to the girl — repetition (“Oral jsem, oral”) does the storytelling.",
      fr: "Une chanson populaire en distiques de neuf syllabes, les vers coupés 5 + 4 par une pause (« Ach synku, synku, | doma-li jsi? »). Question et réponse, puis le chemin labouré devient le chemin de la bien-aimée — c'est la répétition (« Oral jsem, oral ») qui raconte.",
      cs: "Lidová píseň ve dvojverších o devíti slabikách, verše dělí pauza na 5 + 4 („Ach synku, synku, | doma-li jsi?“). Otázka a odpověď, pak se zoraná cesta změní v cestu za milou — vyprávění obstarává opakování („Oral jsem, oral“).",
    },
  },
  {
    id: "houpy-houpy",
    title: "Houpy, houpy",
    author: "lidová",
    year: 1864,
    lang: "cs",
    text: `Houpy, houpy, houpy!
kočka snědla kroupy,
kocour hrách
na kamnách;
koťata se hněvaly,
že jim taky nedaly.
Houpy, houpy, houpy:
byly všecky hloupy!`,
    note: {
      en: "A nursery rhyme collected by Erben: pure trochees in couplets, six syllables to the line, shrinking to three in the middle (“kocour hrách / na kamnách”) and stretching to seven. The opening line returns to frame the joke — the rocking is the metre.",
      fr: "Une comptine recueillie par Erben : de purs trochées en distiques, six syllabes par vers, réduites à trois au milieu (« kocour hrách / na kamnách ») puis étirées à sept. Le premier vers revient encadrer la plaisanterie — le bercement est le mètre.",
      cs: "Říkadlo zapsané Erbenem: čisté trocheje ve sdružených rýmech, šest slabik na verš, uprostřed zkrácených na tři („kocour hrách / na kamnách“) a pak natažených na sedm. Úvodní verš se vrací a vtip zarámuje — houpání je metrum.",
    },
  },
];

export function poemById(id: string): Poem | undefined {
  return POEMS.find((p) => p.id === id);
}
