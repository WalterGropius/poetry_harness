import { expect, test } from "vitest";
import { babel } from "@/lib/server/babel";

test("the rhyme finder knows the poets' words", async () => {
  const noc = await babel("noc", "cs");
  expect(noc.rhymes).toEqual(expect.arrayContaining(["moc", "pomoc", "půlnoc"]));
  const amour = await babel("amour", "fr");
  expect(amour.rhymes).toEqual(expect.arrayContaining(["jour", "toujours", "retour"]));
  expect(amour.groups.every((g) => g.words.length > 0)).toBe(true);
  const night = await babel("night", "en");
  expect(night.groups[0].n).toBe(1);
  expect(night.rhymes).toEqual(expect.arrayContaining(["light", "bright"]));
}, 60000);
