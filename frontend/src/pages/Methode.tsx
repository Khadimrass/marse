import { useQuery } from "@tanstack/react-query";
import { lireMethode, type Mesures } from "../lib/api";
import { Etat } from "./Etat";

const milliers = (n: number) => n.toLocaleString("fr-FR");
const v = (n: number) => String(n).replace(".", ",");
const NOMS = { pareil: "Le prix ne bougera pas", saisonnier: "Comme les autres années", modele: "Marsé" } as const;

/** Ce que valent les prévisions, dit franchement, que le modèle gagne ou non. */
export function verdict(m: Mesures): string {
  const g = m.gain.pareil;
  if (g.bas > 0) return `Sur ces années, Marsé se trompe ${v(g.milieu)} % de moins que la règle « le prix ne bougera pas ». En retirant au hasard des trimestres, ce gain reste entre ${v(g.bas)} et ${v(g.haut)} %.`;
  if (g.milieu > 0) return `Marsé se trompe ${v(g.milieu)} % de moins que la règle « le prix ne bougera pas », mais l'écart est trop petit pour en être sûr : il va de ${v(g.bas)} à ${v(g.haut)} % selon les trimestres.`;
  return "Marsé ne fait pas mieux que la règle « le prix ne bougera pas ». La fourchette reste utile, pas la direction.";
}

function Preuves({ m, noms }: { m: Mesures; noms: Record<string, string> }) {
  const max = Math.max(...Object.values(m.erreur_moyenne));
  const rang = Object.entries(m.gain_produit).sort((a, b) => b[1] - a[1]);
  const forts = rang.slice(0, 3).map(([p]) => noms[p].toLowerCase());
  const faibles = rang.filter(([, g]) => g < 0).map(([p]) => noms[p].toLowerCase());
  return (
    <>
      <p>
        J'ai rejoué le passé : pour chaque année de {m.tests[0]} à {m.tests.at(-1)}, le modèle n'a vu que les prix d'avant. Cela fait {milliers(m.previsions)} prévisions, d'une à huit semaines d'avance, comparées à deux règles simples.
      </p>
      <h3>Erreur moyenne, en pourcentage du prix</h3>
      <ul className="mesures">
        {(["pareil", "saisonnier", "modele"] as const).map((k) => (
          <li key={k} className={k === "modele" ? "est-marse" : ""}>
            <span>{NOMS[k]}</span>
            <i style={{ width: `${(m.erreur_moyenne[k] / max) * 100}%` }} />
            <b>{v(m.erreur[k])} %</b>
          </li>
        ))}
      </ul>
      <p>{verdict(m)}</p>
      <p>
        Quand un prix bouge de plus de 10 %, Marsé donne le bon sens {v(m.sens.modele)} fois sur 100. Dire « ça va monter » à chaque fois en donnerait {v(m.sens.hausse)}, à cause de l'inflation. La fourchette annoncée à 80 % contient le vrai prix {v(m.fourchette)} fois sur 100.
      </p>
      <p>
        La prévision aide surtout pour {forts.join(", ")}.{faibles.length > 0 && ` Elle fait pire que « rien ne bouge » pour ${faibles.join(", ")} : la page de ces produits le rappelle.`}
      </p>
    </>
  );
}

export function Methode() {
  const requete = useQuery({ queryKey: ["methode"], queryFn: lireMethode });
  const m = requete.data;
  return (
    <>
      <div className="mur">
        <div className="large methode__tete">
          <h1 className="masque">
            <span>D'où viennent les prix, et ce que vaut la prévision</span>
          </h1>
        </div>
        <div aria-hidden="true" className="planche" style={{ height: 21 }} />
      </div>
      {!m ? (
        <Etat requete={requete} rate="" />
      ) : (
        <div className="large page methode">
          <section>
            <h2>Les prix</h2>
            <p>
              La mairie d'İzmir publie chaque jour les prix de sa halle, où les marchands se fournissent. Marsé en a gardé {milliers(m.prix)}, relevés pendant {milliers(m.jours)} jours depuis {m.debut}, pour {m.produits} fruits et légumes. Le dernier bulletin date du {m.date_dite}.
            </p>
          </section>
          <section>
            <h2>La cagette</h2>
            <p>Son remplissage compare le prix du jour au prix médian des douze derniers mois. Cinq rangées : au moins 40 % moins cher. Trois : comme d'habitude. Une seule : plus de moitié plus cher.</p>
          </section>
          <section>
            <h2>La prévision</h2>
            <p>Le modèle regarde les derniers mouvements du prix, ce qu'il a fait à la même époque les autres années, et l'inflation du panier entier. Il annonce une fourchette, pas un chiffre sûr.</p>
            {m.mesures ? <Preuves m={m.mesures} noms={m.noms} /> : <p>Les mesures ne sont pas encore publiées.</p>}
          </section>
          <section>
            <h2>Ce que Marsé ne sait pas</h2>
            <ul className="liste">
              <li>Le prix sur ton marché : la halle vend en gros, et le marchand ajoute sa marge. Regarde le sens, pas le chiffre exact.</li>
              <li>Le prix ailleurs qu'à İzmir. Les grandes tendances se suivent en Turquie, mais je n'ai pas mesuré à quel point.</li>
              <li>La qualité, l'origine et le bio : la halle ne les publie pas.</li>
              <li>L'inflation dans la cagette : quand tous les prix montent, un produit paraît un peu cher face à ses douze derniers mois, même s'il suit seulement les autres.</li>
              <li>La viande, le riz et l'huile : ils ne passent pas par cette halle.</li>
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
