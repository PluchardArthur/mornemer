# Mornemer

RPG d'action 3D en ligne, jouable dans le navigateur. Univers original : Cordefosse, une ville suspendue par des chaînes au-dessus d'un gouffre où l'océan se retire et revient.

## Lancer le jeu

```sh
npm install
npm run dev      # client + serveur sur http://localhost:8787
npm test         # butin, quêtes, monde, combats
npm run deploy   # mise en ligne sur Cloudflare
```

## Organisation

| Dossier | Rôle |
| --- | --- |
| `src/shared/data.js` | Équilibrage : classes, ennemis, objets, quêtes |
| `src/shared/world.js` | Zones, passerelles, décor, marées, collisions |
| `src/shared/sim.js` | Simulation : combat, IA, butin, progression |
| `src/client/` | Rendu three.js, interface, sons synthétisés |
| `worker/index.js` | Serveur : un Durable Object par monde, personnages en SQLite |

Le serveur décide du combat, du butin et de l'inventaire. Le mode solo exécute la même simulation dans le navigateur.

## Limites actuelles

- Un seul monde, 50 joueurs au plus. Cette charge n'a pas été testée.
- Pas de comptes : le personnage en ligne est lié au navigateur par un jeton.
- Pas de groupes formels, d'échanges entre joueurs, de manette ni de commandes tactiles.
