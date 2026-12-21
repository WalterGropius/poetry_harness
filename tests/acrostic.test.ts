import { describe, expect, test } from "vitest";
import { POEMS } from "@/lib/corpus/poems";
import { analyzeText, fullAnalysis } from "@/lib/server/engine";
import type { Lang } from "@/lib/prosody/types";

const spelled = (text: string, lang: Lang) => analyzeText(text, lang).devices.filter((d) => d.key === "device:acrostic").map((d) => d.evidence);

// Lewis Carroll, the closing poem of Through the Looking-Glass (1871).
const CARROLL = `A boat, beneath a sunny sky
Lingering onward dreamily
In an evening of July—

Children three that nestle near,
Eager eye and willing ear,
Pleased a simple tale to hear—

Long has paled that sunny sky:
Echoes fade and memories die:
Autumn frosts have slain July.

Still she haunts me, phantomwise,
Alice moving under skies
Never seen by waking eyes.

Children yet, the tale to hear,
Eager eye and willing ear,
Lovingly shall nestle near.

In a Wonderland they lie,
Dreaming as the days go by,
Dreaming as the summers die:

Ever drifting down the stream—
Lingering in the golden gleam—
Life, what is it but a dream?`;

// François Villon, envoi of the Ballade pour prier Notre Dame (1461): his name, then the refrain.
const VILLON = `Vous portâtes, digne Vierge, princesse,
Iésus régnant qui n'a ni fin ni cesse.
Le Tout-Puissant, prenant notre faiblesse,
Laissa les cieux et nous vint secourir,
Offrit à mort sa très chère jeunesse ;
Notre Seigneur tel est, tel le confesse :
En cette foi je veux vivre et mourir.`;

describe("acrostics", () => {
  test("Carroll's Alice, across the stanzas", () => {
    expect(spelled(CARROLL, "en")).toEqual(["ALICE PLEASANCE LIDDELL"]);
    expect(fullAnalysis(CARROLL, "en").lit).toContain("acrostic");
  });
  test("Villon's signature, before the refrain", () => expect(spelled(VILLON, "fr")).toEqual(["VILLON"]));
  test("accents sign as their letters", () => expect(spelled("Élan du soir\nTout se tait\nOmbre et vent\nIl fait froid\nLe ciel dort\nEncore", "fr")).toEqual(["ETOILE"]));
  test("a short word is a coincidence", () => expect(spelled("Rain on the roof\nOver the barn\nSoft on the straw\nEvening again", "en")).toEqual([]));
  test("no poem in the library is accused of one", () => expect(POEMS.filter((p) => spelled(p.text, p.lang).length).map((p) => p.title)).toEqual([]));
});
