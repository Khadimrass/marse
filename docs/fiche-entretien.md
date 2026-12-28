# Fiche entretien : Marsé

## L'idée en trois phrases

En Turquie, le prix d'un légume peut tripler entre l'été et l'hiver, et l'inflation empêche de savoir si un prix est bon. Marsé suit chaque jour les prix de la halle d'İzmir, dit ce qui est bon marché par rapport à d'habitude, et prévoit les huit semaines suivantes avec une fourchette. Il calcule aussi ce que coûtent les légumes d'un plat, et quel échange fait baisser l'addition.

## Les choix techniques

- **Deux règles simples à battre d'abord.** « Le prix ne bougera pas » et « comme les autres années ». Sans elles, un chiffre d'erreur ne veut rien dire.
- **Apprendre l'écart à la saison, pas le prix.** Le modèle part de la règle la plus forte et corrige ce qu'elle rate.
- **Des indices comparés au panier entier.** Sinon, une année de forte inflation ressemble à du jamais vu.
- **Une fourchette calibrée.** Sa largeur est réglée sur l'année précédente (prédiction conforme).
- **Tout est calculé hors ligne**, dans GitHub Actions. Le serveur lit deux fichiers et répond en quelques millisecondes.
- **Pas de base de données** : un fichier compressé d'environ 500 Ko contient vingt ans de prix.

## Huit questions probables

**Comment as-tu évalué le modèle ?**
En rejouant le passé : pour chaque année de test, il n'a vu que ce qui précède. J'ai choisi les réglages sur 2019 à 2022, puis mesuré une seule fois sur 2023 à 2026, soit 39 813 prévisions.

**Quel résultat ?**
19,6 % d'erreur moyenne, contre 21,7 % si on dit que rien ne bouge et 20,6 % avec la saison seule. Le bon sens 72,1 % du temps quand le prix bouge vraiment. La fourchette à 80 % tient 79,8 % du temps.

**Seulement 8,7 % de mieux ?**
Oui, et l'intervalle va de 3,8 à 12 %. Un prix de légume dépend du gel, de l'essence et des exportations, que je n'ai pas. À une ou deux semaines, je ne fais pas mieux que « rien ne bouge » ; le gain vient au-delà.

**Qu'est-ce qui n'a pas marché ?**
Mon premier modèle apprenait tout le mouvement d'un coup. Il perdait contre la règle de saison, surtout en 2022, quand l'inflation a explosé. J'ai gardé la règle et n'ai appris que le reste.

**Comment évites-tu de voir l'avenir par erreur ?**
Un test coupe les données à une date et vérifie que chaque indice calculé avant reste identique. Je retire aussi de l'apprentissage les prévisions dont l'arrivée tombe dans l'année de test.

**Pourquoi un intervalle par trimestres ?**
Deux semaines voisines se ressemblent. Tirer des lignes au hasard donnerait un intervalle trop étroit, donc je tire des trimestres entiers.

**Quel problème de données as-tu rencontré ?**
Les archives changent de libellés et de format. Celle de 2025 est un bulletin imprimé, avec deux produits par ligne et un encodage turc. Et le serveur ralentit quand on le presse : le téléchargement va doucement et reprend où il s'est arrêté.

**Que ferais-tu ensuite ?**
Ajouter la météo et le taux de change, comparer avec d'autres villes, et relever de vrais prix de marché pour mesurer la marge du marchand.

## Pour le CV

Marsé, suivi et prévision des prix des fruits et légumes en Turquie (Python, scikit-learn, FastAPI, React, TypeScript) : 141 000 prix sur 20 ans mis à jour chaque jour par GitHub Actions, prévision à 8 semaines avec fourchette calibrée (79,8 % de couverture pour 80 % visés, 8,7 % d'erreur en moins que la référence sur 2023 à 2026), tests et déploiement Docker automatisés.

## À relire avant un entretien

`marse/modele/series.py` et `marse/modele/prevision.py` : savoir expliquer chaque indice. Les échanges entre légumes et les quantités des plats turcs (`marse/plats.py`) sont des choix de cuisine : corrige ce qui ne te ressemble pas.
