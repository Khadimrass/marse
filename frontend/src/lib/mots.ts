import { langue, t } from "./langue";

const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const COURTS_FR = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const MOIS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const mois = () => t(MOIS_FR, MOIS_EN);
export const courts = () => t(COURTS_FR, MOIS_EN.map((m) => m.slice(0, 3)));
/** La virgule en français, le point en anglais. */
export const decimal = (x: number | string) => t(String(x).replace(".", ","), String(x));

/** 30 s'écrit « 30 », 30.8 s'écrit « 30,80 ». Un prix au-dessus de 100 n'a pas besoin de ses centimes. */
export function lires(x: number): string {
  if (x >= 100 || Number.isInteger(Math.round(x * 100) / 100)) return String(Math.round(x));
  return decimal(x.toFixed(2));
}
/** Une prévision ne se dit pas au centime. */
export const environ = (x: number) => decimal(x >= 20 ? Math.round(x) : Math.round(x * 2) / 2);

/** « de citrons », « d'oignons » ; « of lemons » en anglais. */
export const de = (mot: string) => (langue() === "en" ? `of ${mot}` : /^[aeiouéèêh]/i.test(mot) ? `d'${mot}` : `de ${mot}`);
export const liste = (mots: string[]) => mots.join(", ");
export const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** « un tiers plus cher que d'habitude », en entier dans une phrase. */
const ANGLAIS: Record<string, string> = { "less than half price": "less than half the usual price", "half price": "half the usual price", "same as usual": "same as usual" };
export const enPhrase = (dit: string) =>
  langue() === "en" ? (ANGLAIS[dit] ?? (dit.includes("the price") ? dit.replace("the price", "the usual price") : `${dit} than usual`)) : (dit === "moitié prix" ? "la moitié de son prix d'habitude" : dit === "comme d'habitude" ? dit : `${dit} que d'habitude`);

export function quantite(q: number, unite: "kg" | "botte"): string {
  if (unite === "botte") {
    const r = Math.round(q * 10) / 10;
    if (r === 0.5) return t("une demi-botte", "half a bunch");
    return `${decimal(r)} ${t(r >= 2 ? "bottes" : "botte", r > 1 ? "bunches" : "bunch")}`;
  }
  return q >= 1000 ? `${decimal(Math.round(q / 10) / 100)} kg` : `${Math.round(q)} g`;
}
export const jourDit = (iso: string) => {
  const [, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? t("1er", "1") : j} ${mois()[m - 1]}`;
};
