import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Icone } from "./composants/Icone";
import { Langues } from "./composants/Langues";
import { Menu } from "./composants/Menu";
import { Panier } from "./composants/Panier";
import { Auvent, Piece, Pieces } from "./dessins/Decor";
import { lireEtal } from "./lib/api";
import { langue, t, titrer, useLangue } from "./lib/langue";
import { lires } from "./lib/mots";
import { Etal } from "./pages/Etal";
import { Methode } from "./pages/Methode";
import { Plats } from "./pages/Plats";
import { Produit } from "./pages/Produit";

export function App() {
  useLangue();
  const { pathname } = useLocation();
  const aller = useNavigate();
  const etal = useQuery({ queryKey: ["etal", langue()], queryFn: lireEtal, placeholderData: keepPreviousData });
  useEffect(() => void scrollTo(0, 0), [pathname]);
  const [, ecran, vu] = pathname.split("/");
  const page = ecran === "produit" ? etal.data?.produits[vu]?.nom : ecran === "plats" ? t("Plats", "Dishes") : ecran === "methode" ? t("Méthode", "Method") : undefined;
  useEffect(() => {
    titrer(
      page ? `${page} | Marsé` : t("Marsé : quoi acheter au marché cette semaine", "Marsé: what to buy at the market this week"),
      t("Marsé : les prix de la halle d'İzmir, ce qui est bon marché aujourd'hui, ce qui va baisser, et ce que coûtent les légumes d'un plat.", "Marsé: prices from the İzmir wholesale market, what is cheap today, what will drop, and what the vegetables in a dish cost."),
    );
  });
  const options = (etal.data?.rayons ?? []).flatMap((r) => r.produits.map((id) => etal.data!.produits[id]).map((p) => ({ valeur: p.id, nom: p.nom, detail: `${p.turc}, ${p.prix === null ? t("pas à la halle", "not at the market") : `${lires(p.prix)} ${t("lires", "lira")}`}`, groupe: r.nom, dessin: <Piece id={p.id} taille={44} /> })));
  return (
    <div className="site">
      <Pieces />
      <Auvent />
      <header className="tete">
        <div className="large tete__rang">
          <Link to="/" className="tete__nom" aria-label={t("Marsé, retour à l'étal", "Marsé, back to the stall")} onClick={() => pathname === "/" && scrollTo({ top: 0, behavior: "smooth" })}>
            Marsé
          </Link>
          <nav aria-label="Navigation" className="nav">
            <NavLink to="/" className={ecran === "" || ecran === "produit" ? "est-la" : ""}>
              {t("Étal", "Stall")}
            </NavLink>
            <NavLink to="/plats" className={ecran === "plats" ? "est-la" : ""}>
              {t("Plats", "Dishes")}
            </NavLink>
            <NavLink to="/methode" className={ecran === "methode" ? "est-la" : ""}>
              {t("Méthode", "Method")}
            </NavLink>
          </nav>
          <div className="tete__outils">
            <Langues />
          <Menu titre={t("Chercher un produit", "Find a product")} options={options} surChoix={(id) => aller(`/produit/${id}`)} recherche={t("Un nom en français ou en turc", "A name in English or Turkish")} className="bouton chercher">
            <Icone nom="chercher" taille={24} />
            <span>{t("Chercher un produit", "Find a product")}</span>
          </Menu>
          </div>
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
        {t("Prix :", "Prices:")} İzmir Büyükşehir Belediyesi,{" "}
        <a href="https://acikveri.bizizmir.com/dataset/sebze-ve-meyve-hal-fiyatlari" target="_blank" rel="noreferrer">
          {t("portail de données ouvertes", "open data portal")}
        </a>
        , {t("licence", "licensed under")}{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        . {t("Prix hebdomadaires, habitudes et prévisions calculés par Marsé.", "Weekly prices, usual prices and forecasts computed by Marsé.")}{" "}
        <a href="https://github.com/Khadimrass/marse" target="_blank" rel="noreferrer">
          {t("Code sur GitHub", "Code on GitHub")}
        </a>
      </footer>
      {etal.data && ecran !== "methode" && <Panier etal={etal.data} />}
    </div>
  );
}
