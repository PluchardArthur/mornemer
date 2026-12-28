// Toutes les données d'équilibrage de Mornemer. Modifiables sans toucher au moteur.
export const LVL_MAX = 15;
export const xpNeed = l => Math.round(80 * Math.pow(l, 1.4));

export const CLASSES = {
  briselame: { n: 'Briselame', role: 'Tank', hp: 1.45, dmg: .85, stat: 'pui', col: 0xb8553a, res: 'Pression',
    d: 'Un rempart ambulant. Chaque coup encaissé remplit son bouclier-écluse, qui finit toujours par céder. Du bon côté.',
    basic: { n: 'Masse', k: 'melee', range: 3.4, arc: 1.9, m: 1, cd: .75 },
    sk: [
      { n: "Coup d'écluse", ic: 'ecluse', k: 'melee', range: 4, arc: 2, m: 1.8, stun: 1, cd: 6, d: 'Frappe et étourdit 1 s.' },
      { n: 'Rempart', ic: 'bouclier', k: 'buff', shield: .3, dur: 6, taunt: 11, cd: 12, d: 'Bouclier de 30 % de la vie. Attire les ennemis proches.' },
      { n: 'Bélier', ic: 'belier', k: 'dash', dist: 10, r: 2.4, m: 1.4, stun: .6, cd: 9, d: 'Charge et bouscule tout sur le passage.' },
      { n: 'Trop-plein', ic: 'vague', k: 'area', at: 'self', r: 6, m: 1, press: .03, cd: 7, d: 'Libère toute la Pression autour de soi. Plus la jauge est pleine, plus le choc est violent.' },
      { n: 'Porte ouverte', ic: 'maree', k: 'melee', range: 13, arc: 1.6, m: 4, stun: 2, knock: 6, cd: 45, ult: 1, d: 'Une vague balaie tout devant soi et repousse les ennemis.' }],
    spec: [{ n: 'Digue', d: '+20 % de vie, boucliers +30 %', hp: 1.2, shield: 1.3 }, { n: 'Déferlante', d: '+18 % de dégâts', dmg: 1.18 }] },
  harponnier: { n: 'Harponnier', role: 'Mêlée', hp: 1.12, dmg: 1.08, stat: 'pui', col: 0x4f7a63, res: 'Tension',
    d: "Lance à câble, bottes ferrées, aucune notion de distance de sécurité. S'il ne vient pas à vous, vous viendrez à lui.",
    basic: { n: 'Lance', k: 'melee', range: 4.6, arc: 1.3, m: 1, cd: .62 },
    sk: [
      { n: 'Harpon', ic: 'harpon', k: 'proj', speed: 34, range: 20, m: 1.4, pull: 1, cd: 6, d: 'Transperce une cible et la ramène à soi.' },
      { n: 'Câble', ic: 'cable', k: 'dash', dist: 14, r: 2, m: .9, cd: 7, d: 'Se propulse le long du câble vers le point visé.' },
      { n: 'Estoc', ic: 'estoc', k: 'melee', range: 6, arc: .8, m: 2.2, tens: .25, cd: 5, d: 'Coup perçant. Consomme la Tension pour frapper plus fort.' },
      { n: 'Moulinet', ic: 'tourbillon', k: 'area', at: 'self', follow: 1, r: 5, m: .55, dur: 2.1, tick: .4, cd: 11, d: 'Fait tournoyer la lance pendant 2 s.' },
      { n: 'Filet du large', ic: 'filet', k: 'area', at: 'aim', r: 9, m: 3.2, pullC: 1, stun: 1.5, cd: 45, ult: 1, d: 'Relie les ennemis, les rassemble au centre et les étourdit.' }],
    spec: [{ n: 'Pêcheur de fond', d: '+12 % de dégâts, +6 % de critique', dmg: 1.12, crit: 6 }, { n: 'Haleur', d: '+15 % de vie, récupération −10 %', hp: 1.15, cd: .9 }] },
  poudrier: { n: 'Poudrier', role: 'Distance', hp: .92, dmg: 1.12, stat: 'pui', col: 0xc98a2b, res: 'Charges',
    d: 'Dose chaque tir comme une recette. Pose, compte, allume. Les sourcils repoussent.',
    basic: { n: 'Mousquet', k: 'proj', speed: 44, range: 24, m: .95, cd: .7 },
    sk: [
      { n: 'Mitraille', ic: 'mitraille', k: 'proj', speed: 36, range: 13, m: .6, count: 5, spread: .5, cd: 5, d: 'Cinq projectiles en éventail.' },
      { n: 'Charge posée', ic: 'bombe', k: 'mine', m: 1, cd: 2.2, d: "Pose une charge au point visé (4 au maximum)." },
      { n: 'Mise à feu', ic: 'feu', k: 'deton', r: 4.6, m: 1.7, cd: 5, d: 'Fait sauter toutes les charges posées.' },
      { n: 'Poudre de sel', ic: 'sel', k: 'proj', speed: 36, range: 22, m: 1.7, slow: .5, aoe: 3.4, cd: 7, d: 'Tir explosif qui ralentit de moitié.' },
      { n: 'Baril mère', ic: 'barrage', k: 'area', at: 'aim', r: 8, m: .8, dur: 3, tick: .35, delay: .4, det: 1, cd: 45, ult: 1, d: 'Pluie de feu pendant 3 s, qui déclenche aussi les charges.' }],
    spec: [{ n: 'Artificier', d: '+16 % de dégâts', dmg: 1.16 }, { n: 'Tireur de brume', d: '+10 % de critique, +8 % de vitesse', crit: 10, spd: 1.08 }] },
  chantemaree: { n: 'Chantemarée', role: 'Soigneur', hp: 1, dmg: .92, stat: 'esp', col: 0x3f8f96, res: 'Marée',
    d: 'Souffle dans une conque et la mer obéit, à peu près. Le Flux soigne, le Reflux protège.',
    basic: { n: 'Note claire', k: 'proj', speed: 30, range: 19, m: .95, cd: .72 },
    sk: [
      { n: 'Berceuse', ic: 'note', k: 'heal', r: 18, heal: 2.4, cd: 4, d: "Flux : soigne l'allié le plus blessé. Reflux : le protège d'un bouclier." },
      { n: 'Ressac', ic: 'vague', k: 'area', at: 'self', r: 7, m: 1.5, healA: .8, cd: 7, d: 'Onde qui blesse les ennemis et soigne les alliés.' },
      { n: 'Bulle sonore', ic: 'bulle', k: 'area', at: 'aim', r: 4.6, m: 1.6, stun: 1.2, delay: .3, cd: 9, d: 'Éclate au point visé et étourdit.' },
      { n: 'Source', ic: 'source', k: 'area', at: 'self', r: 6, m: .35, healA: .55, dur: 6, tick: 1, cd: 14, d: 'Zone qui soigne chaque seconde pendant 6 s.' },
      { n: 'Pleine mer', ic: 'maree', k: 'buff', group: 20, heal: 6, shield: .25, dur: 8, cd: 50, ult: 1, d: 'Soigne et protège tout le groupe.' }],
    spec: [{ n: 'Voix du Flux', d: 'Soins +25 %', heal: 1.25 }, { n: 'Voix du Reflux', d: '+15 % de dégâts, boucliers +20 %', dmg: 1.15, shield: 1.2 }] },
  cartomage: { n: 'Cartomage', role: 'Contrôle', hp: .92, dmg: 1.05, stat: 'esp', col: 0x7a5a86, res: 'Encre',
    d: 'Le terrain ne convient pas ? Il le redessine. Ses cartes sont fausses, mais le monde s’y conforme.',
    basic: { n: 'Pointe sèche', k: 'proj', speed: 32, range: 21, m: .95, cd: .7 },
    sk: [
      { n: 'Méridien', ic: 'ligne', k: 'line', len: 16, w: 3, m: .5, dur: 4.5, tick: .5, slow: .4, cd: 7, d: "Trace une ligne d'encre qui blesse et ralentit." },
      { n: 'Écueil', ic: 'ecueil', k: 'area', at: 'aim', r: 4, m: 2, stun: 1, delay: .5, cd: 8, d: 'Fait surgir un récif qui étourdit.' },
      { n: 'Escale', ic: 'boussole', k: 'dash', blink: 1, dist: 11, r: 0, m: 0, cd: 8, d: 'Se téléporte vers le point visé.' },
      { n: 'Rose des vents', ic: 'rose', k: 'area', at: 'aim', r: 6, m: .55, dur: 4, tick: .5, slow: .5, cd: 12, d: 'Zone de vents contraires.' },
      { n: 'Carte blanche', ic: 'carte', k: 'area', at: 'aim', r: 11, m: .85, dur: 5, tick: .5, slow: .7, cd: 48, ult: 1, d: "Redessine l'arène : tout ce qui s'y trouve est ralenti et effacé peu à peu." }],
    spec: [{ n: 'Hydrographe', d: '+15 % de dégâts', dmg: 1.15 }, { n: 'Arpenteur', d: 'Récupération −15 %', cd: .85 }] },
  contrebandier: { n: 'Contrebandier', role: 'Assassin', hp: 1, dmg: 1.1, stat: 'agi', col: 0x55606b, res: 'Butin',
    d: 'Tout se vend, même la force de votre adversaire. Surtout la force de votre adversaire.',
    basic: { n: 'Dagues', k: 'melee', range: 3, arc: 1.7, m: .72, cd: .42 },
    sk: [
      { n: 'Coup fourré', ic: 'dague', k: 'behind', range: 14, m: 2.3, cd: 6, d: 'Surgit derrière la cible. Critique assuré depuis la fumée.' },
      { n: 'Fumigène', ic: 'fumee', k: 'stealth', dur: 4, r: 5, slow: .4, cd: 13, d: 'Disparaît 4 s et ralentit les ennemis proches.' },
      { n: 'Éventail', ic: 'eventail', k: 'proj', speed: 36, range: 14, m: .9, count: 3, spread: .35, cd: 4.5, d: 'Trois lames lancées.' },
      { n: 'Larcin', ic: 'larcin', k: 'melee', range: 3.6, arc: 1.8, m: 1.4, steal: 8, cd: 11, d: "Vole la force d'un ennemi : +20 % de dégâts pour les alliés proches pendant 8 s." },
      { n: 'Leurre', ic: 'leurre', k: 'decoy', dist: 9, r: 6, m: 4.5, dur: 3, cd: 45, ult: 1, d: 'Laisse un leurre qui attire les coups, puis explose.' }],
    spec: [{ n: 'Coupe-jarret', d: '+12 % de critique', crit: 12 }, { n: 'Receleur', d: '+10 % de dégâts, +10 % de vitesse', dmg: 1.1, spd: 1.1 }] },
};

// v : valeur affichée pour 1 point ; cap : plafond total
export const STATS = {
  pui: { n: 'Puissance', v: 1 }, agi: { n: 'Agilité', v: 1 }, esp: { n: 'Esprit', v: 1 }, vit: { n: 'Vitalité', v: 1 },
  arm: { n: 'Armure', v: 1.5 }, crit: { n: 'Critique', v: .18, pc: 1, cap: 50 }, hate: { n: 'Hâte', v: .16, pc: 1, cap: 30 },
  soin: { n: 'Soins', v: .4, pc: 1, cap: 80 }, vdv: { n: 'Vol de vie', v: .07, pc: 1, cap: 10 }, vit2: { n: 'Vitesse', v: .09, pc: 1, cap: 20 },
};
export const RAR = [
  { n: 'Commun', b: 1, m: 1, p: .60, c: '#cfd3c8' }, { n: 'Inhabituel', b: 2, m: 1.2, p: .25, c: '#7cc06a' },
  { n: 'Rare', b: 3, m: 1.5, p: .10, c: '#58a9e0' }, { n: 'Épique', b: 4, m: 1.8, p: .04, c: '#c07be8' },
  { n: 'Légendaire', b: 5, m: 2.2, p: .01, c: '#f2a33c' }];
const T = 'arm crit hate soin vdv vit pui agi esp'.split(' ');
export const TYPES = {
  arme: { n: 'Arme', fix: 'main', ok: 'pui agi esp vit crit hate vdv soin', names: ['Lame', 'Harpon', 'Masse', 'Conque', 'Mousquet', 'Compas'] },
  second: { n: 'Main secondaire', fix: 'arm', ok: 'pui agi esp vit arm crit soin', names: ['Rondache', 'Lanterne', 'Sextant', 'Crochet'] },
  tete: { n: 'Tête', fix: 'vit', ok: 'pui agi esp vit arm crit soin', names: ['Bonnet', 'Casque', 'Tricorne', 'Capuche'] },
  torse: { n: 'Torse', fix: 'arm', ok: 'pui agi esp vit arm vdv', names: ['Ciré', 'Plastron', 'Vareuse', 'Manteau'] },
  mains: { n: 'Mains', fix: 'main', ok: 'pui agi esp crit hate vdv', names: ['Gants', 'Mitaines', 'Gantelets'] },
  jambes: { n: 'Jambes', fix: 'arm', ok: 'pui agi esp vit arm hate', names: ['Braies', 'Jambières', 'Cuissardes'] },
  pieds: { n: 'Pieds', fix: 'vit', ok: 'pui agi esp vit vit2 hate', names: ['Bottes', 'Sabots', 'Guêtres'] },
  amulette: { n: 'Amulette', fix: 'vit', ok: 'pui agi esp vit crit hate soin vdv', names: ['Pendentif', 'Grelot', 'Médaille'] },
  anneau: { n: 'Anneau', fix: 'main', ok: 'pui agi esp vit crit hate soin vdv', names: ['Anneau', 'Chevalière', 'Bague'] },
};
export const SLOTS = [['arme', 'arme'], ['second', 'second'], ['tete', 'tete'], ['torse', 'torse'], ['mains', 'mains'], ['jambes', 'jambes'], ['pieds', 'pieds'], ['amulette', 'amulette'], ['ann1', 'anneau'], ['ann2', 'anneau']];
export const SUFF = { pui: 'du Haleur', agi: "de l'Anguille", esp: 'du Sonneur', vit: 'du Vieux Port', arm: "de l'Écluse", crit: 'de la Vive', hate: 'du Courant', soin: 'de la Source', vdv: 'de la Lamproie', vit2: 'du Vent portant' };
export const PREF = ['', '', 'de maître', 'de la Houle noire', 'des Sonneurs'];
export const FX = {
  echo: { n: 'Écho', d: '15 % de chances que chaque coup résonne pour 60 % des dégâts.' },
  sel: { n: 'Peau de sel', d: 'Esquiver octroie un bouclier de 12 % de la vie.' },
  glas: { n: 'Glas', d: '+35 % de dégâts aux ennemis sous 30 % de vie.' },
  maree: { n: 'Marée haute', d: 'Tuer un ennemi rend 8 % de la vie.' },
  cloche: { n: 'Contretemps', d: "Chaque ennemi tué réduit de 2 s la récupération de l'ultime." },
};

const A = (n, sh, o) => ({ n, sh, ...o });
export const FOES = {
  crabe: { n: 'Crabe-lanterne', hp: 1.7, dmg: 1, spd: 4.2, r: 1, xp: 1, agg: 11,
    atk: [A('Pince', 'c', { at: 't', r: 2, w: .75, m: 1, range: 3, cd: 1.6 }), A('Charge aveugle', 'l', { len: 11, wd: 2.6, w: 1.05, m: 1.6, range: 11, min: 4, cd: 6, dash: 1 })] },
  pilleur: { n: 'Pilleur de vase', hp: 1.9, dmg: 1, spd: 5, r: .7, xp: 1.1, agg: 13,
    atk: [A('Coutelas', 'c', { at: 't', r: 1.9, w: .6, m: 1, range: 3, cd: 1.4 }), A('Filet', 'c', { at: 't', r: 2.6, w: 1, m: .5, root: 1.4, range: 13, min: 4, cd: 8 })] },
  anguille: { n: 'Anguille de chaîne', hp: 1.7, dmg: 1.05, spd: 4.6, r: .8, xp: 1.15, agg: 15,
    atk: [A('Arc bleu', 'c', { at: 't', r: 2.8, w: .95, m: 1.2, range: 14, cd: 2.2 }), A('Décharge', 'c', { at: 's', r: 5, w: 1.1, m: 1.7, range: 4.5, cd: 7 })] },
  jardinier: { n: 'Jardinier noyé', hp: 3.8, dmg: 1.25, spd: 3.4, r: 1.2, xp: 3, agg: 13, elite: 1,
    atk: [A('Râteau', 'c', { at: 't', r: 2.6, w: .85, m: 1.2, range: 4, cd: 1.8 }), A('Bouture', 'sum', { type: 'corail', count: 2, w: 1.1, range: 14, cd: 13 })] },
  corail: { n: 'Corail nourricier', hp: .55, dmg: 0, spd: 0, r: .9, xp: .1, agg: 0, heals: 1, atk: [] },
  automate: { n: 'Automate sonneur', hp: 4.6, dmg: 1.3, spd: 3.2, r: 1.1, xp: 3, agg: 13, elite: 1,
    atk: [A('Trois temps', 'combo', { w: .95, range: 8, m: 1.25, cd: 4.5, steps: [['c', 0, 5], ['d', 5, 10], ['c', 0, 5]] }), A('Battant', 'c', { at: 't', r: 2.4, w: .75, m: 1, range: 4, cd: 2 })] },
  mere: { n: 'Mère Cent-Nœuds', hp: 26, dmg: 1.5, spd: 3.6, r: 2.2, xp: 14, agg: 17, boss: 1,
    atk: [A('Écrasement', 'c', { at: 't', r: 4, w: 1.05, m: 1.2, range: 7, cd: 2.4 }), A('Halage', 'c', { at: 's', r: 16, w: 1.2, m: .3, pull: 1, range: 20, cd: 12, then: ['c', 0, 7, 1.3] }),
      A('Pluie de filets', 'multi', { count: 5, r: 3, w: 1.15, m: .8, root: 1, range: 20, cd: 9 }), A('Équipage', 'sum', { type: 'pilleur', count: 2, w: 1, range: 24, cd: 26 })] },
  carillonneur: { n: 'Le Carillonneur', hp: 36, dmg: 1.6, spd: 3.4, r: 2, xp: 22, agg: 22, boss: 1,
    atk: [A('Battant de bronze', 'c', { at: 't', r: 3.6, w: .95, m: 1.1, range: 7, cd: 2.2 }), A('Volée', 'combo', { w: .95, range: 30, m: 1.1, cd: 10, steps: [['c', 0, 6], ['d', 6, 12], ['d', 12, 20]] }),
      A('Quatre points cardinaux', 'cross', { len: 26, wd: 4, w: 1.2, m: 1.3, range: 30, cd: 9 }), A('Noyade', 'safe', { ri: 6, r: 60, w: 2.6, m: 2.4, range: 60, cd: 19, ph: 2 }),
      A('Rappel', 'sum', { type: 'automate', count: 1, w: 1.2, range: 60, cd: 32, ph: 3 })] },
};

export const NPCS = {
  odalie: { n: 'Odalie Troispoulies', t: 'Cheffe des Haleurs', x: -6, z: -9, hi: "Tu entends ce grincement ? C'est la ville qui respire. Tant qu'elle grince, on est vivants." },
  basile: { n: 'Basile Quintal', t: 'Négociant', x: 14, z: 5, shop: 1, hi: 'Achetez, vendez, ne demandez rien. Surtout pas aux Haleurs, ils sont susceptibles.' },
  fernoue: { n: 'Maître Fernoué', t: 'Forgeron', x: -14, z: 8, forge: 1, hi: "Je peux refondre un bonus sur chaque pièce. Un seul. Le métal a sa fierté." },
  pepin: { n: 'Pépin', t: 'Cartographe', x: 4, z: 16, hi: "J'ai dessiné la forêt au nord. Ou au sud. Elle est sous nos pieds, en tout cas." },
  amure: { n: 'Sœur Amure', t: 'Ordre des Sourds', x: 71, z: 24, hi: '(Elle regarde tes lèvres.) Parle normalement. Ce sont les cloches que je refuse d’entendre.' },
};
export const OBJ = { // objets de quête à actionner
  treuil1: { n: 'Débloquer le treuil', x: 47, z: -55, k: 'treuil' }, treuil2: { n: 'Débloquer le treuil', x: 63, z: -43, k: 'treuil' },
  registre: { n: 'Lire le registre', x: 98, z: 41, k: 'registre' }, clochette: { n: 'Écouter la cloche', x: -16, z: 142, k: 'cloche' },
  carte1: { n: 'Relever la carte', x: -104, z: 10, k: 'borne' }, carte2: { n: 'Relever la carte', x: 44, z: 108, k: 'borne' }, carte3: { n: 'Relever la carte', x: 92, z: 8, k: 'borne' },
  grande: { n: 'La Grande Cloche', x: 118, z: 172, k: 'grande' },
};
const kill = (e, n, t, o) => ({ k: 'kill', e, n, t, ...o }), use = (o, t) => ({ k: 'use', o, t }), talk = (npc, t, say, o) => ({ k: 'talk', npc, t, say, ...o });
export const QUESTS = {
  m1: { main: 1, n: 'La chaîne qui chante', by: 'odalie', lvl: 1, say: "Le Quai Bas vient de lâcher de trois mètres. Les treuils sont bloqués et les crabes-lanternes montent. Va là-bas, au nord-est, avant que tout le quartier ne parte au fond.",
    steps: [kill('crabe', 5, 'Repousser les crabes-lanternes du Quai Bas'), use('treuil1', 'Débloquer le treuil ouest'), use('treuil2', 'Débloquer le treuil est'), talk('odalie', 'Rejoindre Odalie', "Tu les as sauvés. Mais ces chaînes n'ont pas cassé : on les a limées. Et avant de céder, elles ont… chanté.")], xp: 190, g: 40, r: 1 },
  m2: { main: 1, n: 'Contrepoids', by: 'odalie', pre: 'm1', lvl: 3, say: "La Chambre des Poids paie des pilleurs. Je le sens, je ne peux pas le prouver. Leurs comptes dorment au Marché Renversé, au bout du pont est.",
    steps: [kill('pilleur', 7, 'Éliminer des pilleurs au Marché Renversé'), use('registre', 'Trouver le registre de la Chambre des Poids'), talk('basile', 'Confronter Basile Quintal', "Bon. Oui, j'ai vendu les limes. Aux deux camps, par équité. Mais l'ordre venait d'en bas. De quelqu'un qui paie en bronze très, très ancien.")], xp: 620, g: 110, r: 2 },
  m3: { main: 1, n: 'À marée basse', by: 'basile', pre: 'm2', lvl: 6, say: "Mon client sonne une cloche dans la Forêt Haletante. Descends par la rampe sud pendant le Reflux. Et surveille l'horloge des marées : quand la mer revient, elle ne frappe pas.",
    steps: [kill('anguille', 6, 'Chasser les anguilles de chaîne en forêt'), use('clochette', 'Trouver la cloche qui sonne au sud-ouest de la forêt'), kill('jardinier', 2, 'Vaincre des Jardiniers noyés'), talk('amure', 'Trouver Sœur Amure au Marché Renversé', "Tu l'as entendue. Alors il te connaît maintenant. Il s'appelait Orvan. Nous l'appelons le Carillonneur.")], xp: 1500, g: 220, r: 2 },
  m4: { main: 1, n: "Ceux qui n'entendent plus", by: 'amure', pre: 'm3', lvl: 9, say: "Le Beffroi Englouti se dresse au-delà de la forêt. Sa gardienne, Mère Cent-Nœuds, tient le passage. Fais-la tomber, puis dis-moi avec qui tu finiras ceci.",
    steps: [kill('mere', 1, 'Vaincre Mère Cent-Nœuds, au sud de la forêt'), talk('amure', 'Choisir un camp avec Sœur Amure', "Les Haleurs veulent garder la Grande Cloche et commander aux marées. Nous voulons la briser. Il n'y a pas de bonne réponse, seulement la tienne.", { ch: ['sourds', "Aider les Sourds : le silence nous protégera (+8 % de vie)", 'haleurs', 'Aider les Haleurs : la ville doit tenir la barre (+8 % de dégâts)'] })], xp: 2600, g: 400, r: 3 },
  m5: { main: 1, n: 'Le dernier coup', by: 'amure', pre: 'm4', lvl: 12, say: "Il est là-haut, au centre du Beffroi. Quand il videra l'arène, cherche le cercle clair. C'est le seul endroit où l'on respire.",
    steps: [kill('automate', 4, 'Arrêter les Automates sonneurs'), kill('carillonneur', 1, 'Vaincre le Carillonneur'), { k: 'use', o: 'grande', t: 'Décider du sort de la Grande Cloche', ch: ['briser', 'Briser la cloche', 'garder', 'Garder la cloche'] }, talk('odalie', 'Annoncer la nouvelle à Odalie', "Écoute… Plus un grincement. Pour la première fois, Cordefosse ne tremble pas. Bois quelque chose, c'est la ville qui paie.")], xp: 4200, g: 900, r: 4 },
  s1: { n: 'Le sel de la soupe', by: 'pepin', lvl: 1, say: "Les crabes ont pris mes Jardins de Sel, à l'ouest. Je ne mange plus que du bouillon triste. Rapporte-moi des cristaux.", steps: [kill('crabe', 6, 'Récupérer des cristaux de sel sur les crabes', { zone: 'jardins' }), talk('pepin', 'Revenir voir Pépin', "Du vrai sel ! Attends… c'est du sucre ? Non. Du sel. Merveilleux.")], xp: 210, g: 45, r: 1 },
  s2: { n: "Trois cartes pour s'y perdre", by: 'pepin', lvl: 3, say: "J'ai laissé trois bornes : aux Jardins, au Marché et dans la Forêt. Relève-les, et je saurai enfin où nous habitons.", steps: [use('carte1', 'Relever la borne des Jardins de Sel'), use('carte3', 'Relever la borne du Marché Renversé'), use('carte2', 'Relever la borne de la Forêt Haletante'), talk('pepin', 'Rapporter les relevés à Pépin', "Donc la forêt est bien en dessous. Je tenais la carte à l'envers depuis quarante ans.")], xp: 800, g: 130, r: 2 },
  s3: { n: 'Bronze qui bat', by: 'fernoue', lvl: 12, say: "Le bronze des Automates garde la chaleur trois siècles. Il m'en faut. Pour la science. Et pour ma bouilloire.", steps: [kill('automate', 5, 'Récupérer du bronze sur les Automates'), talk('fernoue', 'Revenir voir Fernoué', "Il bat encore, tu sens ? Comme un petit cœur têtu.")], xp: 2400, g: 380, r: 3 },
  s4: { n: 'Concurrence déloyale', by: 'basile', lvl: 4, say: "Des pilleurs vendent moins cher que moi. Des voleurs, donc. Règle ça avec tact, ou sans.", steps: [kill('pilleur', 9, 'Disperser les pilleurs'), talk('basile', 'Revenir voir Basile', 'Le marché est assaini. Je vais pouvoir doubler mes prix. Pour la qualité.')], xp: 560, g: 180, r: 1 },
  s5: { n: 'Taille douce', by: 'amure', lvl: 8, say: "Les Jardiniers étaient des nôtres. Ils taillent encore, sans savoir quoi. Offre-leur le repos.", steps: [kill('jardinier', 4, 'Apaiser les Jardiniers noyés'), talk('amure', 'Revenir voir Sœur Amure', 'Merci. Je connaissais leurs noms. Je les écrirai ce soir.')], xp: 1500, g: 240, r: 2 },
  classe: { n: 'Se faire un nom', by: 'odalie', lvl: 5, say: "Tu te bats bien, mais tu te bats comme les autres. Trouve ta manière : fais tomber dix ennemis en maniant les compétences de ta classe.", steps: [{ k: 'skill', n: 10, t: 'Vaincre des ennemis avec tes compétences' }, talk('odalie', 'Revenir voir Odalie', 'Voilà. Maintenant, quand on parlera de toi, on saura de qui on parle.')], xp: 650, g: 150, r: 3 },
  c1: { rep: 1, n: 'Contrat : la mer monte', by: 'pepin', lvl: 7, say: "Contrat ouvert. La Forêt déborde de vie, et la vie mord. Reviens quand tu veux, il y en aura toujours.", steps: [kill('*', 15, 'Vaincre des ennemis en Forêt Haletante', { zone: 'foret' }), talk('pepin', 'Encaisser le contrat', "Quinze ! J'avais compté douze. Ou vingt.")], xp: 900, g: 160, r: 1 },
  c2: { rep: 1, n: 'Contrat : Beffroi', by: 'fernoue', lvl: 12, say: "Contrat ouvert. Ce qui bouge au Beffroi doit cesser de bouger.", steps: [kill('*', 10, 'Vaincre des ennemis au Beffroi Englouti', { zone: 'beffroi' }), talk('fernoue', 'Encaisser le contrat', 'Propre. Presque du travail de forgeron.')], xp: 1700, g: 300, r: 2 },
};
