export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const COURTS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** 30 s'écrit « 30 », 30.8 s'écrit « 30,80 ». Un prix au-dessus de 100 n'a pas besoin de ses centimes. */
export function lires(x: number): string {
  if (x >= 100 || Number.isInteger(Math.round(x * 100) / 100)) return String(Math.round(x));
  return x.toFixed(2).replace(".", ",");
}
/** Une prévision ne se dit pas au centime. */
export const environ = (x: number) => String(x >= 20 ? Math.round(x) : Math.round(x * 2) / 2).replace(".", ",");

/** « de citrons », « d'oignons ». */
export const de = (mot: string) => (/^[aeiouéèêh]/i.test(mot) ? `d'${mot}` : `de ${mot}`);
export const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** « un tiers plus cher que d'habitude », en entier dans une phrase. */
export const enPhrase = (dit: string) => (dit === "moitié prix" ? "la moitié de son prix d'habitude" : dit === "comme d'habitude" ? dit : `${dit} que d'habitude`);

export function quantite(q: number, unite: "kg" | "botte"): string {
  if (unite === "botte") {
    const r = Math.round(q * 10) / 10;
    return r === 0.5 ? "une demi-botte" : `${String(r).replace(".", ",")} ${r >= 2 ? "bottes" : "botte"}`;
  }
  return q >= 1000 ? `${String(Math.round(q / 10) / 100).replace(".", ",")} kg` : `${Math.round(q)} g`;
}
export const jourDit = (iso: string) => {
  const [, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]}`;
};
