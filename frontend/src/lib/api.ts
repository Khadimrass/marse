import { langue, t } from "./langue";

export const INTROUVABLE = "introuvable";
export type Ton = "bas" | "pareil" | "haut" | "absent";
export type Produit = {
  id: string;
  nom: string;
  turc: string;
  unite: "kg" | "botte";
  rayon: string;
  le: string;
  des: string;
  feminin: boolean;
  present: boolean;
  /** Dernier jour où la halle l'a vendu */
  vu: string | null;
  prix: number | null;
  habitude: number | null;
  ratio: number | null;
  niveau: number;
  dit: string;
  ton: Ton;
};
export type Rayon = { id: string; nom: string; texte: string; produits: string[] };
export type Etal = { date: string; date_dite: string; affaires: string[]; eviter: string | null; rayons: Rayon[]; produits: Record<string, Produit> };
export type Semaine = { semaine: string; prix: number | null };
export type Suite = { h: number; semaine: string; bas: number; milieu: number; haut: number };
export type Voisin = { id: string; nom: string; turc: string; prix: number; dit: string; ton: Ton };
export type Fiche = Produit & {
  date_dite: string;
  serie: Semaine[];
  suite: Suite[];
  il_y_a_un_mois: number | null;
  record: "haut" | "bas" | null;
  mois: (number | null)[];
  bons_mois: number[];
  remplace: Voisin[];
  plats: { id: string; nom: string }[];
  /** Ce que la prévision gagne sur « le prix ne bouge pas », en % ; négatif quand elle fait pire */
  gain: number | null;
};
export type Ligne = { id: string; nom: string; le: string; turc: string; unite: "kg" | "botte"; quantite: number; prix: number | null; cout: number | null; ratio: number | null; niveau: number; dit: string; ton: Ton; a_la_place: string | null };
export type PlatCourt = { id: string; nom: string; pays: string; total: number; manque: string[]; essentiel: string | null };
export type Plat = {
  id: string;
  nom: string;
  pays: string;
  le: string;
  feminin: boolean;
  source: string;
  absents: string;
  /** Le légume qui donne son sens au plat, quand la halle n'en a pas */
  essentiel: string | null;
  personnes: number;
  lignes: Ligne[];
  total: number;
  habitude: number | null;
  plus_bas: { semaine: string; total: number; quand: string } | null;
  echange: { de: string; vers: string; le: string; de_vers: string; total: number; pourquoi: string } | null;
  histoire: { semaine: string; parts: Record<string, number> }[];
};
type Methodes = { pareil: number; saisonnier: number; modele: number };
export type Mesures = {
  tests: number[];
  previsions: number;
  erreur: Methodes;
  erreur_moyenne: Methodes;
  sens: { saisonnier: number; modele: number; hausse: number };
  gain: Record<"pareil" | "saisonnier", { milieu: number; bas: number; haut: number }>;
  gain_annee: Record<string, number>;
  gain_produit: Record<string, number>;
  fourchette: number;
};
export type Methode = { prix: number; jours: number; debut: number; date_dite: string; produits: number; mesures: Mesures | null; noms: Record<string, string> };

async function lire<T>(chemin: string): Promise<T> {
  const r = await fetch(langue() === "en" ? `${chemin}${chemin.includes("?") ? "&" : "?"}langue=en` : chemin);
  if (!r.ok) throw new Error(r.status === 404 ? INTROUVABLE : t("Le serveur ne répond pas", "The server is not answering"));
  return r.json() as Promise<T>;
}
export const lireEtal = () => lire<Etal>("/api/etal");
export const lireProduit = (id: string) => lire<Fiche>(`/api/produits/${encodeURIComponent(id)}`);
export const lirePlats = () => lire<PlatCourt[]>("/api/plats");
export const lirePlat = (id: string, personnes: number, echange: string | null) => lire<Plat>(`/api/plats/${encodeURIComponent(id)}?personnes=${personnes}${echange ? `&echange=${encodeURIComponent(echange)}` : ""}`);
export const lireMethode = () => lire<Methode>("/api/methode");
