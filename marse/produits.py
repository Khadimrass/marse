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


RAYONS = {"racines": "Racines", "feuilles": "Feuilles et herbes", "ete": "Légumes d'été", "fruits": "Fruits"}

PRODUITS = [
    Produit("carotte", "Carotte", "havuç", "racines", r"^HAVUC"),
    Produit("oignon", "Oignon", "kuru soğan", "racines", r"^SOGAN KURU"),
    Produit("patate", "Pomme de terre", "patates", "racines", r"^PATATES"),
    Produit("ail", "Ail", "kuru sarımsak", "racines", r"^SARIMSAK KURU"),
    Produit("betterave", "Betterave", "pancar", "racines", r"^PANCAR"),
    Produit("celeri", "Céleri-rave", "kereviz", "racines", r"^KEREVIZ"),
    Produit("epinard", "Épinard", "ıspanak", "feuilles", r"^ISPANAK"),
    Produit("chou", "Chou blanc", "beyaz lahana", "feuilles", r"^LAHANA BEYAZ"),
    Produit("poireau", "Poireau", "pırasa", "feuilles", r"^PIRASA"),
    Produit("choufleur", "Chou-fleur", "karnabahar", "feuilles", r"^KARNABAHAR|^KARNIBAHAR"),
    Produit("persil", "Persil", "maydanoz", "feuilles", r"MAYDONOZ|MAYDANOZ", "botte"),
    Produit("aneth", "Aneth", "dereotu", "feuilles", r"DEREOTU", "botte"),
    Produit("menthe", "Menthe", "nane", "feuilles", r"^Y\.? ?NANE|^NANE", "botte"),
    Produit("tomate", "Tomate", "domates", "ete", r"^DOMATES(?!.*(CHERRY|KOKTEYL|SALCALIK))"),
    Produit("aubergine", "Aubergine", "patlıcan", "ete", r"^PATLICAN"),
    Produit("courgette", "Courgette", "kabak", "ete", r"^KABAK (TAZE|SAKIZ)"),
    Produit("concombre", "Concombre", "salatalık", "ete", r"^SALATALIK(?!.*TURSU)"),
    Produit("charliston", "Poivron çarliston", "çarliston biber", "ete", r"^BIBER.*CARL"),
    Produit("haricot", "Haricot vert", "taze fasulye", "ete", r"^FASULYE(?!.*(KURU|BARBUN))"),
    Produit("gombo", "Gombo", "bamya", "ete", r"^BAMYA"),
    Produit("citron", "Citron", "limon", "fruits", r"^LIMON"),
    Produit("orange", "Orange", "portakal", "fruits", r"^PORTAKAL"),
    Produit("mandarine", "Mandarine", "mandalina", "fruits", r"^MANDALINA"),
    Produit("banane", "Banane", "yerli muz", "fruits", r"^MUZ YERLI"),
    Produit("grenade", "Grenade", "nar", "fruits", r"^NAR( |$)"),
    Produit("pasteque", "Pastèque", "karpuz", "fruits", r"^KARPUZ"),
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
