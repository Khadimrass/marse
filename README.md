# Marsé

Français | [English](README.en.md)

**Quoi acheter au marché cette semaine, et quoi laisser.** Marsé suit chaque jour les prix de la halle d'İzmir, prévoit les huit semaines suivantes et calcule ce que coûtent les légumes d'un plat.

**En ligne, en français et en anglais : [marse-i40c.onrender.com](https://marse-i40c.onrender.com)** (hébergement gratuit : la première visite réveille le serveur, compte jusqu'à une minute)

![L'étal du jour](docs/captures/etal.png)

Plus la cagette est remplie, moins le produit est cher par rapport à ses douze derniers mois.

| Un produit | Un plat | Sur téléphone |
| --- | --- | --- |
| ![Aubergine](docs/captures/produit.png) | ![Thiéboudienne](docs/captures/plat.png) | <img src="docs/captures/telephone.png" width="200" alt="L'étal sur téléphone"> |

## Ce que fait le site

- **L'étal** : 26 fruits et légumes, leur prix du jour, et l'écart avec leur prix d'habitude.
- **Un produit** : un an de prix, la prévision avec sa fourchette, les mois où il est le moins cher, et quoi prendre à la place.
- **Un plat** : 11 plats du Sénégal, du Maroc, de Tunisie, d'Éthiopie et de Turquie, le coût de leurs légumes, et l'échange qui le fait baisser.
- **Le panier** et les prix suivis restent sur l'appareil, sans compte. Le site s'ouvre hors ligne après une première visite.

## Les données

Les prix viennent du [portail de données ouvertes de la mairie d'İzmir](https://acikveri.bizizmir.com/dataset/sebze-ve-meyve-hal-fiyatlari), sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) : 140 999 prix retenus, sur 5 937 jours, de 2006 à décembre 2026. Une tâche GitHub Actions ajoute le bulletin du jour, sauf le dimanche.

Marsé regroupe les variétés d'un même produit (médiane), puis calcule des prix hebdomadaires.

## Ce que vaut la prévision

Le modèle part d'une règle simple, « le prix bougera comme les autres années à cette époque », et n'apprend que ce qu'elle rate : trois arbres boostés (scikit-learn) pour le bas, le milieu et le haut de la fourchette, dont la largeur est réglée sur l'année précédente.

J'ai choisi ses réglages sur 2019 à 2022, puis mesuré une seule fois sur 2023 à 2026. Pour chaque année, le modèle n'a vu que les prix d'avant. 39 813 prévisions, d'une à huit semaines :

| Méthode | Erreur moyenne | Bon sens quand le prix bouge de plus de 10 % |
| --- | --- | --- |
| Le prix ne bougera pas | 21,7 % | |
| Comme les autres années | 20,6 % | 68,7 % |
| **Marsé** | **19,6 %** | **72,1 %** |

- Le gain est de 8,7 % sur la première règle (de 3,8 à 12,0 % en tirant les trimestres au hasard) et de 4,2 % sur la seconde (de 2,6 à 5,5 %).
- Répondre « ça va monter » à chaque fois donnerait déjà 58,7 % de bon sens, à cause de l'inflation.
- La fourchette annoncée à 80 % contient le vrai prix 79,8 % du temps.
- À une ou deux semaines, Marsé ne fait pas mieux que « le prix ne bougera pas ». Il devient utile à partir de trois.
- Il fait pire que cette règle pour l'ail, l'aneth, le gombo, la menthe, l'oignon, la pomme de terre et le persil. La page de ces produits le dit.

Ces chiffres sont ceux du 28 décembre 2026. La page Méthode affiche les plus récents, remesurés chaque lundi.

## Limites

Ce sont des prix de gros, à İzmir : au marché, il faut ajouter la marge du marchand. La halle ne publie ni l'origine, ni la qualité, ni le bio. Les quantités des plats africains viennent des recettes de [Saf](https://github.com/Khadimrass/saf) ; celles des plats turcs sont des quantités familiales.

## Lancer le projet

```bash
pip install -e ".[dev,modele]"
uvicorn marse.api:app --reload           # l'API, sur le port 8000
cd frontend && npm install && npm run dev # le site, sur le port 5173
```

```bash
python outils/telecharger.py jour    # les bulletins qui manquent
python outils/entrainer.py prevoir   # les huit semaines à venir
python outils/entrainer.py evaluer   # rejouer 2023 à aujourd'hui
pytest && (cd frontend && npm test)
```

Ou avec Docker : `docker build -t marse . && docker run -p 8000:8000 marse`

## Organisation

- `marse/produits.py`, `marse/plats.py` : ce qui est suivi
- `marse/etal.py`, `marse/api.py` : ce que lit le site, sans numpy ni scikit-learn
- `marse/modele/` : la prévision, calculée hors ligne
- `outils/` : téléchargement, évaluation, prévision
- `frontend/` : React, TypeScript, Vite
