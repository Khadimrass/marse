import { graduer, reperes, traits } from "../composants/Courbe";
import { compter, direEcart } from "../composants/Panier";
import { ranger } from "../dessins/Cagette";
import type { Etal, Fiche, Mesures, Plat } from "../lib/api";
import { changerLangue, deviner } from "../lib/langue";
import { de, enPhrase, lires, mois, quantite } from "../lib/mots";
import { baisses, titre } from "../pages/Etal";
import { verdict } from "../pages/Methode";
import { titrePlat } from "../pages/Plats";
import { phrasePrix, phraseSuite } from "../pages/Produit";
import reponses from "./reponses.json";

const etal = reponses.etal as unknown as Etal;
const aubergine = reponses.aubergine as unknown as Fiche;

describe("les mots", () => {
  it.each([
    [30, "30"],
    [30.8, "30,80"],
    [26.25, "26,25"],
    [113.75, "114"],
    [29.999, "30"],
  ])("%s lires s'écrit %s", (x, mots) => expect(lires(x)).toBe(mots));
  it("fait l'élision", () => expect([de("oignons"), de("citrons"), de("épinards")]).toEqual(["d'oignons", "de citrons", "d'épinards"]));
  it("dit les quantités comme au marché", () => expect([quantite(300, "kg"), quantite(1500, "kg"), quantite(0.5, "botte"), quantite(2, "botte")]).toEqual(["300 g", "1,5 kg", "une demi-botte", "2 bottes"]));
  it("reste du français dans une phrase", () => expect([enPhrase("moitié prix"), enPhrase("comme d'habitude"), enPhrase("un tiers plus cher")]).toEqual(["la moitié de son prix d'habitude", "comme d'habitude", "un tiers plus cher que d'habitude"]));
});

describe("la courbe", () => {
  it("gradue avec des nombres ronds, au-dessus du maximum", () => {
    expect(graduer(198)).toEqual([0, 50, 100, 150, 200]);
    for (const max of [3, 17, 61, 240]) expect(graduer(max).at(-1)).toBeGreaterThanOrEqual(max);
  });
  it("laisse un trou quand un prix manque", () => expect(traits([[0, 1], [1, 2], null, [3, 4]])).toBe("M0.0 1.0L1.0 2.0M3.0 4.0"));
  it("nomme les mois là où ils commencent", () => expect(reperes(["2026-01-19", "2026-01-26", "2026-02-02", "2026-03-02"], 1, mois()).map((m) => m.nom)).toEqual(["février", "mars"]));
});

describe("la cagette", () => {
  it("contient plus de pièces quand le prix descend", () => {
    const n = [1, 2, 3, 4, 5].map((k) => ranger("carotte", k).length);
    expect(n).toEqual([...n].sort((a, b) => a - b));
    expect(ranger("carotte", 3)).toEqual(ranger("carotte", 3));
  });
});

describe("le panier", () => {
  it("additionne et compare à l'habitude", () => {
    const p = etal.produits.aubergine;
    const c = compter({ aubergine: 2, inconnu: 3 }, etal.produits);
    expect(c.total).toBeCloseTo(2 * p.prix!);
    expect(c.ecart).toBe(Math.round((p.prix! / p.habitude! - 1) * 100));
  });
  it("dit l'écart dans le bon sens", () => expect([direEcart(-20), direEcart(1), direEcart(12)]).toEqual(["20 % de moins que d'habitude", "comme d'habitude", "12 % de plus que d'habitude"]));
});

describe("ce que le site affirme", () => {
  it("ne promet pas d'affaire quand il n'y en a pas", () => {
    const cher = structuredClone(etal);
    cher.produits[cher.affaires[0]].ratio = 1;
    cher.eviter = null;
    expect(titre(cher)).toBe("Pas de bonne affaire aujourd'hui");
    expect(titre(etal)).toMatch(/^Remplis ton panier/);
  });
  it("prévient quand un produit suivi a baissé de 10 %, pas avant", () => {
    const x = etal.produits.aubergine.prix!;
    expect(baisses({ aubergine: x * 1.05 }, etal.produits)).toHaveLength(0);
    expect(baisses({ aubergine: x * 1.2 }, etal.produits)).toHaveLength(1);
  });
  it("n'annonce rien sans prévision", () => {
    expect(phraseSuite({ ...aubergine, suite: [] })).not.toMatch(/quatre semaines/);
    expect(phrasePrix(reponses.gombo as unknown as Fiche)).toMatch(/^Pas à la halle/);
  });
  it("ne vante pas une soupe de gombo sans gombo", () => expect(titrePlat(reponses.kandja as unknown as Plat)).toMatch(/^Pas de gombo/));
  it("ne fait pas dire au plat entier le prix de ses légumes", () => {
    const p = { le: "le thiéboudienne", essentiel: null, total: 57.6, plus_bas: { total: 19.54, quand: "il y a un an" } } as unknown as Plat;
    expect(titrePlat(p)).toBe("Les légumes du thiéboudienne coûtent trois fois plus qu'à leur plus bas, il y a un an");
    expect(titrePlat({ ...p, le: "la chakchouka", total: 20 })).toBe("Les légumes de la chakchouka sont à leur prix le plus bas de l'année");
  });
  it("reconnaît quand le modèle ne fait pas mieux", () => {
    const m = reponses.methode.mesures as unknown as Mesures;
    const avec = (milieu: number, bas: number) => verdict({ ...m, gain: { ...m.gain, pareil: { milieu, bas, haut: 9 } } });
    expect(avec(5, 2)).toMatch(/se trompe 5 % de moins/);
    expect(avec(2, -3)).toMatch(/trop petit pour en être sûr/);
    expect(avec(-1, -4)).toMatch(/ne fait pas mieux/);
  });
});

describe("la langue", () => {
  it("suit l'adresse, puis le choix gardé, puis le navigateur", () => {
    expect(deviner("?lang=en", "fr", "fr-FR")).toBe("en");
    expect(deviner("", "fr", "en-US")).toBe("fr");
    expect(deviner("", null, "fr-SN")).toBe("fr");
    expect(deviner("", null, "tr-TR")).toBe("en");
    expect(deviner("?lang=xx", "autre", "de")).toBe("en");
  });
  it("change aussi les nombres et les tournures", () => {
    changerLangue("en");
    expect([lires(30.8), quantite(0.5, "botte"), quantite(2, "botte"), enPhrase("twice the price"), enPhrase("a third more")]).toEqual(["30.80", "half a bunch", "2 bunches", "twice the usual price", "a third more than usual"]);
    expect(document.documentElement.lang).toBe("en");
    changerLangue("fr");
    expect(lires(30.8)).toBe("30,80");
  });
});
