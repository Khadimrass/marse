import { useEffect, useRef, useState } from "react";
import { Piece, Sac } from "../dessins/Decor";
import type { Etal, Produit } from "../lib/api";
import { useTirer } from "../lib/glisser";
import { t } from "../lib/langue";
import { decimal, lires } from "../lib/mots";
import { panier, useMemoire } from "../lib/panier";
import { Compteur } from "./Boutons";
import { Icone } from "./Icone";

export type Article = { produit: Produit; n: number };
export function compter(quantites: Record<string, number>, produits: Record<string, Produit>) {
  const articles: Article[] = Object.entries(quantites)
    .filter(([id]) => produits[id])
    .map(([id, n]) => ({ produit: produits[id], n }));
  const la = articles.filter((a) => a.produit.prix !== null);
  const total = la.reduce((t, a) => t + a.produit.prix! * a.n, 0);
  const avant = la.reduce((t, a) => t + a.produit.habitude! * a.n, 0);
  return { articles, total, ecart: avant ? Math.round((total / avant - 1) * 100) : 0 };
}
export const direEcart = (e: number) => (Math.abs(e) < 3 ? t("comme d'habitude", "same as usual") : e < 0 ? t(`${-e} % de moins que d'habitude`, `${-e}% less than usual`) : t(`${e} % de plus que d'habitude`, `${e}% more than usual`));
const combien = (p: Produit) => (n: number) => `${decimal(n)} ${p.unite === "kg" ? "kg" : n >= 2 ? t("bottes", "bunches") : t("botte", "bunch")}`;

/** Le panier reste au bas de l'écran dès qu'il contient quelque chose. Il s'ouvre en feuille, et se ferme en la tirant. */
export function Panier({ etal }: { etal: Etal }) {
  const { panier: quantites } = useMemoire();
  const { articles, total, ecart } = compter(quantites, etal.produits);
  const [etat, setEtat] = useState<"ferme" | "ouvert" | "part">("ferme");
  const [vide, setVide] = useState<Record<string, number> | null>(null);
  const feuille = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const fin = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fermer = () => {
    setEtat("part");
    clearTimeout(fin.current);
    fin.current = setTimeout(() => {
      setEtat("ferme");
      setVide(null);
      bouton.current?.focus({ preventScroll: true });
    }, 160);
  };
  const tirer = useTirer(feuille, fermer);
  useEffect(() => () => clearTimeout(fin.current), []);
  useEffect(() => {
    if (etat === "ouvert") feuille.current?.focus({ preventScroll: true });
  }, [etat]);
  if (articles.length === 0 && etat === "ferme") return null;
  return (
    <>
      <button ref={bouton} type="button" className="panier" aria-haspopup="dialog" onClick={() => setEtat("ouvert")}>
        <Sac taille={44} />
        <span className="panier__nom">
          {t("Ton panier", "Your basket")}
          <small>{Math.abs(ecart) < 3 ? t("comme d'habitude", "same as usual") : t(`${Math.abs(ecart)} % ${ecart < 0 ? "moins" : "plus"} cher`, `${Math.abs(ecart)}% ${ecart < 0 ? "cheaper" : "more"}`)}</small>
        </span>
        <span key={total.toFixed(2)} className="panier__total net">
          {lires(total)} {t("lires", "lira")}
        </span>
      </button>
      {etat !== "ferme" && (
        <>
          <span aria-hidden="true" className={`voile ${etat === "part" ? "part" : ""}`} onClick={fermer} />
          <div ref={feuille} role="dialog" aria-modal="true" aria-label={t("Ton panier", "Your basket")} tabIndex={-1} className={`feuille ${etat === "part" ? "part" : ""}`} onKeyDown={(e) => e.key === "Escape" && fermer()}>
            <div className="poignee" {...tirer}>
              <h2>{t("Ton panier", "Your basket")}</h2>
              <button type="button" aria-label={t("Fermer", "Close")} onClick={fermer} className="rond">
                <Icone nom="fermer" />
              </button>
            </div>
            {articles.length === 0 && <p className="feuille__vide">{t("Il est vide. Touche un « plus » sur l'étal pour le remplir.", "It is empty. Tap a plus sign on the stall to fill it.")}</p>}
            <ul>
              {articles.map(({ produit: p, n }) => (
                <li key={p.id}>
                  <Piece id={p.id} taille={48} />
                  <span className="panier__nom">
                    {p.nom}
                    <small className={`ton-${p.ton}`}>{p.prix === null ? p.dit : `${lires(p.prix * n)} ${t("lires", "lira")}, ${p.dit}`}</small>
                  </span>
                  <Compteur nom={p.nom} valeur={n} min={0} max={20} pas={p.unite === "kg" ? 0.5 : 1} unite={combien(p)} surChange={(v) => panier.mettre(p.id, v)} />
                </li>
              ))}
            </ul>
            <div className="feuille__bas">
              <p>
                <strong>
                  {lires(total)} {t("lires", "lira")}
                </strong>
                {articles.length > 0 && direEcart(ecart)}
              </p>
              {articles.length > 0 ? (
                <button
                  type="button"
                  className="bouton bouton-contour"
                  onClick={() => {
                    setVide(quantites);
                    panier.remplacer({});
                  }}
                >
                  {t("Vider", "Empty")}
                </button>
              ) : (
                vide && (
                  <button type="button" className="bouton bouton-contour" onClick={() => panier.remplacer(vide)}>
                    <Icone nom="defaire" taille={20} />
                    {t("Le remettre", "Put it back")}
                  </button>
                )
              )}
            </div>
            <p className="feuille__note">{t("Au prix de gros. Au marché, compte en plus la marge du marchand.", "Wholesale prices. At the market, add the seller's margin.")}</p>
          </div>
        </>
      )}
    </>
  );
}
