"""Le modèle ne doit jamais voir l'avenir : c'est l'erreur qui rend une évaluation trop belle."""

import datetime as dt

import numpy as np
import pandas as pd
import pytest

pytest.importorskip("sklearn")
from marse.modele.prevision import Prevision  # noqa: E402
from marse.modele.series import INDICES, saison, tableau  # noqa: E402

RAYONS = {"a": "racines", "b": "racines", "c": "fruits"}


@pytest.fixture(scope="module")
def prix() -> pd.DataFrame:
    """Trois produits, six ans : une saison nette, une inflation, un peu de hasard."""
    alea = np.random.default_rng(1)
    jours = [dt.date(2015, 1, 5) + dt.timedelta(days=k) for k in range(6 * 365) if k % 7 < 6]
    lignes = []
    for i, p in enumerate(RAYONS):
        for j in jours:
            k = j.toordinal()
            m = np.exp(0.0004 * (k - jours[0].toordinal()) + 0.5 * np.sin(2 * np.pi * k / 365.25 + i) + alea.normal(0, 0.05))
            lignes.append((j.isoformat(), p, m * 0.9, m * 1.1, m))
    return pd.DataFrame(lignes, columns=["date", "produit", "mini", "maxi", "moyen"])


def test_aucun_indice_ne_regarde_l_avenir(prix):
    coupe = "2019-06-02"  # un dimanche : la dernière semaine est entière
    cles = ["semaine", "produit", "h"]
    tout, passe = (tableau(p, RAYONS).set_index(cles)[INDICES[1:]] for p in (prix, prix[prix["date"] <= coupe]))
    pd.testing.assert_frame_equal(passe.sort_index(), tout.loc[passe.index].sort_index())


def test_la_cible_est_vide_quand_l_avenir_est_inconnu(prix):
    t = tableau(prix, RAYONS)
    fin = t["semaine"] + pd.to_timedelta(7 * t["h"], unit="D")
    assert t.loc[fin > t["semaine"].max(), "cible"].isna().all()
    assert t.loc[fin <= t["semaine"].max(), "cible"].notna().all()


def test_saison_retrouve_un_mouvement_annuel():
    semaines = np.arange(52 * 8)
    X = np.sin(2 * np.pi * semaines / 52.1775)[:, None]
    s = saison(X, 4)
    vrai = X[4:] - X[:-4]
    assert np.abs(s[200:-4] - vrai[200:]).max() < 0.06


def test_prevision_bat_l_immobilite_et_sa_fourchette_la_contient(prix):
    t = tableau(prix, RAYONS)
    t = t[t["cible"].notna()]
    debut = pd.Timestamp(2020, 1, 1)
    fin = t["semaine"] + pd.to_timedelta(7 * t["h"], unit="D")
    test = t[t["semaine"] >= debut]
    m = Prevision(min_samples_leaf=20).apprendre(t[fin < debut], calibrer_depuis=debut - pd.DateOffset(years=1))
    b, c, h = m.predire(test)
    assert np.all(b <= c) and np.all(c <= h)
    assert np.abs(test["cible"] - c).mean() < 0.5 * test["cible"].abs().mean()
    assert 0.65 < ((test["cible"] >= b) & (test["cible"] <= h)).mean() < 0.95
