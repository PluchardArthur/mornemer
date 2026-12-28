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

## Multijoueur

Groupes de 4 (expérience et quêtes partagées à moins de 60 m), réanimation, échanges validés par les deux joueurs, discussion générale et de groupe, liste des joueurs. Les boss gagnent 65 % de vie par joueur supplémentaire. `outils/reseau.mjs` teste un serveur lancé.

## Limites actuelles

- Un seul monde, 50 joueurs au plus. Cette charge n'a pas été testée.
- Pas de comptes : le personnage en ligne est lié au navigateur, avec un code de reprise secret pour changer d'appareil.
- Pas de manette ni de commandes tactiles.
