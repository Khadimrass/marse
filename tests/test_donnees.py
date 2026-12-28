import pytest

from marse.produits import PRODUITS, RAYONS, reconnaitre, simple
from outils.telecharger import archive, jour, resumer


@pytest.mark.parametrize(
    ("nom", "unite", "attendu"),
    [
        ("SOGAN   KURU", "KG", "oignon"),
        ("SOĞAN   KURU", "kg", "oignon"),
        ("SOĞAN   TAZE", "KG", None),
        ("DOMATES SERA", "KG", "tomate"),
        ("DOMATES CHERRY", "KG", None),
        ("BİBER ÇARLİSTON", "KG", "charliston"),
        ("Y.MAYDONOZ", "BAĞ", "persil"),
        ("ISPANAK", "KG", "epinard"),
        ("NAR", "KG", "grenade"),
        ("NARENCIYE", "KG", None),
        ("LİMON LAMAS", "KG", "citron"),
        ("MARUL", "ADET", None),
        ("KABAK  BAL", "KG", None),
        ("KABAK TAZE", "KG", "courgette"),
        ("HAVUÇ", "ADET", None),
    ],
)
def test_reconnaitre(nom, unite, attendu):
    assert reconnaitre(nom, unite) == attendu


def test_simple_connait_les_deux_i_turcs():
    assert simple("ıspanak") == simple("ISPANAK") == "ISPANAK"
    assert simple("limon") == simple("LİMON") == "LIMON"


def test_un_prix_par_produit_et_par_jour():
    prix = resumer(
        [
            ("2026-12-28", "DOMATES SERA", "KG", 70, 130, 100),
            ("2026-12-28", "DOMATES  BEEF", "KG", 50, 110, 80),
            ("2026-12-28", "DOMATES PEMBE", "KG", 70, 120, 95),
            ("2026-12-28", "DOMATES TARLA", "KG", 0, 0, 0),
        ]
    )
    assert prix == {("2026-12-28", "tomate"): (70, 120, 95)}


@pytest.mark.parametrize("texte", ["2024-12-31T00:00:00", "31.12.2024", "31/12/2024", "2024-12-31 00:00:00"])
def test_dates(texte):
    assert jour(texte) == "2024-12-31"


@pytest.mark.parametrize("sep", [",", ";"])
def test_archive(sep):
    lignes = ["TARIH,MAL_TURU,MAL_ADI,BIRIM,ASGARI_UCRET,AZAMI_UCRET,ORTALAMA_UCRET", "2006-12-29,SEBZE,PATLICAN TOPAN,KG,2,3,2.5"]
    assert archive("\n".join(lignes).replace(",", sep).encode("utf-8-sig")) == {("2006-12-29", "aubergine"): (2, 3, 2.5)}


def test_chaque_produit_a_un_rayon():
    assert {p.rayon for p in PRODUITS} == set(RAYONS)
    assert len({p.id for p in PRODUITS}) == len(PRODUITS)
