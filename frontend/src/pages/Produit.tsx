import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Action, Bascule } from "../composants/Boutons";
import { Courbe } from "../composants/Courbe";
import { Icone } from "../composants/Icone";
import { Cagette } from "../dessins/Cagette";
import { Lampe, Piece, Planche } from "../dessins/Decor";
import { type Fiche, lireProduit } from "../lib/api";
import { COURTS, de, enPhrase, environ, lires, majuscule, MOIS } from "../lib/mots";
import { panier, useMemoire } from "../lib/panier";
import { Etat } from "./Etat";

/** Le prix, et ce qu'il vaut. */
export function phrasePrix(f: Fiche): string {
  if (f.prix === null) return f.vu ? `Pas à la halle en ce moment. Son dernier prix date du ${f.vu}.` : "Pas à la halle en ce moment.";
  const prix = `${lires(f.prix)} lires ${f.unite === "kg" ? "le kilo" : "la botte"}`;
  if (f.record) return `${prix}, son prix le plus ${f.record} depuis un an.`;
  return `${prix}, ${enPhrase(f.dit)}.`;
}

/** Hier et demain, en deux phrases. Une fourchette qui contient le prix du jour n'annonce ni hausse ni baisse. */
export function phraseSuite(f: Fiche): string {
  const il = f.feminin ? "elle" : "il";
  const mots: string[] = [];
  if (f.prix !== null && f.il_y_a_un_mois !== null) mots.push(Math.abs(f.il_y_a_un_mois / f.prix - 1) < 0.05 ? `Il y a un mois, ${il} valait à peu près la même chose.` : `Il y a un mois, ${il} en valait ${lires(f.il_y_a_un_mois)}.`);
  const s = f.suite.find((x) => x.h === 4);
  if (s && f.prix !== null) mots.push(`Dans quatre semaines, on l'attend autour de ${environ(s.milieu)} lires, entre ${environ(s.bas)} et ${environ(s.haut)}.`);
  return mots.join(" ");
}

export function phraseMois(f: Fiche): string {
  const [a, b] = f.bons_mois;
  if (a === undefined) return "";
  return b === undefined ? `Le bon moment, c'est ${MOIS[a]}` : `Le bon moment, c'est ${MOIS[a]} et ${MOIS[b]}`;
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
        Prix habituel de chaque mois, sur les dix dernières années complètes. {fois >= 1.3 ? `Au plus haut, en ${MOIS[pire]}, ${f.feminin ? "elle" : "il"} coûte ${fois >= 1.9 ? `${String(Math.round(fois * 2) / 2).replace(".", ",")} fois plus` : `${Math.round((fois - 1) * 100)} % de plus`}.` : "La différence est petite : ce n'est pas la saison qui fait son prix."}
      </p>
      <ol className="moment__barres">
        {f.mois.map((m, i) => (
          <li key={COURTS[i]} className={f.bons_mois.includes(i) ? "est-bon" : ""}>
            {m === null ? <em>rien</em> : <i style={{ height: `calc((100% - 27px) * ${(m / max).toFixed(3)})` }} />}
            <span>{COURTS[i]}</span>
            <span className="hors-ecran">{m === null ? "pas à la halle" : `${Math.round(m * 100)} pour 100 en moyenne`}</span>
          </li>
        ))}
      </ol>
      <Planche haut={8} />
    </section>
  );
}

export function Produit() {
  const { id = "" } = useParams();
  const requete = useQuery({ queryKey: ["produit", id], queryFn: () => lireProduit(id) });
  const { suivis } = useMemoire();
  const f = requete.data;
  if (!f) return <Etat requete={requete} rate="Marsé ne suit pas ce produit. Reviens à l'étal pour voir les autres." />;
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
              L'étal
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
                <Action ton="clair" texte="Mettre au panier" fait="C'est dedans" faire={() => panier.ajouter(f.id)} />
                <Bascule
                  ton="contour"
                  oui={f.id in suivis}
                  avant={
                    <>
                      <Icone nom="suivre" taille={20} />
                      Suivre son prix
                    </>
                  }
                  apres="Prix suivi"
                  surChange={(oui) => panier.suivre(f.id, oui ? f.prix : null)}
                />
              </div>
            )}
            {f.id in suivis && <p className="net fiche__suivi">S'il baisse de 10 %, l'étal te le dira en premier à ta prochaine visite, sur cet appareil.</p>}
          </div>
        </div>
        <Planche haut={21} />
      </div>
      <div className="large page">
        <section className="ardoise">
          <div className="ardoise__titre">
            <h2>{f.suite.length ? "Un an de prix, et la suite" : "Un an de prix"}</h2>
            <ul className="legende">
              {f.habitude !== null && (
                <li>
                  <i className="legende__habitude" />
                  prix d'habitude : {lires(f.habitude)}
                </li>
              )}
              {f.suite.length > 0 && (
                <li>
                  <i className="legende__suite" />
                  prévision, et la zone où il devrait rester 8 fois sur 10
                </li>
              )}
            </ul>
          </div>
          <Courbe serie={f.serie} suite={f.suite} habitude={f.habitude} nom={de(f.des)} />
          {f.suite.length > 0 && f.gain !== null && f.gain < 1 && <p className="ardoise__note">Pour {f.le}, la prévision n'a pas fait mieux que « le prix ne bougera pas » ces dernières années. Prends-la avec prudence.</p>}
        </section>
        <div className="deux">
          {f.bons_mois.length > 0 && <Mois f={f} />}
          <div className="fiche__cote">
            {f.remplace.length > 0 && (
              <section>
                <h2>Pour {f.feminin ? "la" : "le"} remplacer</h2>
                <p className="doux">{f.present ? "Moins chers au kilo aujourd'hui." : "À la halle aujourd'hui."}</p>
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
                <h2>{majuscule(f.le)} dans un plat</h2>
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
