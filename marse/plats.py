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
    en: str = ""  # le nom dans une phrase anglaise
    pays_en: str = ""
    absents_en: str = ""


PLATS = [
    Plat(
        "thieb",
        "Thiéboudienne",
        "Sénégal",
        "le thiéboudienne",
        {"chou": 75, "carotte": 75, "aubergine": 75, "gombo": 25, "oignon": 60},
        "le poisson, le riz, le manioc et le piment",
        en="thieboudienne",
        pays_en="Senegal",
        absents_en="fish, rice, cassava and chilli",
    ),
    Plat(
        "yassa",
        "Yassa",
        "Sénégal",
        "le yassa",
        {"oignon": 180, "citron": 90, "ail": 5},
        "le poulet, le riz et la moutarde",
        en="yassa",
        pays_en="Senegal",
        absents_en="chicken, rice and mustard",
    ),
    Plat(
        "mafe",
        "Mafé",
        "Sénégal",
        "le mafé",
        {"carotte": 75, "chou": 50, "oignon": 60, "ail": 5},
        "la viande, la pâte d'arachide, la patate douce et le riz",
        en="mafé",
        pays_en="Senegal",
        absents_en="meat, peanut butter, sweet potato and rice",
    ),
    Plat(
        "kandja",
        "Soupou kandja",
        "Sénégal",
        "le soupou kandja",
        {"gombo": 125, "oignon": 60},
        "l'huile de palme, le poisson et le riz",
        en="soupou kandja",
        pays_en="Senegal",
        absents_en="palm oil, fish and rice",
    ),
    Plat(
        "couscous",
        "Couscous",
        "Maroc",
        "le couscous",
        {"carotte": 60, "courgette": 60, "chou": 50, "aubergine": 40, "tomate": 60, "oignon": 60},
        "la viande, la semoule, le navet, le potiron et les pois chiches",
        en="couscous",
        pays_en="Morocco",
        absents_en="meat, semolina, turnip, pumpkin and chickpeas",
    ),
    Plat(
        "chakchouka",
        "Chakchouka",
        "Tunisie",
        "la chakchouka",
        {"tomate": 180, "charliston": 60, "oignon": 60, "ail": 5},
        "les œufs, le pain et l'harissa",
        True,
        en="shakshuka",
        pays_en="Tunisia",
        absents_en="eggs, bread and harissa",
    ),
    Plat(
        "atkilt",
        "Atakilt wat",
        "Éthiopie",
        "l'atakilt wat",
        {"chou": 150, "carotte": 75, "patate": 100, "oignon": 60, "ail": 5},
        "l'injera, le gingembre et le curcuma",
        en="atakilt wat",
        pays_en="Ethiopia",
        absents_en="injera, ginger and turmeric",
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
        en="çoban salatası",
        pays_en="Turkey",
        absents_en="olive oil",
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
        en="menemen",
        pays_en="Turkey",
        absents_en="eggs and oil",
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
        en="mücver",
        pays_en="Turkey",
        absents_en="eggs, flour and cheese",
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
        en="zeytinyağlı pırasa",
        pays_en="Turkey",
        absents_en="rice and olive oil",
    ),
]
PAR_ID = {p.id: p for p in PLATS}
PERSONNES = 4

# Ce qui peut prendre la place d'un légume dans un plat mijoté ou une poêlée, et ce que ça change
ECHANGES: dict[str, dict[str, tuple[str, str]]] = {
    "aubergine": {
        "courgette": (
            "Elle fond dans la sauce comme l'aubergine, avec un goût plus doux.",
            "They melt into the sauce like aubergines, with a milder taste.",
        ),
        "patate": ("Elle prend le goût du bouillon, et cale davantage.", "They soak up the broth and are more filling."),
    },
    "courgette": {
        "aubergine": ("Elle boit plus d'huile et tient mieux à la cuisson.", "They take more oil and hold their shape better."),
        "carotte": ("Plus ferme et plus sucrée, à râper finement.", "Firmer and sweeter: grate them finely."),
    },
    "chou": {
        "choufleur": ("Même famille, à ajouter plus tard : il se défait vite.", "Same family, but add it later: it falls apart quickly."),
        "poireau": ("Plus doux, il fond dans la sauce.", "Milder, and they melt into the sauce."),
    },
    "carotte": {
        "betterave": ("Sucrée aussi, mais elle colore tout le plat.", "Sweet too, but it colours the whole dish."),
        "celeri": ("Même tenue à la cuisson, avec un goût plus marqué.", "It cooks the same way, with a stronger taste."),
    },
    "patate": {
        "celeri": ("Moins farineux, avec un goût plus marqué.", "Less floury, with a stronger taste."),
        "choufleur": ("Plus léger, à ajouter en fin de cuisson.", "Lighter: add it near the end."),
    },
    "poireau": {
        "oignon": (
            "Plus fort et plus sucré : une plus petite quantité suffit souvent.",
            "Stronger and sweeter: a smaller amount is often enough.",
        ),
        "chou": ("Il demande une cuisson plus longue.", "It needs longer cooking."),
    },
    "oignon": {"poireau": ("Plus doux, il fond plus vite.", "Milder, and they soften faster.")},
    "gombo": {
        "haricot": (
            "La forme et le croquant y sont, mais pas le liant du gombo.",
            "Same shape and crunch, but they won't thicken the sauce as okra does.",
        )
    },
}
# Un plat dont le nom même est ce légume perdrait son sens
INTOUCHABLES = {("yassa", "oignon"), ("kandja", "gombo"), ("pirasa", "poireau"), ("coban", "oignon"), ("mucver", "courgette")}
