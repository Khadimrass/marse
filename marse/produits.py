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
    en: str = ""  # le nom anglais, et son pluriel
    ens: str = ""


RAYONS = {
    "racines": ("Racines", "Roots"),
    "feuilles": ("Feuilles et herbes", "Leaves and herbs"),
    "ete": ("Légumes d'été", "Summer vegetables"),
    "fruits": ("Fruits", "Fruit"),
}

PRODUITS = [
    Produit("carotte", "Carotte", "havuç", "racines", r"^HAVUC", le="la carotte", des="carottes", en="Carrot", ens="carrots"),
    Produit(
        "oignon", "Oignon", "kuru soğan", "racines", r"^SOGAN KURU", le="l'oignon", des="oignons", feminin=False, en="Onion", ens="onions"
    ),
    Produit(
        "patate",
        "Pomme de terre",
        "patates",
        "racines",
        r"^PATATES",
        le="la pomme de terre",
        des="pommes de terre",
        en="Potato",
        ens="potatoes",
    ),
    Produit("ail", "Ail", "kuru sarımsak", "racines", r"^SARIMSAK KURU", le="l'ail", des="ail", feminin=False, en="Garlic", ens="garlic"),
    Produit("betterave", "Betterave", "pancar", "racines", r"^PANCAR", le="la betterave", des="betteraves", en="Beetroot", ens="beetroot"),
    Produit(
        "celeri",
        "Céleri-rave",
        "kereviz",
        "racines",
        r"^KEREVIZ",
        le="le céleri-rave",
        des="céleri-rave",
        feminin=False,
        en="Celeriac",
        ens="celeriac",
    ),
    Produit(
        "epinard", "Épinard", "ıspanak", "feuilles", r"^ISPANAK", le="l'épinard", des="épinards", feminin=False, en="Spinach", ens="spinach"
    ),
    Produit(
        "chou",
        "Chou blanc",
        "beyaz lahana",
        "feuilles",
        r"^LAHANA BEYAZ",
        le="le chou blanc",
        des="chou blanc",
        feminin=False,
        en="White cabbage",
        ens="white cabbage",
    ),
    Produit("poireau", "Poireau", "pırasa", "feuilles", r"^PIRASA", le="le poireau", des="poireaux", feminin=False, en="Leek", ens="leeks"),
    Produit(
        "choufleur",
        "Chou-fleur",
        "karnabahar",
        "feuilles",
        r"^KARNABAHAR|^KARNIBAHAR",
        le="le chou-fleur",
        des="chou-fleur",
        feminin=False,
        en="Cauliflower",
        ens="cauliflower",
    ),
    Produit(
        "persil",
        "Persil",
        "maydanoz",
        "feuilles",
        r"MAYDONOZ|MAYDANOZ",
        "botte",
        le="le persil",
        des="persil",
        feminin=False,
        en="Parsley",
        ens="parsley",
    ),
    Produit("aneth", "Aneth", "dereotu", "feuilles", r"DEREOTU", "botte", le="l'aneth", des="aneth", feminin=False, en="Dill", ens="dill"),
    Produit("menthe", "Menthe", "nane", "feuilles", r"^Y\.? ?NANE|^NANE", "botte", le="la menthe", des="menthe", en="Mint", ens="mint"),
    Produit(
        "tomate",
        "Tomate",
        "domates",
        "ete",
        r"^DOMATES(?!.*(CHERRY|KOKTEYL|SALCALIK))",
        le="la tomate",
        des="tomates",
        en="Tomato",
        ens="tomatoes",
    ),
    Produit(
        "aubergine", "Aubergine", "patlıcan", "ete", r"^PATLICAN", le="l'aubergine", des="aubergines", en="Aubergine", ens="aubergines"
    ),
    Produit(
        "courgette",
        "Courgette",
        "kabak",
        "ete",
        r"^KABAK (TAZE|SAKIZ)",
        le="la courgette",
        des="courgettes",
        en="Courgette",
        ens="courgettes",
    ),
    Produit(
        "concombre",
        "Concombre",
        "salatalık",
        "ete",
        r"^SALATALIK(?!.*TURSU)",
        le="le concombre",
        des="concombres",
        feminin=False,
        en="Cucumber",
        ens="cucumbers",
    ),
    Produit(
        "charliston",
        "Poivron çarliston",
        "çarliston biber",
        "ete",
        r"^BIBER.*CARL",
        le="le poivron çarliston",
        des="poivrons çarliston",
        feminin=False,
        en="Çarliston pepper",
        ens="Çarliston peppers",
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
        en="Green bean",
        ens="green beans",
    ),
    Produit("gombo", "Gombo", "bamya", "ete", r"^BAMYA", le="le gombo", des="gombos", feminin=False, en="Okra", ens="okra"),
    Produit("citron", "Citron", "limon", "fruits", r"^LIMON", le="le citron", des="citrons", feminin=False, en="Lemon", ens="lemons"),
    Produit("orange", "Orange", "portakal", "fruits", r"^PORTAKAL", le="l'orange", des="oranges", en="Orange", ens="oranges"),
    Produit(
        "mandarine", "Mandarine", "mandalina", "fruits", r"^MANDALINA", le="la mandarine", des="mandarines", en="Mandarin", ens="mandarins"
    ),
    Produit("banane", "Banane", "yerli muz", "fruits", r"^MUZ YERLI", le="la banane", des="bananes", en="Banana", ens="bananas"),
    Produit("grenade", "Grenade", "nar", "fruits", r"^NAR( |$)", le="la grenade", des="grenades", en="Pomegranate", ens="pomegranates"),
    Produit("pasteque", "Pastèque", "karpuz", "fruits", r"^KARPUZ", le="la pastèque", des="pastèques", en="Watermelon", ens="watermelons"),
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
