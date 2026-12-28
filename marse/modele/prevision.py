"""Le modèle : trois arbres boostés, pour le bas, le milieu et le haut de la fourchette.

Il part d'une règle simple, « le prix bougera comme les autres années à cette époque », et n'apprend que ce qu'elle rate.
Un premier essai apprenait tout le mouvement d'un coup : il perdait contre cette règle.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor

from marse.modele.series import INDICES, POIDS_SAISON

BAS, HAUT = 0.1, 0.9
REGLAGES = {"learning_rate": 0.03, "max_iter": 150, "max_leaf_nodes": 8, "min_samples_leaf": 400, "l2_regularization": 10}


class Prevision:
    def __init__(self, graine: int = 0, **reglages: float):
        self.reglages = REGLAGES | reglages
        self.graine = graine
        self.marge: dict[int, float] = {}

    def _arbre(self, **k: object) -> HistGradientBoostingRegressor:
        return HistGradientBoostingRegressor(random_state=self.graine, **self.reglages, **k)

    def apprendre(self, t: pd.DataFrame, calibrer_depuis: pd.Timestamp | None = None) -> "Prevision":
        """La dernière année sert d'abord à régler la largeur de la fourchette, puis tout sert à apprendre."""
        if calibrer_depuis is not None:
            # Une cible à cheval sur les deux périodes ferait passer un peu d'avenir dans l'apprentissage
            fin = t["semaine"] + pd.to_timedelta(7 * t["h"], unit="D")
            essai = Prevision(self.graine, **self.reglages).apprendre(t[fin < calibrer_depuis])
            c = t[t["semaine"] >= calibrer_depuis]
            b, _, h = essai.predire(c)
            depasse = np.maximum(b - c["cible"].to_numpy(), c["cible"].to_numpy() - h)
            self.marge = {x: float(np.quantile(depasse[c["h"] == x], HAUT - BAS)) for x in sorted(c["h"].unique())}
        X, y = t[INDICES].to_numpy(float), (t["cible"] - POIDS_SAISON * t["saison"]).to_numpy()
        self.milieu = self._arbre(loss="absolute_error").fit(X, y)
        self.bas = self._arbre(loss="quantile", quantile=BAS).fit(X, y)
        self.haut = self._arbre(loss="quantile", quantile=HAUT).fit(X, y)
        return self

    def predire(self, t: pd.DataFrame) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        X, base = t[INDICES].to_numpy(float), POIDS_SAISON * t["saison"].to_numpy()
        m = base + self.milieu.predict(X)
        marge = t["h"].map(lambda h: self.marge.get(h, 0.0)).to_numpy(float)
        # La fourchette contient toujours sa prévision
        return np.minimum(base + self.bas.predict(X) - marge, m), m, np.maximum(base + self.haut.predict(X) + marge, m)
