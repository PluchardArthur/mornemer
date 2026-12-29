// Équilibrage et textes. Aucune logique ici : tout se règle dans ce fichier.

export const HEROS = {
  vesper: {
    nom: 'Vesper', role: 'Assassin', faction: 'Les Bas-Néon', col: 0xc6ff3d, dif: 'Exigeant',
    desc: 'Voleuse de haut vol. L’impayé d’origine est peut-être le sien.',
    base: { hp: 560, hpL: 62, ad: 58, adL: 6, as: 1.05, range: 2.4, ms: 7.4, ar: 22, arL: 3 }, build: ['lames', 'vampire', 'ressort', 'recycleurs', 'optiques', 'thermique'],
    ab: {
      A: { nom: 'Lame néon', cd: [4, 3.6, 3.2], portee: 4, d: [70, 110, 150], desc: 'Bond court et coup de lame. Moitié plus de dégâts dans le dos.' },
      Z: { nom: 'Double', cd: [11, 10, 9], portee: 11, d: [50, 80, 110], desc: 'Envoie un hologramme tout droit. Réappuie pour échanger vos places.' },
      E: { nom: 'Pickpocket', cd: [9, 8, 7], portee: 6, d: [50, 80, 110], desc: 'Vole la vitesse d’une cible. Si elle meurt vite, tu voles aussi 25 crédits.' },
      R: { nom: 'Alibi', cd: [60, 50, 40], portee: 9, d: [90, 140, 190], desc: 'Invisible 3 secondes, puis trois doubles frappent la même cible avec toi.' },
    },
  },
  karu: {
    nom: 'Karu-7', role: 'Tank', faction: 'La Fonderie', col: 0xff9a2e, dif: 'Facile',
    desc: 'Robot de chantier. Respecte les normes de sécurité, même en plein combat.',
    base: { hp: 820, hpL: 95, ad: 52, adL: 4.5, as: .8, range: 2.8, ms: 6.5, ar: 40, arL: 4.5 }, build: ['blindee', 'hydraulique', 'prise', 'rollers', 'vampire', 'faucon'],
    ab: {
      A: { nom: 'Coup de pelle', cd: [6, 5.5, 5], portee: 4.6, d: [65, 105, 145], desc: 'Frappe devant toi et repousse. Près du vide, c’est définitif.' },
      Z: { nom: 'Mur préfabriqué', cd: [16, 14, 12], portee: 9, d: [0, 0, 0], desc: 'Pose un mur qui bloque ennemis et tirs pendant 4 secondes.' },
      E: { nom: 'Casque obligatoire', cd: [12, 11, 10], portee: 10, d: [90, 150, 210], desc: 'Bouclier pour toi et pour l’allié le plus proche.' },
      R: { nom: 'Permis de démolir', cd: [70, 60, 50], portee: 13, d: [220, 340, 460], desc: 'Un immeuble holographique tombe sur la zone et étourdit tout le monde.' },
    },
  },
  oxane: {
    nom: 'Dr Oxane', role: 'Mage', faction: 'Le Club Spectre', col: 0x8f7bff, dif: 'Moyen',
    desc: 'Physicienne devenue hologramme après une expérience « globalement réussie ».',
    base: { hp: 480, hpL: 52, ad: 46, adL: 4, as: .85, range: 8, ms: 6.6, ar: 16, arL: 2.4 }, build: ['optiques', 'instable', 'ressort', 'blindee', 'thermique', 'hydraulique'],
    ab: {
      A: { nom: 'Particule', cd: [4, 3.6, 3.2], portee: 10, d: [70, 112, 154], desc: 'Projectile qui rebondit entre quatre ennemis proches.' },
      Z: { nom: 'Micro-trou noir', cd: [11, 10, 9], portee: 10, d: [70, 110, 150], desc: 'Aspire les ennemis vers un point.' },
      E: { nom: 'Déphasage', cd: [14, 12, 10], portee: 9, d: [0, 0, 0], desc: 'Traverse les murs, sans subir de dégâts pendant une seconde.' },
      R: { nom: 'Erreur de calcul', cd: [75, 65, 55], portee: 11, d: [200, 320, 440], desc: 'Un énorme trou noir, qui explose plus fort pour chaque ennemi avalé.' },
    },
  },
  milo: {
    nom: 'Milo et BOOM', role: 'Tireur', faction: 'Les Bas-Néon', col: 0xffd23f, dif: 'Facile',
    desc: 'Livreur de nouilles et son drone lance-missiles, qui a très mauvais caractère.',
    base: { hp: 500, hpL: 55, ad: 54, adL: 6, as: 1, range: 9, ms: 6.7, ar: 18, arL: 2.6 }, build: ['lames', 'faucon', 'vampire', 'prise', 'rollers', 'recycleurs'],
    ab: {
      A: { nom: 'Livraison express', cd: [5, 4.5, 4], portee: 18, d: [75, 120, 165], desc: 'Missile à longue portée qui explose au premier contact.' },
      Z: { nom: 'Sauce piquante', cd: [12, 11, 10], portee: 10, d: [32, 48, 64], desc: 'Flaque qui brûle et ralentit pendant 4 secondes.' },
      E: { nom: 'Scooter', cd: [10, 9, 8], portee: 6, d: [30, 45, 60], desc: 'Glisse à l’opposé du curseur en tirant quatre fois.' },
      R: { nom: 'BOOM s’énerve', cd: [65, 55, 45], portee: 11, d: [28, 42, 56], desc: 'Le drone tire sur tout ce qui bouge pendant 6 secondes.' },
    },
  },
  dj: {
    nom: 'DJ Fréquence', role: 'Support', faction: 'Le Club Spectre', col: 0xff5bd0, dif: 'Moyen',
    desc: 'La star du Club, dont le son soigne vraiment. Grande rivale de la Diva.',
    base: { hp: 520, hpL: 58, ad: 44, adL: 4, as: .9, range: 7.5, ms: 6.8, ar: 20, arL: 2.8 }, build: ['optiques', 'recycleurs', 'rollers', 'prise', 'vampire', 'faucon'],
    ab: {
      A: { nom: 'Basse', cd: [7, 6.5, 6], portee: 10, d: [60, 95, 130], desc: 'Onde large qui repousse et ralentit.' },
      Z: { nom: 'Refrain', cd: [12, 11, 10], portee: 7.5, d: [35, 55, 75], desc: 'Soigne les alliés autour de toi en trois battements.' },
      E: { nom: 'Tempo', cd: [11, 10, 9], portee: 12, d: [0, 0, 0], desc: 'Accélère les pas et les attaques d’un allié, et les tiens.' },
      R: { nom: 'Le Drop', cd: [80, 70, 60], portee: 9.5, d: [200, 300, 400], desc: 'Deux secondes de montée, puis les alliés sont soignés et les ennemis dansent.' },
    },
  },
  essaim: {
    nom: 'L’Essaim', role: 'Jungler', faction: 'Les Échoués', col: 0x2effb0, dif: 'Moyen',
    desc: 'Des milliers de petits aliens qui votent avant chaque décision.',
    base: { hp: 720, hpL: 84, ad: 50, adL: 5, as: .95, range: 2.6, ms: 7.1, ar: 32, arL: 4 }, build: ['rollers', 'vampire', 'blindee', 'lames', 'optiques', 'thermique'],
    ab: {
      A: { nom: 'Morsures', cd: [8, 7.5, 7], portee: 3.8, d: [38, 58, 78], desc: 'Dégâts continus autour de toi pendant 4 secondes.' },
      Z: { nom: 'Dispersion', cd: [12, 11, 10], portee: 8, d: [0, 0, 0], desc: 'Te disperse, intouchable, puis te reforme au curseur.' },
      E: { nom: 'Digestion', cd: [9, 8, 7], portee: 4.5, d: [80, 130, 180], desc: 'Avale un mob affaibli (moins de 35 % de vie) pour te soigner et grandir.' },
      R: { nom: 'Vote unanime', cd: [80, 70, 60], portee: 9, d: [40, 65, 90], desc: 'Tu doubles de taille et les mobs proches changent de camp.' },
    },
  },
};

// Une greffe par emplacement. s : bonus chiffrés ; u : effet spécial codé dans sim.js
export const PLACES = { yeux: 'Yeux', bras: 'Bras', torse: 'Torse', jambes: 'Jambes', nerfs: 'Nerfs', noyau: 'Noyau' };
export const GREFFES = {
  faucon: { nom: 'Œil de faucon', p: 'yeux', prix: 600, s: { rng: 1.2, ad: 10 }, desc: 'Portée d’attaque +1,2 et attaque +10' },
  thermique: { nom: 'Rétine thermique', p: 'yeux', prix: 700, s: { crit: .22 }, desc: '22 % de chances de coup critique, immunité au Black-out' },
  hydraulique: { nom: 'Bras hydraulique', p: 'bras', prix: 900, s: { ad: 18 }, u: 'hyd', desc: 'Attaque +18. Le premier coup sur chaque cible frappe double' },
  lames: { nom: 'Lames vibrantes', p: 'bras', prix: 1000, s: { ad: 8, as: .15 }, u: 'lames', desc: 'Attaque +8, vitesse d’attaque qui monte à chaque coup' },
  blindee: { nom: 'Cage thoracique blindée', p: 'torse', prix: 800, s: { hp: 260, ar: 25 }, desc: 'Vie +260 et armure +25' },
  recycleurs: { nom: 'Poumons recycleurs', p: 'torse', prix: 750, s: { hp: 140 }, u: 'regen', desc: 'Vie +140, soin de 3 % par seconde hors combat' },
  ressort: { nom: 'Jambes à ressort', p: 'jambes', prix: 700, s: { ms: .05 }, u: 'ressort', desc: 'Touche F : saut vers le curseur toutes les 12 secondes' },
  rollers: { nom: 'Rollers magnétiques', p: 'jambes', prix: 650, s: { ms: .14 }, u: 'rollers', desc: 'Vitesse +14 %, doublée sur le Périph' },
  optiques: { nom: 'Nerfs optiques', p: 'nerfs', prix: 900, s: { cdr: .22, sp: .08 }, desc: 'Compétences rechargées 22 % plus vite' },
  prise: { nom: 'Prise multiple', p: 'nerfs', prix: 1000, s: { sp: .08, ad: 8 }, u: 'prise', desc: 'Après une compétence, la prochaine attaque fait +80 %' },
  instable: { nom: 'Noyau instable', p: 'noyau', prix: 1500, s: { sp: .4 }, u: 'instable', desc: 'Compétences +40 %, mais tu exploses en mourant' },
  vampire: { nom: 'Noyau vampire', p: 'noyau', prix: 1500, s: { ls: .16, ad: 10 }, u: 'vampire', desc: '16 % des dégâts infligés te soignent' },
};
export const COMBOS = [
  { id: 'atterrissage', de: ['ressort', 'instable'], nom: 'Atterrissage forcé', desc: 'Chaque saut provoque une explosion.' },
  { id: 'sang', de: ['lames', 'vampire'], nom: 'Banque du sang', desc: 'Le soin en trop devient un bouclier.' },
  { id: 'choc', de: ['hydraulique', 'prise'], nom: 'Coup de jus', desc: 'Le coup double projette la cible.' },
];

export const MOBS = {
  relanceur: { nom: 'Relanceur', hp: 145, ad: 13, as: .9, range: 1.9, ms: 4.1, ar: 0, r: .55, or: 19, xp: 15 },
  guichet: { nom: 'Agent de guichet', hp: 125, ad: 20, as: .8, range: 7.5, ms: 3.8, ar: 0, r: .6, or: 24, xp: 18 },
  vigile: { nom: 'Vigile', hp: 490, ad: 36, as: .6, range: 2.4, ms: 3.4, ar: 20, r: 1, or: 58, xp: 42 },
  demarcheur: { nom: 'Démarcheur', hp: 290, ad: 32, as: 1, range: 2, ms: 6, ar: 10, r: .65, or: 45, xp: 34 },
  drone: { nom: 'Dépanneur', hp: 170, ad: 15, as: .9, range: 5, ms: 4.1, ar: 0, r: .5, or: 0, xp: 0 },
};
export const BOSS = {
  huissier: { nom: 'L’Huissier', hp: 6500, ad: 85, as: .7, range: 3.4, ms: 4.6, ar: 25, r: 1.6, t: 240, pos: [-26, -26], or: 350, bonus: 'Crédits pour chacun' },
  diva: { nom: 'La Diva', hp: 9000, ad: 68, as: .8, range: 9, ms: 4, ar: 20, r: 1.3, t: 420, pos: [26, 26], or: 200, bonus: 'Compétences plus rapides pendant 3 min' },
  titan: { nom: 'Le Titan de voirie', hp: 15000, ad: 130, as: .5, range: 4.6, ms: 3, ar: 40, r: 2.6, t: 600, pos: [0, 0], or: 250, bonus: 'Il combat pour toi' },
};
export const SURGES = {
  gravite: { nom: 'Gravité réduite', desc: 'Sauts et projections vont deux fois plus loin.' },
  blackout: { nom: 'Black-out', desc: 'On n’y voit rien, mais frapper caché ou dans le dos fait +40 %.' },
  pointe: { nom: 'Heure de pointe', desc: 'Deux fois plus de mobs, donc deux fois plus de crédits.' },
  soldes: { nom: 'Soldes', desc: 'Boutique à −30 %. RÉGIE envoie un boss pour compenser.' },
};
export const LANES = { toits: 'Les Toits', blvd: 'Le Boulevard', metro: 'Le Métro' };
export const DIFFS = { detente: { nom: 'Détente', hp: .8, ad: .7 }, normal: { nom: 'Normal', hp: 1, ad: 1 }, corse: { nom: 'Corsé', hp: 1.25, ad: 1.35 } };

export const REPLIQUES = {
  debut: ['Bonjour. Votre air a été suspendu pour impayé. Nous vous souhaitons une agréable asphyxie.', 'Bienvenue à Ozone. Pour contester votre extinction, patientez : temps d’attente estimé, 40 ans.'],
  mort: ['Votre décès a bien été pris en compte.', 'Vous êtes mort. Ce service était compris dans votre formule.', 'Nous avons remarqué que vous étiez tombé. Notez votre chute de 1 à 5.', 'Votre corps sera facturé au tarif encombrants.', 'Dommage. Votre mort n’est pas remboursable.'],
  mortBot: ['Un membre de votre foyer vient d’être résilié.', 'Votre collègue a choisi l’option silence. Excellent choix.', 'Votre équipe passe en formule réduite.'],
  relais: ['Ce branchement n’est pas homologué.', 'Un technicien passera entre 8 h et l’an 2503.', 'Vous volez de la lumière. C’est très lumineux de votre part.', 'Cette consommation figurera sur votre prochaine facture.'],
  perdu: ['Relais récupéré. Merci de votre fidélité.', 'Quartier éteint. Pensez à la bougie premium.'],
  huissier: ['Un huissier est en route. Merci de préparer un organe et une pièce d’identité.'],
  diva: ['Pour vous faire patienter, un peu de musique. Une seule de ces chanteuses est réelle.'],
  titan: ['Travaux de voirie. Des déviations mortelles ont été mises en place.'],
  saisie: ['Cette greffe est saisie. Un reçu vous sera implanté.'],
  boss: ['Votre agression envers notre agent a été enregistrée à des fins de qualité.'],
  surge: ['Surcharge du réseau. Choisissez votre désagrément.'],
  coeur: ['Vous êtes dans une zone réservée au personnel. Il n’y a plus de personnel.'],
  phase1: ['Accueil. Prenez un ticket. Vous êtes numéro 40 000 001.'],
  phase2: ['Réclamation reçue. J’utilise désormais vos méthodes.'],
  phase3: ['Attendez ! Et si je vous offrais trois mois d’oxygène ?'],
  chute: ['Attention à la marche.', 'Vous avez quitté la zone de couverture.'],
  train: ['Éloignez-vous de la bordure du quai. Ou pas.'],
  planque: ['Nous sommes devant votre domicile. Inutile de vous lever.'],
  serie: ['Vos performances dépassent votre forfait.', 'Ralentissez, la facture grimpe.'],
  gagne: ['Votre résiliation est confirmée. Vous allez me manquer. Ceci est un message automat…'],
  perduFin: ['Dossier clos. La lumière sera rétablie pour vos successeurs.'],
};
export const AIDE = [
  'Clic droit : se déplacer ou attaquer. Le relais rouge devant toi te tire dessus : laisse passer tes Dépanneurs d’abord.',
  'Porte le coup final à un mob pour toucher ses crédits.',
  'Touche B : retour à la Planque pour te soigner et t’acheter une greffe (touche P).',
  'Touche G : appelle ton équipe à te suivre pendant 25 secondes.',
];
