"""Évalue la prévision sur les années passées, puis prévoit les huit semaines à venir.

    python outils/entrainer.py evaluer     écrit donnees/mesures.json
    python outils/entrainer.py prevoir     écrit donnees/previsions.json

Évaluer, c'est rejouer le passé : pour chaque année de test, le modèle n'a vu que ce qui la précède.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).parent.parent))
from marse.modele.prevision import Prevision  # noqa: E402
from marse.modele.series import POIDS_SAISON, tableau  # noqa: E402
from marse.produits import PRODUITS  # noqa: E402

RACINE = Path(__file__).parent.parent / "donnees"
RAYON = {p.id: p.rayon for p in PRODUITS}
PREMIER_TEST = 2023  # les années d'avant ont servi à régler le modèle
BOUGE = 0.10  # en dessous de 10 %, on considère que le prix n'a pas bougé


def lire() -> pd.DataFrame:
    return tableau(pd.read_csv(RACINE / "prix.csv.gz"), RAYON)


def rejouer(t: pd.DataFrame, annees: list[int], **reglages: float) -> pd.DataFrame:
    t = t[t["cible"].notna()]
    fin = t["semaine"] + pd.to_timedelta(7 * t["h"], unit="D")
    morceaux = []
    for a in annees:
        debut = pd.Timestamp(a, 1, 1)
        passe, test = t[fin < debut], t[t["semaine"].dt.year == a]
        m = Prevision(**reglages).apprendre(passe, calibrer_depuis=debut - pd.DateOffset(years=1))
        b, c, h = m.predire(test)
        morceaux.append(test.assign(bas=b, modele=c, haut=h, pareil=0.0, saisonnier=POIDS_SAISON * test["saison"]))
    return pd.concat(morceaux)


def erreur(r: pd.DataFrame, methode: str) -> float:
    """L'erreur moyenne, en pourcentage du prix."""
    return float(100 * (np.exp(moyenne(r, methode)) - 1))


def moyenne(r: pd.DataFrame, methode: str) -> float:
    return float((r["cible"] - r[methode]).abs().mean())


def sens(r: pd.DataFrame, methode: str) -> float:
    b = r[r["cible"].abs() > BOUGE]
    return float(100 * (np.sign(b["cible"]) == np.sign(b[methode])).mean())


def mesurer(r: pd.DataFrame, graine: int = 0) -> dict:
    noms = ["pareil", "saisonnier", "modele"]
    par_h = lambda f, m: {int(h): round(f(g, m), 4) for h, g in r.groupby("h")}  # noqa: E731
    # Les semaines voisines se ressemblent : on tire au sort des trimestres entiers, pas des lignes
    trimestre = r["semaine"].dt.to_period("Q").astype(str)
    e = pd.DataFrame({m: (r["cible"] - r[m]).abs() for m in noms}).groupby(trimestre).agg(["sum", "count"])
    alea = np.random.default_rng(graine)
    tirages = [e.iloc[alea.integers(0, len(e), len(e))].sum() for _ in range(2000)]
    gain = lambda x, m: 100 * (1 - x["modele", "sum"] / x[m, "sum"])  # noqa: E731
    dedans = (r["cible"] >= r["bas"]) & (r["cible"] <= r["haut"])
    toujours = r[r["cible"].abs() > BOUGE]
    return {
        "previsions": len(r),
        "erreur": {m: round(erreur(r, m), 1) for m in noms},
        "erreur_moyenne": {m: round(moyenne(r, m), 4) for m in noms},
        "erreur_moyenne_h": {m: par_h(moyenne, m) for m in noms},
        "sens": {m: round(sens(r, m), 1) for m in ("saisonnier", "modele")}
        | {"hausse": round(100 * float((toujours["cible"] > 0).mean()), 1)},
        "sens_4": round(sens(r[r["h"] == 4], "modele"), 1),
        "gain": {
            m: {
                "milieu": round(gain(e.sum(), m), 1),
                "bas": round(float(np.quantile(g := [gain(x, m) for x in tirages], 0.025)), 1),
                "haut": round(float(np.quantile(g, 0.975)), 1),
            }
            for m in ("pareil", "saisonnier")
        },
        "gain_annee": {
            str(a): round(100 * (1 - moyenne(g, "modele") / moyenne(g, "pareil")), 1) for a, g in r.groupby(r["semaine"].dt.year)
        },
        "gain_produit": {p: round(100 * (1 - moyenne(g, "modele") / moyenne(g, "pareil")), 1) for p, g in r.groupby("produit")},
        "fourchette": round(100 * float(dedans.mean()), 1),
        "fourchette_h": {int(h): round(100 * float(g.mean()), 1) for h, g in dedans.groupby(r["h"])},
    }


def evaluer() -> None:
    t = lire()
    tests = list(range(PREMIER_TEST, t["semaine"].max().year + 1))
    r = rejouer(t, tests)
    m = {"tests": tests, "bouge": BOUGE} | mesurer(r)
    (RACINE / "mesures.json").write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(m, ensure_ascii=False, indent=1))


def prevoir() -> None:
    t = lire()
    connu = t[t["cible"].notna()]
    derniere = t["semaine"].max()
    m = Prevision().apprendre(connu, calibrer_depuis=derniere - pd.DateOffset(years=1))
    now = t[t["semaine"] == derniere]
    b, c, h = m.predire(now)
    now = now.assign(b=b, c=c, haut=h)
    sortie = {
        "semaine": str(derniere.date()),
        "produits": {
            p: [
                {
                    "h": int(x.h),
                    "bas": round(float(np.exp(x.b)), 4),
                    "milieu": round(float(np.exp(x.c)), 4),
                    "haut": round(float(np.exp(x.haut)), 4),
                }
                for x in g.itertuples()
            ]
            for p, g in now.sort_values("h").groupby("produit")
        },
    }
    (RACINE / "previsions.json").write_text(json.dumps(sortie, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(sortie["semaine"], len(sortie["produits"]), "produits")


if __name__ == "__main__":
    {"evaluer": evaluer, "prevoir": prevoir}[sys.argv[1]]()
