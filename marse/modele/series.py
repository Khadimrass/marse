"""Des prix quotidiens aux séries hebdomadaires, puis aux indices que lit le modèle.

Tout est calculé à la date de la prévision : aucun indice ne regarde plus loin que la semaine en cours.
"""

import warnings

import numpy as np
import pandas as pd

HORIZONS = range(1, 9)
ANNEES = 10  # combien d'années passées décrivent la saison
POIDS_SAISON = 0.8  # part du mouvement habituel que l'on retient, réglée sur 2019 à 2022
INDICES = ["h", "saison", "ecart_saison", "niveau", "d1", "d4", "agitation", "ecart_prix", "immobile", "rayon4", "panier4", "sin", "cos"]


def hebdo(prix: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Le logarithme du prix médian de chaque semaine, et l'écart entre le mini et le maxi du jour."""
    p = prix.assign(semaine=pd.to_datetime(prix["date"]).dt.to_period("W-SUN").dt.start_time)
    p["ecart"] = np.log(p["maxi"] / p["mini"])
    t = p.groupby(["semaine", "produit"])[["moyen", "ecart"]].median().unstack()
    toutes = pd.date_range(t.index.min(), t.index.max(), freq="7D")
    # Une semaine de fête sans bulletin garde le prix d'avant ; au-delà, le produit est vraiment absent
    return np.log(t["moyen"].reindex(toutes)).ffill(limit=1), t["ecart"].reindex(toutes).ffill(limit=1)


def _annees(a: int) -> int:
    return round(a * 52.1775)


def saison(X: np.ndarray, h: int) -> np.ndarray:
    """De combien le prix a bougé en h semaines, à la même époque, en moyenne sur les années passées."""
    n, k = X.shape
    bouge = np.full((n, k), np.nan)
    bouge[:-h] = X[h:] - X[:-h]
    somme, compte = np.zeros((n, k)), np.zeros((n, k))
    for a in range(1, ANNEES + 1):
        for q in (-1, 0, 1):
            d = _annees(a) + q  # d > h : ce mouvement est déjà terminé quand on prévoit
            if d >= n:
                continue
            v = np.full((n, k), np.nan)
            v[d:] = bouge[:-d]
            la = ~np.isnan(v)
            somme[la] += v[la]
            compte[la] += 1
    return np.where(compte > 0, somme / np.maximum(compte, 1), 0.0)


def tableau(prix: pd.DataFrame, rayons: dict[str, str]) -> pd.DataFrame:
    """Une ligne par semaine, produit et horizon. `cible` est vide quand l'avenir n'est pas encore connu.

    Les écarts se mesurent par rapport au panier entier : sinon, une année de forte inflation ressemble à du jamais vu.
    """
    L, E = hebdo(prix)
    X = L.to_numpy()
    n, k = X.shape
    niveau = (L - L.rolling(52, min_periods=8).median()).to_numpy()
    d1, d4 = (L - L.shift(1)).to_numpy(), L - L.shift(4)
    r = np.array([rayons[p] for p in L.columns])
    rayon4 = np.empty((n, k))
    for x in set(r):
        rayon4[:, r == x] = d4.loc[:, r == x].mean(axis=1).to_numpy()[:, None]
    fixe = L.diff().abs().lt(1e-9)
    commun = {
        "ecart_saison": _face_au_panier(niveau - _habituel(niveau)),
        "niveau": _face_au_panier(niveau),
        "d1": d1,
        "d4": d4.to_numpy() - d4.mean(axis=1).to_numpy()[:, None],
        "agitation": L.diff().rolling(26, min_periods=6).std().to_numpy(),
        "ecart_prix": E.to_numpy(),
        "immobile": fixe.apply(lambda s: s.groupby((~s).cumsum()).cumsum()).to_numpy(float),
        "rayon4": rayon4,
        "panier4": np.repeat(d4.mean(axis=1).to_numpy()[:, None], k, axis=1),
    }
    la = ~np.isnan(X)
    lignes, colonnes = np.nonzero(la)
    blocs = []
    for h in HORIZONS:
        cible = np.full((n, k), np.nan)
        cible[:-h] = X[h:] - X[:-h]
        jour = (L.index + pd.Timedelta(weeks=h)).dayofyear.to_numpy() / 365.25 * 2 * np.pi
        blocs.append(
            pd.DataFrame(
                {
                    "semaine": L.index[lignes],
                    "produit": L.columns.to_numpy()[colonnes],
                    "h": h,
                    "saison": saison(X, h)[la],
                    "sin": np.sin(jour)[lignes],
                    "cos": np.cos(jour)[lignes],
                    "cible": cible[la],
                    **{nom: v[la] for nom, v in commun.items()},
                }
            )
        )
    return pd.concat(blocs, ignore_index=True)


def _face_au_panier(m: np.ndarray) -> np.ndarray:
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)  # les premières semaines sont vides
        return m - np.nanmedian(m, axis=1, keepdims=True)


def _habituel(niveau: np.ndarray) -> np.ndarray:
    """Où se situe d'habitude le prix à cette époque, par rapport à son année."""
    n, k = niveau.shape
    pile = []
    for a in range(1, ANNEES + 1):
        d = _annees(a)
        if d < n:
            v = np.full((n, k), np.nan)
            v[d:] = niveau[:-d]
            pile.append(v)
    P = np.array(pile)
    compte = np.isfinite(P).sum(0)
    return np.where(compte > 0, np.nansum(P, axis=0) / np.maximum(compte, 1), np.nan)
