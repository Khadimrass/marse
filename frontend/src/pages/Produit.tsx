import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Action, Bascule } from "../composants/Boutons";
import { Courbe } from "../composants/Courbe";
import { Icone } from "../composants/Icone";
import { Cagette } from "../dessins/Cagette";
import { Lampe, Piece, Planche } from "../dessins/Decor";
import { type Fiche, lireProduit } from "../lib/api";
import { langue, t } from "../lib/langue";
import { courts, de, decimal, enPhrase, environ, lires, majuscule, mois } from "../lib/mots";
import { panier, useMemoire } from "../lib/panier";
import { Etat } from "./Etat";

/** Le prix, et ce qu'il vaut. */
export function phrasePrix(f: Fiche): string {
  if (f.prix === null) return f.vu ? t(`Pas à la halle en ce moment. Son dernier prix date du ${f.vu}.`, `Not at the market right now. Last priced on ${f.vu}.`) : t("Pas à la halle en ce moment.", "Not at the market right now.");
  const prix = `${lires(f.prix)} ${f.unite === "kg" ? t("lires le kilo", "lira a kilo") : t("lires la botte", "lira a bunch")}`;
  if (f.record) return t(`${prix}, son prix le plus ${f.record} depuis un an.`, `${prix}, its ${f.record === "haut" ? "highest" : "lowest"} price in a year.`);
  return `${prix}, ${enPhrase(f.dit)}.`;
}

/** Hier et demain, en deux phrases. Une fourchette qui contient le prix du jour n'annonce ni hausse ni baisse. */
export function phraseSuite(f: Fiche): string {
  const il = f.feminin ? "elle" : "il";
  const mots: string[] = [];
  if (f.prix !== null && f.il_y_a_un_mois !== null) mots.push(Math.abs(f.il_y_a_un_mois / f.prix - 1) < 0.05 ? t(`Il y a un mois, ${il} valait à peu près la même chose.`, "A month ago the price was about the same.") : t(`Il y a un mois, ${il} en valait ${lires(f.il_y_a_un_mois)}.`, `A month ago it was ${lires(f.il_y_a_un_mois)}.`));
  const s = f.suite.find((x) => x.h === 4);
  if (s && f.prix !== null) mots.push(t(`Dans quatre semaines, on l'attend autour de ${environ(s.milieu)} lires, entre ${environ(s.bas)} et ${environ(s.haut)}.`, `In four weeks we expect around ${environ(s.milieu)} lira, between ${environ(s.bas)} and ${environ(s.haut)}.`));
  return mots.join(" ");
}

export function phraseMois(f: Fiche): string {
  const [a, b] = f.bons_mois;
  if (a === undefined) return "";
  const quand = b === undefined ? mois()[a] : `${mois()[a]} ${t("et", "and")} ${mois()[b]}`;
  return t(`Le bon moment, c'est ${quand}`, `The best time is ${quand}`);
}

function Mois({ f }: { f: Fiche }) {
  const max = Math.max(...f.mois.map((m) => m ?? 0));
  const pire = f.mois.indexOf(max);
  const bon = f.mois[f.bons_mois[0]]!;
  const fois = max / Math.min(...f.bons_mois.map((m) => f.mois[m]!));
  if (!bon) return null;
  return (
    <section className="moment">
      <h2>{phraseMois(f)}</h2>
      <p className="doux">
        {t("Prix habituel de chaque mois, sur les dix dernières années complètes.", "Usual price for each month, over the last ten full years.")}{" "}
        {fois < 1.3
          ? t("La différence est petite : ce n'est pas la saison qui fait son prix.", "The difference is small: the season does not drive its price.")
          : t(`Au plus haut, en ${mois()[pire]}, ${f.feminin ? "elle" : "il"} coûte ${fois >= 1.9 ? `${decimal(Math.round(fois * 2) / 2)} fois plus` : `${Math.round((fois - 1) * 100)} % de plus`}.`, `At its peak, in ${mois()[pire]}, it costs ${fois >= 1.9 ? `${Math.round(fois * 2) / 2} times as much` : `${Math.round((fois - 1) * 100)}% more`}.`)}
      </p>
      <ol className="moment__barres">
        {f.mois.map((m, i) => (
          <li key={i} className={f.bons_mois.includes(i) ? "est-bon" : ""}>
            {m === null ? <em>{t("rien", "none")}</em> : <i style={{ height: `calc((100% - 27px) * ${(m / max).toFixed(3)})` }} />}
            <span>{courts()[i]}</span>
            <span className="hors-ecran">{m === null ? t("pas à la halle", "not at the market") : t(`${Math.round(m * 100)} pour 100 en moyenne`, `${Math.round(m * 100)} for an average of 100`)}</span>
          </li>
        ))}
      </ol>
      <Planche haut={8} />
    </section>
  );
}

export function Produit() {
  const { id = "" } = useParams();
  const l = langue();
  const requete = useQuery({ queryKey: ["produit", id, l], queryFn: () => lireProduit(id), placeholderData: (avant, q) => (q?.queryKey[1] === id ? avant : undefined) });
  const { suivis } = useMemoire();
  const f = requete.data;
  if (!f) return <Etat requete={requete} rate={t("Marsé ne suit pas ce produit. Reviens à l'étal pour voir les autres.", "Marsé does not track this product. Go back to the stall to see the others.")} />;
  return (
    <>
      <div className="mur">
        <div className="large fiche">
          <div className="fiche__cagette">
            <Lampe />
            <div data-grand>
              <Cagette id={f.id} niveau={f.niveau} prix={f.prix} />
            </div>
          </div>
          <div className="fiche__texte">
            <Link to="/" className="retour">
              <Icone nom="retour" taille={20} />
              {t("L'étal", "The stall")}
            </Link>
            <h1 className="masque">
              <span>{f.nom}</span>
            </h1>
            <p lang="tr" className="fiche__turc">
              {f.turc}
            </p>
            <p className="fiche__prix">{phrasePrix(f)}</p>
            <p className="fiche__suite">{phraseSuite(f)}</p>
            {f.prix !== null && (
              <div className="fiche__boutons">
                <Action ton="clair" texte={t("Mettre au panier", "Add to basket")} fait={t("C'est dedans", "Added")} faire={() => panier.ajouter(f.id)} />
                <Bascule
                  ton="contour"
                  oui={f.id in suivis}
                  avant={
                    <>
                      <Icone nom="suivre" taille={20} />
                      {t("Suivre son prix", "Track its price")}
                    </>
                  }
                  apres={t("Prix suivi", "Price tracked")}
                  surChange={(oui) => panier.suivre(f.id, oui ? f.prix : null)}
                />
              </div>
            )}
            {f.id in suivis && <p className="net fiche__suivi">{t("S'il baisse de 10 %, l'étal te le dira en premier à ta prochaine visite, sur cet appareil.", "If it drops by 10%, the stall will tell you first on your next visit, on this device.")}</p>}
          </div>
        </div>
        <Planche haut={21} />
      </div>
      <div className="large page">
        <section className="ardoise">
          <div className="ardoise__titre">
            <h2>{f.suite.length ? t("Un an de prix, et la suite", "A year of prices, and what comes next") : t("Un an de prix", "A year of prices")}</h2>
            <ul className="legende">
              {f.habitude !== null && (
                <li>
                  <i className="legende__habitude" />
                  {t("prix d'habitude :", "usual price:")} {lires(f.habitude)}
                </li>
              )}
              {f.suite.length > 0 && (
                <li>
                  <i className="legende__suite" />
                  {t("prévision, et la zone où il devrait rester 8 fois sur 10", "forecast, and the range it should stay in 8 times out of 10")}
                </li>
              )}
            </ul>
          </div>
          <Courbe serie={f.serie} suite={f.suite} habitude={f.habitude} nom={de(f.des)} />
          {f.suite.length > 0 && f.gain !== null && f.gain < 1 && <p className="ardoise__note">{t(`Pour ${f.le}, la prévision n'a pas fait mieux que « le prix ne bougera pas » ces dernières années. Prends-la avec prudence.`, `For ${f.le}, the forecast has not beaten "the price will not move" in recent years. Take it with caution.`)}</p>}
        </section>
        <div className="deux">
          {f.bons_mois.length > 0 && <Mois f={f} />}
          <div className="fiche__cote">
            {f.remplace.length > 0 && (
              <section>
                <h2>{t(`Pour ${f.feminin ? "la" : "le"} remplacer`, "What to use instead")}</h2>
                <p className="doux">{f.present ? t("Moins chers au kilo aujourd'hui.", "Cheaper per kilo today.") : t("À la halle aujourd'hui.", "At the market today.")}</p>
                <ul className="voisins">
                  {f.remplace.map((v) => (
                    <li key={v.id}>
                      <Link to={`/produit/${v.id}`}>
                        <Piece id={v.id} taille={48} />
                        <span>
                          <strong>{v.nom}</strong>
                          <small className="doux">{enPhrase(v.dit)}</small>
                        </span>
                        <b>{lires(v.prix)}</b>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {f.plats.length > 0 && (
              <section>
                <h2>{t(`${majuscule(f.le)} dans un plat`, `Dishes with ${f.le}`)}</h2>
                <ul className="pastilles">
                  {f.plats.map((p) => (
                    <li key={p.id}>
                      <Link to={`/plats/${p.id}`} className="bouton bouton-contour">
                        {p.nom}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
