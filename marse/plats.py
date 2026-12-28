"""Les plats dont on suit le coût, avec leurs fruits et légumes seulement.

Les quantités, en grammes (ou en bottes) pour une personne, viennent des recettes de Saf pour les plats africains.
Celles des plats turcs sont des quantités de cuisine familiale : elles se discutent.
Une pièce est comptée ainsi : oignon, tomate et citron 120 g, poivron çarliston 60 g, gousse d'ail 5 g.
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class Plat:
    id: str
    nom: str
    pays: str
    le: str
    quantites: dict[str, float]
    absents: str = ""  # ce que la halle ne vend pas, ou que Marsé ne suit pas
    feminin: bool = False
    source: str = field(default="Saf")


PLATS = [
    Plat(
        "thieb",
        "Thiéboudienne",
        "Sénégal",
        "le thiéboudienne",
        {"chou": 75, "carotte": 75, "aubergine": 75, "gombo": 25, "oignon": 60},
        "le poisson, le riz, le manioc et le piment",
    ),
    Plat("yassa", "Yassa", "Sénégal", "le yassa", {"oignon": 180, "citron": 90, "ail": 5}, "le poulet, le riz et la moutarde"),
    Plat(
        "mafe",
        "Mafé",
        "Sénégal",
        "le mafé",
        {"carotte": 75, "chou": 50, "oignon": 60, "ail": 5},
        "la viande, la pâte d'arachide, la patate douce et le riz",
    ),
    Plat("kandja", "Soupou kandja", "Sénégal", "le soupou kandja", {"gombo": 125, "oignon": 60}, "l'huile de palme, le poisson et le riz"),
    Plat(
        "couscous",
        "Couscous",
        "Maroc",
        "le couscous",
        {"carotte": 60, "courgette": 60, "chou": 50, "aubergine": 40, "tomate": 60, "oignon": 60},
        "la viande, la semoule, le navet, le potiron et les pois chiches",
    ),
    Plat(
        "chakchouka",
        "Chakchouka",
        "Tunisie",
        "la chakchouka",
        {"tomate": 180, "charliston": 60, "oignon": 60, "ail": 5},
        "les œufs, le pain et l'harissa",
        True,
    ),
    Plat(
        "atkilt",
        "Atakilt wat",
        "Éthiopie",
        "l'atakilt wat",
        {"chou": 150, "carotte": 75, "patate": 100, "oignon": 60, "ail": 5},
        "l'injera, le gingembre et le curcuma",
    ),
    Plat(
        "coban",
        "Çoban salatası",
        "Turquie",
        "la çoban salatası",
        {"tomate": 125, "concombre": 75, "charliston": 25, "oignon": 30, "persil": 0.25, "citron": 30},
        "l'huile d'olive",
        True,
        "maison",
    ),
    Plat(
        "menemen",
        "Menemen",
        "Turquie",
        "le menemen",
        {"tomate": 150, "charliston": 50, "oignon": 30},
        "les œufs et l'huile",
        False,
        "maison",
    ),
    Plat(
        "mucver",
        "Mücver",
        "Turquie",
        "le mücver",
        {"courgette": 150, "aneth": 0.25, "persil": 0.1, "oignon": 30},
        "les œufs, la farine et le fromage",
        False,
        "maison",
    ),
    Plat(
        "pirasa",
        "Zeytinyağlı pırasa",
        "Turquie",
        "la zeytinyağlı pırasa",
        {"poireau": 250, "carotte": 40, "citron": 30, "oignon": 30},
        "le riz et l'huile d'olive",
        True,
        "maison",
    ),
]
PAR_ID = {p.id: p for p in PLATS}
PERSONNES = 4

# Ce qui peut prendre la place d'un légume dans un plat mijoté ou une poêlée, et ce que ça change
ECHANGES = {
    "aubergine": {
        "courgette": "Elle fond dans la sauce comme l'aubergine, avec un goût plus doux.",
        "patate": "Elle prend le goût du bouillon, et cale davantage.",
    },
    "courgette": {
        "aubergine": "Elle boit plus d'huile et tient mieux à la cuisson.",
        "carotte": "Plus ferme et plus sucrée, à râper finement.",
    },
    "chou": {"choufleur": "Même famille, à ajouter plus tard : il se défait vite.", "poireau": "Plus doux, il fond dans la sauce."},
    "carotte": {
        "betterave": "Sucrée aussi, mais elle colore tout le plat.",
        "celeri": "Même tenue à la cuisson, avec un goût plus marqué.",
    },
    "patate": {"celeri": "Moins farineux, avec un goût plus marqué.", "choufleur": "Plus léger, à ajouter en fin de cuisson."},
    "poireau": {
        "oignon": "Plus fort et plus sucré : une plus petite quantité suffit souvent.",
        "chou": "Il demande une cuisson plus longue.",
    },
    "oignon": {"poireau": "Plus doux, il fond plus vite."},
    "gombo": {"haricot": "La forme et le croquant y sont, mais pas le liant du gombo."},
}
# Un plat dont le nom même est ce légume perdrait son sens
INTOUCHABLES = {("yassa", "oignon"), ("kandja", "gombo"), ("pirasa", "poireau"), ("coban", "oignon"), ("mucver", "courgette")}
