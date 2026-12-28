import { useQuery } from "@tanstack/react-query";
import { lireMethode, type Mesures } from "../lib/api";
import { langue, t } from "../lib/langue";
import { decimal as v } from "../lib/mots";
import { Etat } from "./Etat";

const milliers = (n: number) => n.toLocaleString(t("fr-FR", "en-GB"));
const nom = (k: "pareil" | "saisonnier" | "modele") => ({ pareil: t("Le prix ne bougera pas", "The price will not move"), saisonnier: t("Comme les autres années", "Same as past years"), modele: "Marsé" })[k];

/** Ce que valent les prévisions, dit franchement, que le modèle gagne ou non. */
export function verdict(m: Mesures): string {
  const g = m.gain.pareil;
  if (langue() === "en") {
    if (g.bas > 0) return `Over these years, Marsé makes errors ${g.milieu}% smaller than the rule "the price will not move". Depending on which quarters are drawn at random, that gain runs from ${g.bas} to ${g.haut}%, 95 times out of 100.`;
    if (g.milieu > 0) return `Marsé makes errors ${g.milieu}% smaller than the rule "the price will not move", but the gap is too small to be sure: it runs from ${g.bas} to ${g.haut}% depending on the quarters.`;
    return 'Marsé does no better than the rule "the price will not move". The range is still useful, the direction is not.';
  }
  if (g.bas > 0) return `Sur ces années, Marsé se trompe ${v(g.milieu)} % de moins que la règle « le prix ne bougera pas ». Selon les trimestres qu'on tire au hasard, ce gain va de ${v(g.bas)} à ${v(g.haut)} %, 95 fois sur 100.`;
  if (g.milieu > 0) return `Marsé se trompe ${v(g.milieu)} % de moins que la règle « le prix ne bougera pas », mais l'écart est trop petit pour en être sûr : il va de ${v(g.bas)} à ${v(g.haut)} % selon les trimestres.`;
  return "Marsé ne fait pas mieux que la règle « le prix ne bougera pas ». La fourchette reste utile, pas la direction.";
}

function Preuves({ m, noms }: { m: Mesures; noms: Record<string, string> }) {
  const max = Math.max(...Object.values(m.erreur_moyenne));
  const rang = Object.entries(m.gain_produit).sort((a, b) => b[1] - a[1]);
  const forts = rang.slice(0, 3).map(([p]) => noms[p]);
  const faibles = rang.filter(([, g]) => g < 0).map(([p]) => noms[p]);
  return (
    <>
      <p>
        {t(`J'ai rejoué le passé : pour chaque année de ${m.tests[0]} à ${m.tests.at(-1)}, le modèle n'a vu que les prix d'avant. Cela fait ${milliers(m.previsions)} prévisions, d'une à huit semaines d'avance, comparées à deux règles simples.`, `I replayed the past: for each year from ${m.tests[0]} to ${m.tests.at(-1)}, the model only saw earlier prices. That makes ${milliers(m.previsions)} forecasts, one to eight weeks ahead, compared with two simple rules.`)}
      </p>
      <h3>{t("Erreur moyenne, en pourcentage du prix", "Average error, as a percentage of the price")}</h3>
      <ul className="mesures">
        {(["pareil", "saisonnier", "modele"] as const).map((k) => (
          <li key={k} className={k === "modele" ? "est-marse" : ""}>
            <span>{nom(k)}</span>
            <i style={{ width: `${(m.erreur_moyenne[k] / max) * 100}%` }} />
            <b>{v(m.erreur[k])}
              {t(" %", "%")}</b>
          </li>
        ))}
      </ul>
      <p>{verdict(m)}</p>
      <p>
        {t(`Quand un prix bouge de plus de 10 %, Marsé donne le bon sens ${v(m.sens.modele)} fois sur 100. Dire « ça va monter » à chaque fois en donnerait ${v(m.sens.hausse)}, à cause de l'inflation. La fourchette annoncée à 80 % contient le vrai prix ${v(m.fourchette)} fois sur 100.`, `When a price moves by more than 10%, Marsé gets the direction right ${m.sens.modele} times out of 100. Always saying "it will go up" would score ${m.sens.hausse}, because of inflation. The 80% range contains the true price ${m.fourchette} times out of 100.`)}
      </p>
      <p>
        {t(`La prévision aide surtout pour ${forts.join(", ")}.`, `The forecast helps most with ${forts.join(", ")}.`)}
        {faibles.length > 0 && t(` Elle fait pire que « le prix ne bougera pas » pour ${faibles.join(", ")} : la page de ces produits le rappelle.`, ` It does worse than "the price will not move" for ${faibles.join(", ")}: their pages say so.`)}
      </p>
    </>
  );
}

export function Methode() {
  const requete = useQuery({ queryKey: ["methode", langue()], queryFn: lireMethode });
  const m = requete.data;
  return (
    <>
      <div className="mur">
        <div className="large methode__tete">
          <h1 className="masque">
            <span>{t("D'où viennent les prix, et ce que vaut la prévision", "Where the prices come from, and how good the forecast is")}</span>
          </h1>
        </div>
        <div aria-hidden="true" className="planche" style={{ height: 21 }} />
      </div>
      {!m ? (
        <Etat requete={requete} rate="" />
      ) : (
        <div className="large page methode">
          <section>
            <h2>{t("Les prix", "The prices")}</h2>
            <p>
              {t(`La mairie d'İzmir publie chaque jour les prix de sa halle, où les marchands se fournissent. Marsé en a gardé ${milliers(m.prix)}, relevés pendant ${milliers(m.jours)} jours depuis ${m.debut}, pour ${m.produits} fruits et légumes. Le dernier bulletin date du ${m.date_dite}.`, `The city of İzmir publishes daily prices from its wholesale market, where sellers buy their stock. Marsé has kept ${milliers(m.prix)} of them, recorded over ${milliers(m.jours)} days since ${m.debut}, for ${m.produits} fruits and vegetables. The latest bulletin is from ${m.date_dite}.`)}
            </p>
          </section>
          <section>
            <h2>{t("La cagette", "The crate")}</h2>
            <p>{t("Son remplissage compare le prix du jour au prix médian des douze derniers mois. Cinq rangées : au moins 40 % moins cher. Trois : comme d'habitude. Une seule : plus de moitié plus cher.", "How full it is compares today's price with the median of the last twelve months. Five rows: at least 40% cheaper. Three: same as usual. One: over 50% more expensive.")}</p>
          </section>
          <section>
            <h2>{t("La prévision", "The forecast")}</h2>
            <p>{t("Le modèle regarde les derniers mouvements du prix, ce qu'il a fait à la même époque les autres années, et l'inflation du panier entier. Il annonce une fourchette, pas un chiffre sûr.", "The model looks at recent price moves, at what the price did at the same time in past years, and at inflation across the whole basket. It gives a range, not a certain figure.")}</p>
            {m.mesures ? <Preuves m={m.mesures} noms={m.noms} /> : <p>{t("Les mesures ne sont pas encore publiées.", "The results are not published yet.")}</p>}
          </section>
          <section>
            <h2>{t("Ce que Marsé ne sait pas", "What Marsé does not know")}</h2>
            <ul className="liste">
              <li>{t("Le prix sur ton marché : la halle vend en gros, et le marchand ajoute sa marge. Regarde le sens, pas le chiffre exact.", "The price at your local market: these are wholesale prices, and sellers add their margin. Look at the direction, not the exact figure.")}</li>
              <li>{t("Le prix ailleurs qu'à İzmir : je n'ai pas mesuré si les autres villes suivent la même pente.", "Prices outside İzmir: I have not measured whether other cities follow the same trend.")}</li>
              <li>{t("La qualité, l'origine et le bio : la halle ne les publie pas.", "Quality, origin and organic labels: the market does not publish them.")}</li>
              <li>{t("L'inflation dans la cagette : quand tous les prix montent, un produit paraît un peu cher face à ses douze derniers mois, même s'il suit seulement les autres.", "Inflation in the crate: when all prices rise, a product looks a bit expensive against its last twelve months even if it only follows the others.")}</li>
              <li>{t("La viande, le riz et l'huile : ils ne passent pas par cette halle.", "Meat, rice and oil: they do not go through this market.")}</li>
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
