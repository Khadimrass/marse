import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Planche } from "../dessins/Decor";
import { Cagette } from "../dessins/Cagette";
import type { Produit } from "../lib/api";
import { t } from "../lib/langue";
import { decimal, lires } from "../lib/mots";
import { grandir } from "../lib/morph";
import { panier, useMemoire } from "../lib/panier";
import { Coche } from "./Boutons";
import { Icone } from "./Icone";

/** « Plus » met un kilo ou une botte au panier, confirme d'une coche, puis montre combien il y en a. */
export function Plus({ produit }: { produit: Produit }) {
  const [vient, setVient] = useState(0);
  const n = useMemoire().panier[produit.id] ?? 0;
  const fin = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(fin.current), []);
  const unite = produit.unite === "kg" ? t("un kilo", "one kilo") : t("une botte", "one bunch");
  return (
    <button
      type="button"
      key={vient}
      aria-label={t(`Mettre ${unite} au panier : ${produit.nom}`, `Add ${unite} to the basket: ${produit.nom}`) + (n ? t(`, déjà ${n}`, `, ${n} already`) : "")}
      className={`plus ${vient ? "est-fait vient-de" : n ? "est-dedans" : ""}`}
      onClick={() => {
        panier.ajouter(produit.id);
        setVient(vient + 1);
        clearTimeout(fin.current);
        fin.current = setTimeout(() => setVient(0), 900);
      }}
    >
      {vient ? <Coche taille={24} /> : n ? <strong>{decimal(n)}</strong> : <Icone nom="plus" />}
    </button>
  );
}

/** Un produit sur l'étal. Toucher la cagette ouvre sa page ; la cagette grandit pour y aller. */
export function Article({ produit: p, bois = 13 }: { produit: Produit; bois?: number }) {
  const cagette = useRef<HTMLDivElement>(null);
  const aller = useNavigate();
  const vers = `/produit/${p.id}`;
  return (
    <article className={`article ${p.present ? "" : "est-absent"}`}>
      <div ref={cagette} className="article__cagette">
        <Cagette id={p.id} niveau={p.niveau} prix={p.prix} />
      </div>
      <Planche haut={bois} />
      <h3>
        <Link
          to={vers}
          className="article__lien"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            grandir(cagette.current, () => aller(vers), "[data-grand]");
          }}
        >
          {p.nom}
          {p.prix !== null && <span className="hors-ecran">, {lires(p.prix)} {p.unite === "kg" ? t("lires le kilo", "lira a kilo") : t("lires la botte", "lira a bunch")}</span>}
        </Link>
      </h3>
      <div className="article__bas">
        <div>
          <p className="article__turc">
            <span lang="tr">{p.turc}</span>
            {p.unite === "botte" && t(", la botte", ", a bunch")}
          </p>
          <p className={`article__dit ton-${p.ton}`}>{p.dit}</p>
        </div>
        {p.present && <Plus produit={p} />}
      </div>
    </article>
  );
}
