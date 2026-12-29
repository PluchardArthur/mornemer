# SURCHARGE

MOBA coopératif contre l'IA, jouable dans le navigateur. En 2487, RÉGIE, l'IA administrative d'Ozone, coupe le courant à toute la ville pour impayé. Quatre héros (toi et trois bots) rebranchent les quartiers un par un jusqu'à son Cœur.

Ce dépôt contenait auparavant Mornemer, conservé dans la branche `mornemer-archive`.

## Lancer le jeu

```sh
npm install
npm run dev      # http://localhost:8787
npm test         # parties entières jouées par les bots, compétences, boutique
npm run deploy   # mise en ligne sur Cloudflare
```

## Contenu

- 6 héros, 24 compétences, 12 niveaux
- 3 artères (Toits, Boulevard, Métro), 9 relais, le Périph, 3 zones pour se cacher
- 4 types de mobs, 3 boss, un combat final en 3 phases
- 12 greffes à répartir sur 6 emplacements, 3 courts-circuits secrets
- La Surcharge : toutes les 4 minutes, un effet à choisir pour toute la carte
- Partie complète ou rapide, 3 difficultés

## Organisation

| Fichier | Rôle |
| --- | --- |
| `src/shared/data.js` | Équilibrage et textes : c'est ici qu'on règle le jeu |
| `src/shared/world.js` | Carte, collisions, recherche de chemin |
| `src/shared/sim.js` | Règles : combat, vagues, boss, économie |
| `src/shared/sorts.js` | Les 24 compétences |
| `src/shared/bots.js` | Décisions des alliés |
| `src/client/` | Rendu three.js, interface, musique et sons synthétisés |
| `worker/index.js` | Sert les fichiers. La classe `Monde` reste déclarée pour ne pas effacer les données de l'ancien jeu |

## Limites actuelles

- Un joueur avec trois bots, pas encore de multijoueur
- Clavier et souris seulement
