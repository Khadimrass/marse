"""L'API de Marsé, et le site React."""

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse

from marse import etal, langue
from marse.langue import t

WEB_DIR = Path(os.environ.get("WEB_DIR", Path(__file__).resolve().parent.parent / "frontend" / "dist"))
PERSONNES = Query(4, ge=1, le=12)
ECHANGE = Query(None, max_length=40, description="« aubergine:courgette » remplace l'une par l'autre")


@asynccontextmanager
async def ouvrir(_: FastAPI):
    etal.etat()  # les prix sont lus avant la première visite, pas pendant
    yield


app = FastAPI(title="Marsé", version="1.0", lifespan=ouvrir, dependencies=[Depends(langue.choisir)])
app.add_middleware(GZipMiddleware, minimum_size=1000)


@app.get("/api/sante")
def sante():
    return {
        "ok": True,
        "dernier_prix": etal.dernier().isoformat(),
        "produits": sum(x["present"] for x in etal.etat().values()),
        "prevision": etal.previsions().get("semaine"),
        "version": os.environ.get("RENDER_GIT_COMMIT", "")[:7] or None,
    }


@app.get("/api/etal")
def lire_etal():
    return etal.etal()


@app.get("/api/produits/{ident}")
def lire_produit(ident: str):
    if not (p := etal.produit(ident)):
        raise HTTPException(404, t("Marsé ne suit pas ce produit.", "Marsé does not track this product."))
    return p


@app.get("/api/plats")
def lire_plats():
    return etal.plats()


@app.get("/api/plats/{ident}")
def lire_plat(ident: str, personnes: int = PERSONNES, echange: str | None = ECHANGE):
    if not (p := etal.plat(ident, echange, personnes)):
        raise HTTPException(404, t("Ce plat n'est pas dans Marsé.", "This dish is not in Marsé."))
    return p


@app.get("/api/methode")
def lire_methode():
    return etal.methode()


@app.get("/{chemin:path}", include_in_schema=False)
def site(chemin: str):
    if chemin.startswith("api/"):
        raise HTTPException(404)
    cible = (WEB_DIR / chemin).resolve()
    if chemin and cible.is_file() and WEB_DIR.resolve() in cible.parents:
        # Les fichiers de /assets portent une empreinte dans leur nom : ils ne changent jamais
        cache = "public, max-age=31536000, immutable" if chemin.startswith("assets/") else "no-cache"
        return FileResponse(cible, headers={"Cache-Control": cache})
    index = WEB_DIR / "index.html"
    if not index.exists():
        raise HTTPException(404, "Le site n'est pas compilé (npm run build dans frontend/).")
    return FileResponse(index, headers={"Cache-Control": "no-cache"})
