"""Récupère les prix de la halle d'İzmir et les range dans donnees/prix.csv.gz.

    python outils/telecharger.py tout      vingt ans d'archives, puis les bulletins jour par jour
    python outils/telecharger.py bulletins reprend les bulletins de 2025 à aujourd'hui, sans relire les archives
    python outils/telecharger.py jour      seulement les jours qui manquent (tâche quotidienne)

Source : İzmir Büyükşehir Belediyesi, portail de données ouvertes, licence CC BY 4.0.
"""

import csv
import datetime as dt
import gzip
import io
import json
import re
import statistics
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from marse.produits import PAR_ID, reconnaitre, simple  # noqa: E402

RACINE = Path(__file__).parent.parent / "donnees"
FICHIER = RACINE / "prix.csv.gz"
CATALOGUE = "https://acikveri.bizizmir.com/api/3/action/package_show?id=sebze-ve-meyve-hal-fiyatlari"
BULLETIN = "https://openapi.izmir.bel.tr/api/ibb/halfiyatlari/sebzemeyve/{}"
COLONNES = ["date", "produit", "mini", "maxi", "moyen"]
Prix = dict[tuple[str, str], tuple[float, float, float]]


def lire(url: str, essais: int = 4) -> bytes:
    for k in range(essais):
        try:
            demande = urllib.request.Request(url, headers={"User-Agent": "marse/0.1"})
            with urllib.request.urlopen(demande, timeout=30) as r:
                return r.read()
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if k == essais - 1:
                raise
            time.sleep(5 * 2**k)
    raise AssertionError


def nombre(texte: object) -> float | None:
    try:
        v = float(str(texte).strip().replace(",", "."))
    except ValueError:
        return None
    return v if v > 0 else None


def resumer(lignes: list[tuple[str, str, str, object, object, object]]) -> Prix:
    """(date, nom, unité, mini, maxi, moyen) de chaque variété, vers un prix par produit et par jour."""
    varietes = defaultdict(list)
    for date, nom, unite, mini, maxi, moyen in lignes:
        a, b = nombre(mini), nombre(maxi)
        m = nombre(moyen) or (a and b and (a + b) / 2)
        if (p := reconnaitre(nom, unite)) and a and b and m and a <= b:
            varietes[date, p].append((a, b, m))
    return {cle: tuple(round(statistics.median(x), 2) for x in zip(*v, strict=True)) for cle, v in varietes.items()}


def texte_de(contenu: bytes) -> str:
    try:
        return contenu.decode("utf-8-sig")
    except UnicodeDecodeError:
        return contenu.decode("cp1254", errors="replace")


def rapport(texte: str) -> Prix:
    """L'année 2025 est publiée comme un bulletin imprimé : la date en haut de page, deux produits par ligne."""
    lignes, date = [], None
    for l in texte.splitlines():
        cases = [c.strip() for c in l.split(";") if c.strip()]
        if cases and simple(cases[0]).startswith("BULTEN TARIHI"):
            date = jour(cases[-1])
        # numéro, nom, unité, mini, maxi, moyen ; puis la même chose pour le second produit
        for k in range(0, len(cases) - 5, 6):
            if date and re.fullmatch(r"\d+", cases[k]):
                lignes.append((date, *cases[k + 1 : k + 6]))
    return resumer(lignes)


def archive(contenu: bytes) -> Prix:
    texte = texte_de(contenu)
    if "MAL_ADI" not in texte[:2000].upper():
        return rapport(texte)
    separateur = max(";,\t", key=texte[:2000].count)
    lignes = []
    for l in csv.DictReader(io.StringIO(texte), delimiter=separateur):
        c = {str(k).strip().upper(): v for k, v in l.items()}
        if date := jour(c.get("TARIH", "")):
            lignes.append((date, c.get("MAL_ADI"), c.get("BIRIM"), c.get("ASGARI_UCRET"), c.get("AZAMI_UCRET"), c.get("ORTALAMA_UCRET")))
    return resumer(lignes)


def jour(texte: str) -> str | None:
    """Les archives écrivent la date de plusieurs façons selon l'année."""
    t = str(texte).strip().split("T")[0].split(" ")[0]
    for forme in ("%Y-%m-%d", "%d.%m.%Y", "%d/%m/%Y", "%m/%d/%Y"):
        try:
            return dt.datetime.strptime(t, forme).date().isoformat()
        except ValueError:
            continue
    return None


def bulletin(date: str) -> Prix:
    contenu = lire(BULLETIN.format(date))
    if not contenu.strip():
        return {}
    liste = json.loads(contenu).get("HalFiyatListesi") or []
    return resumer([(date, x["MalAdi"], x["Birim"], x["AsgariUcret"], x["AzamiUcret"], x["OrtalamaUcret"]) for x in liste])


def charger() -> Prix:
    if not FICHIER.exists():
        return {}
    with gzip.open(FICHIER, "rt", encoding="utf-8") as f:
        return {(l["date"], l["produit"]): (float(l["mini"]), float(l["maxi"]), float(l["moyen"])) for l in csv.DictReader(f)}


def ecrire(prix: Prix) -> None:
    RACINE.mkdir(exist_ok=True)
    tampon = io.StringIO()
    w = csv.writer(tampon, lineterminator="\n")
    w.writerow(COLONNES)
    for (date, p), v in sorted(prix.items()):
        w.writerow([date, p, *(f"{x:g}" for x in v)])
    # Sans l'heure dans l'en-tête, un fichier identique donne les mêmes octets : pas de commit pour rien
    FICHIER.write_bytes(gzip.compress(tampon.getvalue().encode(), mtime=0))


def dire(*mots: object) -> None:
    print(*mots, flush=True)  # sinon le journal de GitHub reste vide jusqu'à la fin


def archives(prix: Prix) -> None:
    for r in json.loads(lire(CATALOGUE))["result"]["resources"]:
        if r["format"].upper() != "CSV":
            continue
        lus = archive(lire(r["url"]))
        jours = {d for d, _ in lus}
        dire(r["name"][:40], len(jours), "jours", len({p for _, p in lus}), "produits", min(jours, default=""), max(jours, default=""))
        prix |= lus
    ecrire(prix)


def bulletins(prix: Prix, debut: dt.date, fin: dt.date) -> None:
    connus = {d for d, _ in prix}
    jours = [debut + dt.timedelta(days=k) for k in range((fin - debut).days + 1)]
    # Un bulletin peut être corrigé après coup : on relit toujours la dernière semaine
    # et la halle ferme le dimanche
    voulus = [d.isoformat() for d in jours if d.weekday() < 6 and (d.isoformat() not in connus or d >= fin - dt.timedelta(days=7))]
    dire(len(voulus), "bulletins à lire")
    for k, d in enumerate(voulus, 1):
        prix |= bulletin(d)
        time.sleep(1)  # c'est le serveur d'une mairie : pressé, il ralentit
        if k % 20 == 0:
            ecrire(prix)  # une coupure ne fait perdre que les derniers
            dire(d, len(prix), "prix")


def main(mode: str) -> None:
    prix = charger()
    if mode == "tout":
        archives(prix)
    aujourdhui = dt.datetime.now(dt.timezone(dt.timedelta(hours=3))).date()
    connus = {d for d, _ in prix}
    recent = dt.date.fromisoformat(max(connus)) - dt.timedelta(days=7) if connus else aujourdhui - dt.timedelta(days=30)
    bulletins(prix, recent if mode == "jour" else dt.date(2025, 1, 1), aujourdhui)
    ecrire(prix)
    dire(len(prix), "prix,", len({d for d, _ in prix}), "jours, dernier :", max(d for d, _ in prix))
    dire("jamais vus :", sorted(set(PAR_ID) - {p for _, p in prix}))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "jour")
