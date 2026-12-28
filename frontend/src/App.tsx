import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Icone } from "./composants/Icone";
import { Menu } from "./composants/Menu";
import { Panier } from "./composants/Panier";
import { Auvent, Piece, Pieces } from "./dessins/Decor";
import { lireEtal } from "./lib/api";
import { lires } from "./lib/mots";
import { Etal } from "./pages/Etal";
import { Methode } from "./pages/Methode";
import { Plats } from "./pages/Plats";
import { Produit } from "./pages/Produit";

export function App() {
  const { pathname } = useLocation();
  const aller = useNavigate();
  const etal = useQuery({ queryKey: ["etal"], queryFn: lireEtal });
  useEffect(() => void scrollTo(0, 0), [pathname]);
  const ecran = pathname.split("/")[1];
  const options = (etal.data?.rayons ?? []).flatMap((r) => r.produits.map((id) => etal.data!.produits[id]).map((p) => ({ valeur: p.id, nom: p.nom, detail: `${p.turc}, ${p.prix === null ? "pas à la halle" : `${lires(p.prix)} lires`}`, groupe: r.nom, dessin: <Piece id={p.id} taille={44} /> })));
  return (
    <div className="site">
      <Pieces />
      <Auvent />
      <header className="tete">
        <div className="large tete__rang">
          <Link to="/" className="tete__nom" aria-label="Marsé, retour à l'étal" onClick={() => pathname === "/" && scrollTo({ top: 0, behavior: "smooth" })}>
            Marsé
          </Link>
          <nav aria-label="Navigation" className="nav">
            <NavLink to="/" className={ecran === "" || ecran === "produit" ? "est-la" : ""}>
              Étal
            </NavLink>
            <NavLink to="/plats" className={ecran === "plats" ? "est-la" : ""}>
              Plats
            </NavLink>
            <NavLink to="/methode" className={ecran === "methode" ? "est-la" : ""}>
              Méthode
            </NavLink>
          </nav>
          <Menu titre="Chercher un produit" options={options} surChoix={(id) => aller(`/produit/${id}`)} recherche="Un nom en français ou en turc" className="bouton chercher">
            <Icone nom="chercher" taille={24} />
            <span>Chercher un produit</span>
          </Menu>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Etal requete={etal} />} />
          <Route path="/produit/:id" element={<Produit />} />
          <Route path="/plats/:id?" element={<Plats />} />
          <Route path="/methode" element={<Methode />} />
          <Route path="*" element={<Etal requete={etal} />} />
        </Routes>
      </main>
      <footer className="large pied">
        Prix : İzmir Büyükşehir Belediyesi,{" "}
        <a href="https://acikveri.bizizmir.com/dataset/sebze-ve-meyve-hal-fiyatlari" target="_blank" rel="noreferrer">
          portail de données ouvertes
        </a>
        , licence{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        . Prix hebdomadaires, habitudes et prévisions calculés par Marsé.
      </footer>
      {etal.data && ecran !== "methode" && <Panier etal={etal.data} />}
    </div>
  );
}
