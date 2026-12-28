import pytest
from fastapi.testclient import TestClient

from marse import etal
from marse.api import app
from marse.plats import ECHANGES, INTOUCHABLES, PLATS
from marse.produits import PAR_ID, PRODUITS

client = TestClient(app)


@pytest.mark.parametrize("ratio,rangees", [(0.4, 5), (0.6, 5), (0.7, 4), (1.0, 3), (1.3, 2), (3.0, 1)])
def test_la_cagette_se_remplit_quand_le_prix_descend(ratio, rangees):
    assert etal.niveau(ratio) == rangees


@pytest.mark.parametrize(
    "ratio,mots",
    [
        (0.5, "moitié prix"),
        (0.75, "un quart moins cher"),
        (1.0, "comme d'habitude"),
        (1.35, "un tiers plus cher"),
        (2.0, "deux fois plus cher"),
        (5, "plus de trois fois plus cher"),
    ],
)
def test_les_mots_suivent_les_chiffres(ratio, mots):
    assert etal.dit(ratio) == mots


def test_l_etal_montre_chaque_produit_une_fois():
    e = client.get("/api/etal").json()
    ranges = [i for r in e["rayons"] for i in r["produits"]]
    assert sorted(ranges) == sorted(PAR_ID) == sorted(e["produits"])
    affaires = [e["produits"][i] for i in e["affaires"]]
    assert len(affaires) == 3 and all(a["present"] and a["unite"] == "kg" for a in affaires)
    assert [a["ratio"] for a in affaires] == sorted(a["ratio"] for a in affaires)


@pytest.mark.parametrize("ident", PAR_ID)
def test_la_page_de_chaque_produit(ident):
    p = client.get(f"/api/produits/{ident}").json()
    assert len(p["serie"]) == 53 and len(p["mois"]) == 12
    assert all(s["bas"] <= s["milieu"] <= s["haut"] for s in p["suite"])
    assert all(v["prix"] < (p["prix"] or 1e9) for v in p["remplace"])
    if not p["present"]:
        assert p["suite"] == [] and p["niveau"] == 0


@pytest.mark.parametrize("p", PLATS, ids=lambda p: p.id)
def test_le_cout_d_un_plat_est_la_somme_de_ses_legumes(p):
    r = client.get(f"/api/plats/{p.id}").json()
    assert r["total"] == pytest.approx(sum(l["cout"] or 0 for l in r["lignes"]), abs=0.02)
    double = client.get(f"/api/plats/{p.id}?personnes=8").json()
    assert double["total"] == pytest.approx(2 * r["total"], abs=0.1)
    if x := r["echange"]:
        apres = client.get(f"/api/plats/{p.id}", params={"echange": f"{x['de']}:{x['vers']}"}).json()
        assert apres["total"] == pytest.approx(x["total"], abs=0.02) and apres["total"] < r["total"]


def test_un_echange_ne_touche_pas_au_coeur_du_plat():
    avant = client.get("/api/plats/yassa").json()["total"]
    assert client.get("/api/plats/yassa?echange=oignon:poireau").json()["total"] == avant
    # Ni à un échange inventé dans l'adresse
    assert client.get("/api/plats/thieb?echange=aubergine:pasteque").json()["total"] == client.get("/api/plats/thieb").json()["total"]


def test_les_plats_ne_citent_que_des_produits_suivis():
    ids = {i for p in PLATS for i in p.quantites} | set(ECHANGES) | {j for v in ECHANGES.values() for j in v} | {i for _, i in INTOUCHABLES}
    assert ids <= set(PAR_ID)
    assert all(p.le and p.des for p in PRODUITS)


def test_adresses_inconnues():
    assert client.get("/api/produits/pizza").status_code == 404
    assert client.get("/api/plats/pizza").status_code == 404
    assert client.get("/api/rien").status_code == 404
    assert client.get("/api/plats/thieb?personnes=99").status_code == 422
    assert client.get("/api/sante").json()["ok"]


def test_un_chemin_ne_sort_pas_du_site():
    r = client.get("/..%2f..%2fpyproject.toml")
    assert "[project]" not in r.text


def test_l_anglais_ne_se_melange_pas_au_francais():
    """La langue suit la demande, même quand les deux se croisent : rien ne reste en mémoire d'une réponse à l'autre."""
    for _ in range(2):
        fr, en = (client.get(f"/api/produits/aubergine?langue={l}").json() for l in ("fr", "en"))
        assert (fr["nom"], en["le"]) == ("Aubergine", "aubergines")
        assert fr["le"] == "l'aubergine" and fr["prix"] == en["prix"]
        assert "décembre" not in en["date_dite"]
    assert client.get("/api/etal?langue=en").json()["rayons"][0]["nom"] == "Roots"
    assert client.get("/api/etal").json()["rayons"][0]["nom"] == "Racines"
    assert client.get("/api/etal?langue=de").status_code == 422


def test_aucun_francais_dans_les_reponses_anglaises():
    pages = [
        "/api/etal",
        "/api/plats",
        "/api/methode",
        *(f"/api/produits/{p.id}" for p in PRODUITS),
        *(f"/api/plats/{p.id}" for p in PLATS),
    ]
    for page in pages:
        texte = client.get(f"{page}?langue=en").text.lower()
        for mot in (" le ", " la ", " les ", " d'", "l'", "cher", "é ", "légume", "œuf"):
            assert mot not in texte, (page, mot)
