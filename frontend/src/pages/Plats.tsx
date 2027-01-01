import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Action, Compteur } from "../composants/Boutons";
import { COULEURS, Cout } from "../composants/Cout";
import { Icone } from "../composants/Icone";
import { Menu } from "../composants/Menu";
import { Cagette } from "../dessins/Cagette";
import { Planche } from "../dessins/Decor";
import { lirePlat, lirePlats, type Plat, type PlatCourt } from "../lib/api";
import { langue, t } from "../lib/langue";
import { lires, quantite } from "../lib/mots";
import { panier, useMemoire } from "../lib/panier";
import { Etat } from "./Etat";

/** « le thiéboudienne » donne « du thiéboudienne » ; « la » et « l' » gardent leur article. */
const deLe = (nom: string) => (nom.startsWith("le ") ? `du ${nom.slice(3)}` : `de ${nom}`);

const FOIS: [number, string, string][] = [
  [1.35, "un peu plus", "a bit more than"],
  [1.75, "moitié plus", "half as much again as"],
  [2.3, "deux fois plus", "twice as much as"],
  [2.75, "deux fois et demie plus", "two and a half times as much as"],
  [3.5, "trois fois plus", "three times as much as"],
  [Infinity, "plus de trois fois plus", "over three times as much as"],
];
/** Le titre compare à la semaine de l'année où ces légumes coûtaient le moins, et le dit. Le poisson, le riz et la viande ne sont pas suivis. */
export function titrePlat(p: Plat): string {
  if (p.essentiel) return t(`Pas de ${p.essentiel.toLowerCase()} à la halle : ce n'est pas le moment ${deLe(p.le)}`, `No ${p.essentiel.toLowerCase()} at the market: not the time for ${p.le}`);
  const x = p.plus_bas ? p.total / p.plus_bas.total : 1;
  const nom = t(`Les légumes ${deLe(p.le)}`, `The vegetables for ${p.le}`);
  if (x < 1.12) return t(`${nom} sont à leur prix le plus bas de l'année`, `${nom} are at their lowest price of the year`);
  const [, fr, en] = FOIS.find(([seuil]) => x < seuil)!;
  return t(`${nom} coûtent ${fr} qu'à leur plus bas, ${p.plus_bas!.quand}`, `${nom} cost ${en} at their lowest, ${p.plus_bas!.quand}`);
}
export function phrasePlat(p: Plat): string {
  const la = p.lignes.filter((l) => l.cout !== null);
  if (!la.length) return t("Aucun de ses légumes n'est à la halle en ce moment.", "None of its vegetables are at the market right now.");
  if (p.essentiel && langue() === "en") return `You would need frozen or dried ${p.essentiel.toLowerCase()}, which Marsé does not track. The other vegetables come to ${lires(p.total)} lira.`;
  if (p.essentiel) return `Il te faudrait ${/^[aeiou]/i.test(p.essentiel) ? "de l'" : "du "}${p.essentiel.toLowerCase()} surgelé ou séché, que Marsé ne suit pas. Le reste des légumes fait ${lires(p.total)} lires.`;
  const cher = la.reduce((a, l) => (l.cout! > a.cout! ? l : a));
  const part = cher.cout! / p.total;
  if (langue() === "en") {
    const cout = `The vegetables for ${p.personnes === 1 ? "one person" : `${p.personnes} people`} come to ${lires(p.total)} lira today${p.plus_bas && p.total / p.plus_bas.total >= 1.12 ? `, against ${lires(p.plus_bas.total)} ${p.plus_bas.quand}` : ""}.`;
    return part >= 0.4 && la.length > 1 ? `${cout} The biggest share: ${cher.le}, ${lires(cher.cout!)} lira.` : cout;
  }
  const debut = `Les légumes pour ${p.personnes === 1 ? "une personne" : `${p.personnes} personnes`} font ${lires(p.total)} lires aujourd'hui${p.plus_bas && p.total / p.plus_bas.total >= 1.12 ? `, contre ${lires(p.plus_bas.total)} ${p.plus_bas.quand}` : ""}.`;
  return part >= 0.4 && la.length > 1 ? `${debut} Le plus gros morceau : ${cher.le}, ${lires(cher.cout!)} lires.` : debut;
}
const PREMIER = "thieb";

function Choix({ plats, id, choisir }: { plats: PlatCourt[]; id: string; choisir: (id: string) => void }) {
  const ici = plats.find((p) => p.id === id);
  const options = [...plats].sort((a, b) => a.pays.localeCompare(b.pays, langue()) || a.nom.localeCompare(b.nom, langue())).map((p) => ({ valeur: p.id, nom: p.nom, detail: p.essentiel ? t(`pas de ${p.essentiel.toLowerCase()} en ce moment`, `no ${p.essentiel.toLowerCase()} right now`) : t(`${lires(p.total)} lires pour 4`, `${lires(p.total)} lira for 4`), groupe: p.pays }));
  return (
    <Menu titre={t("Choisir un plat", "Choose a dish")} vu={ici?.nom} valeur={id} options={options} surChoix={choisir} recherche={t("Un plat ou un pays", "A dish or a country")} className="bouton bouton-clair choisir">
      {ici?.nom ?? t("Choisir un plat", "Choose a dish")}
      <Icone nom="bas" taille={20} />
    </Menu>
  );
}

export function Plats() {
  const { id } = useParams();
  const aller = useNavigate();
  const { personnes, panier: contenu } = useMemoire();
  const [echange, setEchange] = useState<{ plat: string; quoi: string } | null>(null);
  const pris = echange?.plat === id ? echange?.quoi : null;
  const liste = useQuery({ queryKey: ["plats", langue()], queryFn: lirePlats, placeholderData: keepPreviousData });
  const requete = useQuery({ queryKey: ["plat", id, personnes, pris, langue()], queryFn: () => lirePlat(id!, personnes, pris ?? null), enabled: !!id, placeholderData: (avant, q) => (q?.queryKey[1] === id ? keepPreviousData(avant) : undefined) });
  if (!id) return <Navigate to={`/plats/${PREMIER}`} replace />;
  const p = requete.data;
  const tete = (
    <div className="plats__choix">
      <Choix plats={liste.data ?? []} id={id} choisir={(v) => aller(`/plats/${v}`)} />
      <Compteur nom={t("Personnes", "People")} valeur={personnes} min={1} max={12} unite={(n) => (
          <>
            {n}
            <span> {n > 1 ? t("personnes", "people") : t("personne", "person")}</span>
          </>
        )} surChange={panier.personnes} />
    </div>
  );
  if (!p)
    return (
      <>
        <div className="mur">
          <div className="large">{tete}</div>
        </div>
        <Etat requete={requete} rate={t("Ce plat n'est pas dans Marsé. Choisis-en un autre dans la liste.", "This dish is not in Marsé. Pick another one from the list.")} />
      </>
    );
  const la = p.lignes.filter((l) => l.cout !== null);
  const manque = p.lignes.filter((l) => l.cout === null);
  const remis = p.lignes.find((l) => l.a_la_place);
  return (
    <>
      <div className="mur">
        <div className="large">
          {tete}
          <div className="plats__haut">
            <div className="plats__texte">
              <h1 className="masque">
                <span key={p.id}>{titrePlat(p)}</span>
              </h1>
              <p>{phrasePlat(p)}</p>
            </div>
            <div className="plats__cagettes" style={{ "--n": la.length } as React.CSSProperties}>
              {la.map((l) => (
                <Cagette key={l.id} id={l.id} niveau={l.niveau} prix={l.prix} />
              ))}
            </div>
          </div>
        </div>
        <Planche haut={21} />
      </div>
      <div className="large page">
        <div className="deux">
          <section className="ardoise note">
            <h2>{personnes === 1 ? t("Pour une personne", "For one") : t(`Pour ${personnes}`, `For ${personnes}`)}</h2>
            <ul>
              {la.map((l) => (
                <li key={l.id}>
                  <i style={{ background: COULEURS[l.id] }} />
                  <span>
                    {l.nom}, {quantite(l.quantite, l.unite)}
                  </span>
                  <b>{lires(l.cout!)}</b>
                </li>
              ))}
            </ul>
            <p className="note__total">
              {t("Total des légumes", "Vegetables in total")}
              <b key={p.total} className="net">
                {lires(p.total)}
              </b>
            </p>
            {manque.length > 0 && <p className="ardoise__note">{t(`Pas compté : ${manque.map((l) => l.nom.toLowerCase()).join(", ")}. La halle n'en a pas en ce moment.`, `Not counted: ${manque.map((l) => l.nom.toLowerCase()).join(", ")}. The market has none right now.`)}</p>}
          </section>
          <section className="echange">
            {remis ? (
              <>
                <h2>
                  {t(`${remis.nom} à la place : ${lires(p.total)} lires`, `${remis.nom} instead: ${lires(p.total)} lira`)}
                </h2>
                <p>{t("Le prix de chaque semaine, plus bas, a changé avec.", "The weekly prices below have changed too.")}</p>
                <button type="button" className="bouton bouton-contour grand" onClick={() => setEchange(null)}>
                  <Icone nom="defaire" taille={20} />
                  {t("Revenir à la recette", "Back to the recipe")}
                </button>
              </>
            ) : p.echange && !p.essentiel ? (
              <>
                <h2>
                  {t(`Avec ${p.echange.de_vers}, tu descends à ${lires(p.echange.total)} lires`, `Use ${p.echange.de_vers} and it drops to ${lires(p.echange.total)} lira`)}
                </h2>
                <p>
                  {t(`À la place ${p.echange.le.startsWith("le ") ? `du ${p.echange.le.slice(3)}` : `de ${p.echange.le}`}.`, `Instead of ${p.echange.le}.`)} {p.echange.pourquoi}
                </p>
                <button type="button" className="bouton bouton-plein grand" onClick={() => setEchange({ plat: p.id, quoi: `${p.echange!.de}:${p.echange!.vers}` })}>
                  {t("Faire l'échange", "Make the swap")}
                </button>
              </>
            ) : (
              <>
                <h2>{t("Rien à échanger aujourd'hui", "Nothing to swap today")}</h2>
                <p>{t("Aucun remplacement ne ferait vraiment baisser l'addition sans changer le plat.", "No substitute would really lower the bill without changing the dish.")}</p>
              </>
            )}
            <Action texte={t("Tout mettre au panier", "Add it all to the basket")} fait={t("C'est dedans", "Added")} faire={() => panier.remplacer(la.reduce((t, l) => ({ ...t, [l.id]: Math.round(((t[l.id] ?? 0) + (l.unite === "kg" ? l.quantite / 1000 : Math.ceil(l.quantite))) * 100) / 100 }), { ...contenu }))} />
          </section>
        </div>
        <section className="ardoise">
          <h2>{t("Le même plat, semaine après semaine", "The same dish, week after week")}</h2>
          <Cout plat={p} />
        </section>
        <p className="doux">
          {t(`Fruits et légumes seulement : ce compte laisse de côté ${p.absents}.`, `Fruit and vegetables only: this leaves out ${p.absents}.`)} {p.source === "Saf" ? t("Les quantités viennent des recettes de Saf.", "The quantities come from the recipes in Saf.") : t("Les quantités sont celles d'une cuisine familiale, à ajuster à la tienne.", "The quantities are those of home cooking: adjust them to yours.")}
        </p>
      </div>
    </>
  );
}
