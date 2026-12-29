import { DurableObject } from 'cloudflare:workers';
export default { fetch(req, env) { return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Introuvable', { status: 404 }); } };
/** Ancien serveur de Mornemer, en sommeil. La classe reste déclarée : la retirer effacerait les comptes et personnages enregistrés. */
export class Monde extends DurableObject { fetch() { return new Response('Ce monde est fermé.', { status: 410 }); } }
