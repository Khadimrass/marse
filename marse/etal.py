"""Ce que montre le site, calculé à partir des seuls fichiers de donnees/. Rien d'autre que la bibliothèque standard."""

import csv
import datetime as dt
import gzip
import json
from functools import lru_cache
from pathlib import Path
from statistics import median

from marse.langue import Langue, courante, t
from marse.plats import ECHANGES, INTOUCHABLES, PERSONNES, PLATS, Plat
from marse.plats import PAR_ID as PLAT
from marse.produits import PAR_ID, PRODUITS, RAYONS

RACINE = Path(__file__).resolve().parent.parent / "donnees"
FRAIS = 10  # jours : au-delà, le produit n'est plus à la halle
DEBUT_MOIS = 10  # années qui servent à dire le bon mois
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]


def lundi(d: dt.date) -> dt.date:
    return d - dt.timedelta(days=d.weekday())


@lru_cache(1)
def prix() -> dict[str, dict[dt.date, float]]:
    """Le prix moyen de chaque produit, jour par jour."""
    out: dict[str, dict[dt.date, float]] = {p.id: {} for p in PRODUITS}
    with gzip.open(RACINE / "prix.csv.gz", "rt", encoding="utf-8") as f:
        lignes = csv.reader(f)
        next(lignes)
        # Le fichier est rangé par date : on ne lit chacune qu'une fois. Sur un petit serveur, cela se sent au réveil
        texte, jour = "", dt.date.min
        for date, p, _, _, moyen in lignes:
            if date != texte:
                texte, jour = date, dt.date.fromisoformat(date)
            if p in out:
                out[p][jour] = float(moyen)
    return out


@lru_cache(1)
def dernier() -> dt.date:
    return max(max(s) for s in prix().values() if s)


@lru_cache(1)
def hebdo() -> dict[str, dict[dt.date, float]]:
    """Le prix médian de chaque semaine, sur les seize derniers mois : le site n'en montre pas plus."""
    debut = lundi(dernier()) - dt.timedelta(weeks=70)
    out = {}
    for p, s in prix().items():
        semaines: dict[dt.date, list[float]] = {}
        for d, v in s.items():
            if d >= debut:
                semaines.setdefault(lundi(d), []).append(v)
        out[p] = {d: median(v) for d, v in sorted(semaines.items())}
    return out


def lire(nom: str) -> dict:
    f = RACINE / nom
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}


@lru_cache(1)
def previsions() -> dict:
    return lire("previsions.json")


@lru_cache(1)
def mesures() -> dict:
    return lire("mesures.json")


def semaines(n: int = 53) -> list[dt.date]:
    """Les n dernières semaines, celle en cours comprise."""
    fin = lundi(dernier())
    return [fin - dt.timedelta(weeks=k) for k in range(n - 1, -1, -1)]


def niveau(ratio: float) -> int:
    """La cagette se remplit quand le prix descend : de une à cinq rangées."""
    return next((n for seuil, n in ((0.6, 5), (0.85, 4), (1.1, 3), (1.5, 2)) if ratio <= seuil), 1)


PAROLES = [
    (0.4, "plus de deux fois moins cher", "less than half price"),
    (0.55, "moitié prix", "half price"),
    (0.71, "un tiers moins cher", "a third cheaper"),
    (0.8, "un quart moins cher", "a quarter cheaper"),
    (0.9, "un peu moins cher", "a bit cheaper"),
    (1.1, "comme d'habitude", "same as usual"),
    (1.2, "un peu plus cher", "a bit more expensive"),
    (1.29, "un quart plus cher", "a quarter more"),
    (1.42, "un tiers plus cher", "a third more"),
    (1.7, "moitié plus cher", "50% more"),
    (2.25, "deux fois plus cher", "twice the price"),
    (2.75, "deux fois et demie plus cher", "2.5 times the price"),
    (3.4, "trois fois plus cher", "three times the price"),
]


def dit(ratio: float) -> str:
    return t(
        *next((mots for seuil, *mots in PAROLES if ratio <= seuil), ("plus de trois fois plus cher", "more than three times the price"))
    )


def ton(ratio: float) -> str:
    return "bas" if ratio <= 0.9 else "haut" if ratio > 1.1 else "pareil"


def quand(d: dt.date) -> str:
    return t(f"{'1er' if d.day == 1 else d.day} {MOIS[d.month - 1]} {d.year}", f"{d.day} {MONTHS[d.month - 1]} {d.year}")


def etat() -> dict[str, dict]:
    return _etat(courante())


@lru_cache(2)
def _etat(langue: Langue) -> dict[str, dict]:
    """Chaque produit : son prix du jour, son prix d'habitude, et l'écart entre les deux."""
    out = {}
    for p in PRODUITS:
        s = prix()[p.id]
        fiche = {
            "id": p.id,
            "nom": t(p.nom, p.en),
            "turc": p.turc,
            "unite": p.unite,
            "rayon": p.rayon,
            "le": t(p.le, p.ens),
            "des": t(p.des, p.ens),
            "feminin": p.feminin,
        }
        vu = max(s) if s else None
        annee = [hebdo()[p.id][d] for d in semaines(52) if d in hebdo()[p.id]]
        if not vu or (dernier() - vu).days > FRAIS or len(annee) < 4:
            out[p.id] = fiche | {
                "present": False,
                "vu": quand(vu) if vu else None,
                "prix": None,
                "habitude": None,
                "ratio": None,
                "niveau": 0,
                "dit": t("pas à la halle en ce moment", "not at the market right now"),
                "ton": "absent",
            }
            continue
        habitude = median(annee)
        # On compare ce qu'on affiche : un prix de 15 lires pour 15 d'habitude ne doit pas dire « un peu plus cher »
        r = s[vu] / habitude
        out[p.id] = fiche | {
            "present": True,
            "vu": quand(vu),
            "prix": s[vu],
            "habitude": round(habitude, 2),
            "ratio": round(r, 3),
            "niveau": niveau(r),
            "dit": dit(r),
            "ton": ton(r),
        }
    return out


def saison(rayon: str, mois: int) -> str:
    return {
        "racines": t("se gardent des semaines", "they keep for weeks"),
        "feuilles": t("à cuisiner vite", "cook them soon"),
        "ete": t("en pleine saison", "in full season") if 6 <= mois <= 9 else t("hors saison en ce moment", "out of season right now"),
        "fruits": t("la saison des agrumes", "citrus season") if mois in (11, 12, 1, 2, 3) else "",
    }[rayon]


def etal() -> dict:
    e = etat()
    la = sorted((x for x in e.values() if x["present"]), key=lambda x: x["ratio"])
    # Une bonne affaire se mange : on ne met pas trois herbes en vitrine
    affaires = [x["id"] for x in la if x["unite"] == "kg"][:3]
    d = dernier()
    return {
        "date": d.isoformat(),
        "date_dite": quand(d),
        "affaires": affaires,
        "eviter": la[-1]["id"] if la and la[-1]["ratio"] > 1.2 else None,
        "rayons": [
            {
                "id": r,
                "nom": t(*nom),
                "texte": saison(r, d.month),
                "produits": [p.id for p in sorted((p for p in PRODUITS if p.rayon == r), key=lambda p: not e[p.id]["present"])],
            }
            for r, nom in RAYONS.items()
        ],
        "produits": e,
    }


@lru_cache(64)
def mois(ident: str) -> list[float | None]:
    """Le prix de chaque mois rapporté à celui de son année : 0,7 veut dire 30 % sous la moyenne.

    Chaque année pèse pareil, et l'année en cours ne compte pas : elle n'est pas finie.
    """
    parts: dict[int, list[float]] = {m: [] for m in range(1, 13)}
    fin = dernier().year
    for a in range(fin - DEBUT_MOIS, fin):
        m = {}
        for d, v in prix()[ident].items():
            if d.year == a:
                m.setdefault(d.month, []).append(v)
        medianes = {k: median(v) for k, v in m.items() if len(v) >= 3}
        if len(medianes) < 4:
            continue
        centre = median(medianes.values())
        for k, v in medianes.items():
            parts[k].append(v / centre)
    # Un mois vu moins de trois années ne dit rien de fiable
    return [round(median(parts[m]), 2) if len(parts[m]) >= 3 else None for m in range(1, 13)]


def suite(ident: str) -> list[dict]:
    """Les huit semaines à venir, en lires."""
    p = previsions()
    depart = hebdo()[ident]
    if ident not in p.get("produits", {}) or not etat()[ident]["present"]:
        return []
    d = dt.date.fromisoformat(p["semaine"])
    if d not in depart:
        return []
    return [
        {
            "h": x["h"],
            "semaine": (d + dt.timedelta(weeks=x["h"])).isoformat(),
            **{k: round(depart[d] * x[k], 1) for k in ("bas", "milieu", "haut")},
        }
        for x in p["produits"][ident]
    ]


def produit(ident: str) -> dict | None:
    if ident not in PAR_ID:
        return None
    e = etat()[ident]
    h = hebdo()[ident]
    m = mois(ident)
    connus = {k: v for k, v in enumerate(m) if v is not None}
    bons = sorted(connus, key=connus.get)[:2] if connus else []
    serie = [{"semaine": d.isoformat(), "prix": h.get(d)} for d in semaines()]
    vus = [x["prix"] for x in serie if x["prix"]]
    record = None
    if e["present"] and len(vus) > 20:
        record = "haut" if e["prix"] >= max(vus) else "bas" if e["prix"] <= min(vus) else None
    # Dans le même rayon, à la halle aujourd'hui, et vraiment moins cher
    ailleurs = [
        x
        for x in etat().values()
        if x["rayon"] in ({"ete", "feuilles", "racines"} if e["rayon"] != "fruits" else {"fruits"})
        and x["id"] != ident
        and x["present"]
        and x["unite"] == e["unite"]
    ]
    proches = [x for x in ailleurs if x["id"] in ECHANGES.get(ident, {}) or x["rayon"] == e["rayon"]]
    ref = e["prix"] or float("inf")
    remplace = sorted((x for x in proches if x["prix"] < ref), key=lambda x: (x["id"] not in ECHANGES.get(ident, {}), x["ratio"]))[:3]
    il_y_a = h.get(lundi(dernier()) - dt.timedelta(weeks=4))
    return e | {
        "date_dite": quand(dernier()),
        "serie": serie,
        "suite": suite(ident),
        "il_y_a_un_mois": il_y_a,
        "record": record,
        "mois": m,
        "bons_mois": sorted(bons),
        "remplace": [
            {"id": x["id"], "nom": x["nom"], "turc": x["turc"], "prix": x["prix"], "dit": x["dit"], "ton": x["ton"]} for x in remplace
        ],
        "plats": [{"id": p.id, "nom": nom_plat(p)} for p in PLATS if ident in p.quantites],
        "gain": mesures().get("gain_produit", {}).get(ident),
    }


def lignes(ident: str, echange: str | None = None, personnes: int = PERSONNES) -> list[dict]:
    """Chaque légume du plat, sa quantité et ce qu'il coûte. `echange` vaut « aubergine:courgette »."""
    de, _, vers = (echange or "").partition(":")
    p = PLAT[ident]
    out = []
    for i, q in p.quantites.items():
        j = vers if i == de and (ident, i) not in INTOUCHABLES and vers in ECHANGES.get(i, {}) else i
        e = etat()[j]
        q *= personnes
        cout = None if e["prix"] is None else round(e["prix"] * (q / 1000 if e["unite"] == "kg" else q), 2)
        out.append(
            {
                "id": j,
                "nom": e["nom"],
                "le": e["le"],
                "turc": e["turc"],
                "unite": e["unite"],
                "quantite": q,
                "prix": e["prix"],
                "cout": cout,
                "ratio": e["ratio"],
                "niveau": e["niveau"],
                "dit": e["dit"],
                "ton": e["ton"],
                "a_la_place": i if j != i else None,
            }
        )
    return out


def cout(l: list[dict]) -> float:
    return round(sum(x["cout"] or 0 for x in l), 2)


def histoire(l: list[dict]) -> list[dict]:
    """Le même panier, semaine après semaine, au prix de l'époque. Un légume absent ne compte pas."""
    out = []
    for d in semaines():
        parts = {}
        for x in l:
            v = hebdo()[x["id"]].get(d)
            if v and x["prix"]:
                parts[x["id"]] = round(v * (x["quantite"] / 1000 if x["unite"] == "kg" else x["quantite"]), 2)
        out.append({"semaine": d.isoformat(), "parts": parts})
    return out


def meilleur_echange(ident: str, l: list[dict]) -> dict | None:
    """L'échange qui fait gagner le plus, s'il vaut la peine d'être proposé."""
    total, mieux = cout(l), None
    for x in l:
        if x["cout"] is None or x["a_la_place"] or (ident, x["id"]) in INTOUCHABLES:
            continue
        for vers, pourquoi in ECHANGES.get(x["id"], {}).items():
            e = etat()[vers]
            if not e["present"] or vers in {y["id"] for y in l} or e["unite"] != x["unite"]:
                continue
            nouveau = round(total - x["cout"] + e["prix"] * x["quantite"] / 1000, 2)
            if nouveau < 0.92 * total and (not mieux or nouveau < mieux["total"]):
                mieux = {
                    "de": x["id"],
                    "vers": vers,
                    "le": etat()[x["id"]]["le"],
                    "de_vers": e["le"],
                    "total": nouveau,
                    "pourquoi": t(*pourquoi),
                }
    return mieux


def nom_plat(p: Plat) -> str:
    return t(p.nom, p.en[0].upper() + p.en[1:])


def essentiel(ident: str, l: list[dict]) -> str | None:
    """Une soupe de gombo sans gombo n'est pas une bonne affaire."""
    return next((x["nom"] for x in l if x["cout"] is None and (ident, x["id"]) in INTOUCHABLES), None)


def plats() -> list[dict]:
    out = [
        {
            "id": p.id,
            "nom": nom_plat(p),
            "pays": t(p.pays, p.pays_en),
            "total": cout(l := lignes(p.id)),
            "manque": [x["nom"] for x in l if x["cout"] is None],
            "essentiel": essentiel(p.id, l),
        }
        for p in PLATS
    ]
    return sorted(out, key=lambda x: x["total"])


def moment(semaine: str) -> str:
    """« en juin », ou « il y a un an » : fin décembre, « en décembre » ne dirait pas lequel."""
    d = dt.date.fromisoformat(semaine)
    return t("il y a un an", "a year ago") if (dernier() - d).days > 320 else t(f"en {MOIS[d.month - 1]}", f"in {MONTHS[d.month - 1]}")


def plat(ident: str, echange: str | None = None, personnes: int = PERSONNES) -> dict | None:
    if ident not in PLAT:
        return None
    p = PLAT[ident]
    l = lignes(ident, echange, personnes)
    h = histoire(l)
    voulus = {x["id"] for x in l if x["prix"]}
    pleines = [(x["semaine"], round(sum(x["parts"].values()), 2)) for x in h if set(x["parts"]) == voulus]
    bas = min(pleines, key=lambda x: x[1]) if pleines else None
    return {
        "id": p.id,
        "nom": nom_plat(p),
        "pays": t(p.pays, p.pays_en),
        "le": t(p.le, p.en),
        "feminin": p.feminin,
        "source": p.source,
        "absents": t(p.absents, p.absents_en),
        "essentiel": essentiel(ident, l),
        "personnes": personnes,
        "lignes": l,
        "total": cout(l),
        "habitude": round(median(v for _, v in pleines), 2) if pleines else None,
        "plus_bas": {"semaine": bas[0], "total": bas[1], "quand": moment(bas[0])} if bas else None,
        "echange": meilleur_echange(ident, l),
        "histoire": h,
    }


def methode() -> dict:
    s = prix()
    tous = [d for x in s.values() for d in x]
    return {
        "prix": len(tous),
        "jours": len(set(tous)),
        "debut": min(tous).year,
        "date_dite": quand(dernier()),
        "produits": len(PRODUITS),
        "mesures": mesures() or None,
        "noms": {p.id: t(p.le, p.ens) for p in PRODUITS},
    }
