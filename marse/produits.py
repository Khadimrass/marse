"""Les produits suivis, et comment les reconnaître dans les bulletins de la halle.

La halle change ses libellés au fil des ans : « SOGAN   KURU », « SOĞAN   KURU »... On compare donc
des noms sans accents ni espaces doubles. Un produit regroupe plusieurs variétés : son prix du jour
est la médiane de leurs prix moyens.
"""

import re
import unicodedata
from dataclasses import dataclass


@dataclass(frozen=True)
class Produit:
    id: str
    nom: str
    turc: str
    rayon: str
    motif: str
    unite: str = "kg"
    # Pour écrire des phrases : « la carotte », « des carottes » ; accord au féminin ou non
    le: str = ""
    des: str = ""
    feminin: bool = True


RAYONS = {"racines": "Racines", "feuilles": "Feuilles et herbes", "ete": "Légumes d'été", "fruits": "Fruits"}

PRODUITS = [
    Produit("carotte", "Carotte", "havuç", "racines", r"^HAVUC", le="la carotte", des="carottes"),
    Produit("oignon", "Oignon", "kuru soğan", "racines", r"^SOGAN KURU", le="l'oignon", des="oignons", feminin=False),
    Produit("patate", "Pomme de terre", "patates", "racines", r"^PATATES", le="la pomme de terre", des="pommes de terre"),
    Produit("ail", "Ail", "kuru sarımsak", "racines", r"^SARIMSAK KURU", le="l'ail", des="ail", feminin=False),
    Produit("betterave", "Betterave", "pancar", "racines", r"^PANCAR", le="la betterave", des="betteraves"),
    Produit("celeri", "Céleri-rave", "kereviz", "racines", r"^KEREVIZ", le="le céleri-rave", des="céleri-rave", feminin=False),
    Produit("epinard", "Épinard", "ıspanak", "feuilles", r"^ISPANAK", le="l'épinard", des="épinards", feminin=False),
    Produit("chou", "Chou blanc", "beyaz lahana", "feuilles", r"^LAHANA BEYAZ", le="le chou blanc", des="chou blanc", feminin=False),
    Produit("poireau", "Poireau", "pırasa", "feuilles", r"^PIRASA", le="le poireau", des="poireaux", feminin=False),
    Produit(
        "choufleur", "Chou-fleur", "karnabahar", "feuilles", r"^KARNABAHAR|^KARNIBAHAR", le="le chou-fleur", des="chou-fleur", feminin=False
    ),
    Produit("persil", "Persil", "maydanoz", "feuilles", r"MAYDONOZ|MAYDANOZ", "botte", le="le persil", des="persil", feminin=False),
    Produit("aneth", "Aneth", "dereotu", "feuilles", r"DEREOTU", "botte", le="l'aneth", des="aneth", feminin=False),
    Produit("menthe", "Menthe", "nane", "feuilles", r"^Y\.? ?NANE|^NANE", "botte", le="la menthe", des="menthe"),
    Produit("tomate", "Tomate", "domates", "ete", r"^DOMATES(?!.*(CHERRY|KOKTEYL|SALCALIK))", le="la tomate", des="tomates"),
    Produit("aubergine", "Aubergine", "patlıcan", "ete", r"^PATLICAN", le="l'aubergine", des="aubergines"),
    Produit("courgette", "Courgette", "kabak", "ete", r"^KABAK (TAZE|SAKIZ)", le="la courgette", des="courgettes"),
    Produit("concombre", "Concombre", "salatalık", "ete", r"^SALATALIK(?!.*TURSU)", le="le concombre", des="concombres", feminin=False),
    Produit(
        "charliston",
        "Poivron çarliston",
        "çarliston biber",
        "ete",
        r"^BIBER.*CARL",
        le="le poivron çarliston",
        des="poivrons çarliston",
        feminin=False,
    ),
    Produit(
        "haricot",
        "Haricot vert",
        "taze fasulye",
        "ete",
        r"^FASULYE(?!.*(KURU|BARBUN))",
        le="le haricot vert",
        des="haricots verts",
        feminin=False,
    ),
    Produit("gombo", "Gombo", "bamya", "ete", r"^BAMYA", le="le gombo", des="gombos", feminin=False),
    Produit("citron", "Citron", "limon", "fruits", r"^LIMON", le="le citron", des="citrons", feminin=False),
    Produit("orange", "Orange", "portakal", "fruits", r"^PORTAKAL", le="l'orange", des="oranges"),
    Produit("mandarine", "Mandarine", "mandalina", "fruits", r"^MANDALINA", le="la mandarine", des="mandarines"),
    Produit("banane", "Banane", "yerli muz", "fruits", r"^MUZ YERLI", le="la banane", des="bananes"),
    Produit("grenade", "Grenade", "nar", "fruits", r"^NAR( |$)", le="la grenade", des="grenades"),
    Produit("pasteque", "Pastèque", "karpuz", "fruits", r"^KARPUZ", le="la pastèque", des="pastèques"),
]
PAR_ID = {p.id: p for p in PRODUITS}
UNITES = {"KG": "kg", "KILO": "kg", "BAG": "botte", "DEMET": "botte"}
_MOTIFS = [(p, re.compile(p.motif)) for p in PRODUITS]


def simple(texte: str) -> str:
    """Majuscules, sans accents turcs, espaces simples."""
    texte = str(texte).replace("ı", "i").replace("İ", "I").upper()
    texte = "".join(c for c in unicodedata.normalize("NFKD", texte) if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", texte).strip()


def reconnaitre(nom: str, unite: str) -> str | None:
    """Le produit suivi, ou rien. L'unité doit être la bonne : un prix à la pièce fausserait le prix au kilo."""
    n, u = simple(nom), UNITES.get(simple(unite))
    return next((p.id for p, motif in _MOTIFS if p.unite == u and motif.search(n)), None)
