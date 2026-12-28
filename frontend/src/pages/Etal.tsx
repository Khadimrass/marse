import type { UseQueryResult } from "@tanstack/react-query";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Article } from "../composants/Article";
import { Lampe, Piece, Planche } from "../dessins/Decor";
import type { Etal as TEtal, Produit } from "../lib/api";
import { t } from "../lib/langue";
import { de, lires } from "../lib/mots";
import { useMemoire } from "../lib/panier";
import { Etat } from "./Etat";

/** Le titre dit quoi faire aujourd'hui. Il change avec les prix, et n'invente pas d'affaire les jours où il n'y en a pas. */
export function titre(e: TEtal): string {
  const mieux = e.produits[e.affaires[0]];
  const pire = e.eviter ? e.produits[e.eviter] : null;
  const debut = mieux && mieux.ratio! <= 0.9 ? t(`Remplis ton panier ${de(mieux.des)}`, `Fill your basket with ${mieux.des}`) : t("Pas de bonne affaire aujourd'hui", "No bargains today");
  return pire ? t(`${debut}, laisse ${pire.le}`, `${debut}, skip the ${pire.le}`) : debut;
}

/** Les produits suivis qui coûtent au moins 10 % de moins que le jour où on a commencé à les suivre. */
export const baisses = (suivis: Record<string, number>, produits: Record<string, Produit>) =>
  Object.entries(suivis).flatMap(([id, avant]) => {
    const p = produits[id];
    return p?.prix && p.prix <= avant * 0.9 ? [{ p, avant }] : [];
  });

export function Etal({ requete }: { requete: UseQueryResult<TEtal> }) {
  const { suivis } = useMemoire();
  const e = requete.data;
  if (!e) return <Etat requete={requete} rate="" />;
  return (
    <>
      <div className="mur">
        <div className="large vitrine">
          <div className="vitrine__texte">
            <h1 className="masque">
              <span>{titre(e)}</span>
            </h1>
            <p>{t(`Halle d'İzmir, ${e.date_dite}. Prix de gros en lires, avant la marge du marchand.`, `İzmir wholesale market, ${e.date_dite}. Prices in Turkish lira, before the seller's margin.`)}</p>
            {baisses(suivis, e.produits).map(({ p, avant }) => (
              <Link key={p.id} to={`/produit/${p.id}`} className="baisse">
                <Piece id={p.id} taille={44} />
                <span>
                  <strong>{t(`${p.nom} : le prix a baissé.`, `${p.nom}: the price has dropped.`)}</strong> {t(`${lires(avant)} lires quand tu as commencé à le suivre, ${lires(p.prix!)} aujourd'hui.`, `${lires(avant)} lira when you started tracking it, ${lires(p.prix!)} today.`)}
                </span>
              </Link>
            ))}
          </div>
          <section className="ilot" aria-labelledby="ilot">
            <Lampe />
            <h2 id="ilot">{t("Les bonnes affaires du jour", "Today's best buys")}</h2>
            <div className="ilot__articles">
              {e.affaires.map((id) => (
                <Article key={id} produit={e.produits[id]} bois={21} />
              ))}
            </div>
          </section>
        </div>
        <Planche haut={21} />
      </div>
      <div className="large page">
        <p className="lecture">{t("Plus la cagette est remplie, moins le produit est cher par rapport à ses douze derniers mois. Une cagette presque vide : mieux vaut attendre.", "The fuller the crate, the cheaper the product compared with its last twelve months. A nearly empty crate means you should wait.")}</p>
        {e.rayons.map((r) => (
          <section key={r.id} className="rayon" aria-labelledby={`rayon-${r.id}`}>
            <div className="rayon__titre">
              <h2 id={`rayon-${r.id}`}>{r.nom}</h2>
              <span>{r.texte}</span>
            </div>
            <div className="etagere" style={{ "--n": r.produits.length } as CSSProperties}>
              {r.produits.map((id) => (
                <Article key={id} produit={e.produits[id]} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
