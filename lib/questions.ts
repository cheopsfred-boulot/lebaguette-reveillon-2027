import type { Question } from "./types";

// Banque de questions. `bonne` = index de la bonne réponse dans `choix`.
// Pour ajouter des questions personnalisées (famille, amis, défis) : ajouter des lignes avec c(...) ou vf(...).
// Les ids doivent rester uniques. Ne jamais envoyer `bonne` au navigateur avant la révélation (voir lib/jeu.ts).
const c = (id: string, cat: string, texte: string, choix: string[], bonne: number, explication?: string): Question => ({ id, cat, texte, choix, bonne, explication });
const vf = (id: string, texte: string, vrai: boolean, explication?: string): Question => c(id, "Vrai ou faux", texte, ["Vrai", "Faux"], vrai ? 0 : 1, explication);

const BANQUE: Question[] = [
  c("cg1", "Culture générale", "Quelle est la capitale de l'Australie ?", ["Sydney", "Canberra", "Melbourne", "Perth"], 1),
  c("rv1", "Réveillon et traditions", "En Espagne, que mange-t-on traditionnellement au rythme des douze coups de minuit ?", ["Des olives", "Des raisins", "Des noix", "Des clémentines"], 1, "Douze raisins, un par coup de cloche."),
  vf("vf1", "Le Soleil est une étoile.", true),
  c("an1", "Années 1980 à 2026", "En quelle année le mur de Berlin est-il tombé ?", ["1981", "1985", "1987", "1989"], 3),
  c("mc1", "Musique et cinéma", "Quel groupe a chanté « Bohemian Rhapsody » ?", ["Queen", "The Beatles", "Pink Floyd", "ABBA"], 0),
  c("dv1", "Devinettes et logique", "Plus je sèche, plus je suis mouillée. Qui suis-je ?", ["Une éponge", "Une serviette", "Une pluie", "Une lessive"], 1),
  c("in1", "Humour et insolite", "De quelle couleur est une « boîte noire » d'avion ?", ["Noire", "Rouge", "Orange", "Jaune"], 2, "Elle est orange vif pour être retrouvée plus facilement."),
  c("cg2", "Culture générale", "Quelle planète est la plus proche du Soleil ?", ["Vénus", "Mercure", "Mars", "Terre"], 1),
  c("an2", "Années 1980 à 2026", "Quelle équipe a gagné la Coupe du monde de football en 1998 ?", ["Brésil", "Italie", "France", "Allemagne"], 2),
  vf("vf2", "La Grande Muraille de Chine est visible à l'œil nu depuis la Lune.", false, "Elle est bien trop fine pour être vue depuis la Lune."),
  c("rv2", "Réveillon et traditions", "Combien de coups sonnent à minuit ?", ["10", "11", "12", "24"], 2),
  c("mc2", "Musique et cinéma", "Qui a réalisé « Pulp Fiction » ?", ["Martin Scorsese", "Quentin Tarantino", "Steven Spielberg", "Christopher Nolan"], 1),
  c("dv2", "Devinettes et logique", "Qu'est-ce qui a des touches mais n'ouvre aucune porte ?", ["Un piano", "Un trousseau", "Une serrure", "Un coffre"], 0),
  c("cg3", "Culture générale", "Combien d'os compte le squelette d'un adulte ?", ["156", "186", "196", "206"], 3),
  c("an3", "Années 1980 à 2026", "En quelle année les pièces et billets en euros ont-ils été mis en circulation ?", ["1999", "2000", "2002", "2004"], 2),
  vf("vf3", "Une pieuvre a trois cœurs.", true),
  c("in2", "Humour et insolite", "Quel pays compte bien plus de moutons que d'habitants ?", ["L'Islande", "L'Irlande", "La Nouvelle-Zélande", "La Norvège"], 2),
  c("mc3", "Musique et cinéma", "Dans quel film d'animation chante-t-on « Libérée, délivrée » ?", ["Raiponce", "Vaiana", "La Reine des neiges", "Encanto"], 2),
  c("rv3", "Réveillon et traditions", "Quelle année commence à minuit ce soir ?", ["2024", "2025", "2026", "2027"], 3),
  c("dv3", "Devinettes et logique", "Quel nombre vient après 2, 4, 8, 16 ?", ["24", "30", "32", "36"], 2),
  c("an4", "Années 1980 à 2026", "En quelle année est sorti le premier iPhone ?", ["2002", "2004", "2005", "2007"], 3),
  vf("vf4", "Les chauves-souris sont aveugles.", false, "Elles voient, et utilisent aussi l'écholocation."),
  c("cg4", "Culture générale", "Qui a écrit « Les Misérables » ?", ["Émile Zola", "Honoré de Balzac", "Victor Hugo", "Alexandre Dumas"], 2),
  c("mc4", "Musique et cinéma", "Quel film met en scène Jack et Rose à bord d'un paquebot ?", ["Titanic", "Avatar", "Gladiator", "Braveheart"], 0),
  c("in3", "Humour et insolite", "Quel animal peut dormir debout ?", ["Le chat", "Le cheval", "Le lapin", "Le chien"], 1),
  c("rv4", "Réveillon et traditions", "De quelle région vient le champagne ?", ["Bourgogne", "Alsace", "Champagne", "Val de Loire"], 2),
  c("dv4", "Devinettes et logique", "Si tu as 3 pommes et que tu en prends 2, combien en as-tu ?", ["5", "3", "1", "2"], 3, "Tu en as pris 2 : ce sont les tiennes."),
  c("an5", "Années 1980 à 2026", "En quelle année a eu lieu la catastrophe nucléaire de Tchernobyl ?", ["1976", "1979", "1982", "1986"], 3),
  vf("vf5", "L'eau bout à 100 °C au niveau de la mer.", true),
  c("cg5", "Culture générale", "Quel est le symbole chimique de l'or ?", ["Ag", "Fe", "Au", "Or"], 2),
  c("mc5", "Musique et cinéma", "Quel groupe est composé de John, Paul, George et Ringo ?", ["The Rolling Stones", "The Beatles", "The Who", "Oasis"], 1),
  c("an6", "Années 1980 à 2026", "Quelle ville a accueilli les Jeux olympiques d'été de 2024 ?", ["Tokyo", "Londres", "Paris", "Los Angeles"], 2),
  vf("vf6", "Du point de vue botanique, la tomate est un fruit.", true),
  c("in4", "Humour et insolite", "Combien de temps un escargot peut-il hiberner, au maximum ?", ["3 jours", "3 semaines", "3 mois", "3 ans"], 3, "Certaines espèces peuvent rester en dormance jusqu'à trois ans."),
  c("dv5", "Devinettes et logique", "Qu'est-ce qui monte toujours mais ne redescend jamais ?", ["Un ballon", "La fumée", "L'âge", "La marée"], 2),
  c("rv5", "Réveillon et traditions", "Quelle ville est célèbre pour sa boule qui descend à minuit à Times Square ?", ["Chicago", "Las Vegas", "New York", "Boston"], 2),
  c("cg6", "Culture générale", "Quel est le plus grand océan du monde ?", ["Atlantique", "Indien", "Arctique", "Pacifique"], 3),
  c("an7", "Années 1980 à 2026", "Quelle chaîne cryptée a été lancée en France en 1984 ?", ["M6", "Canal+", "La Cinq", "Arte"], 1),
  vf("vf7", "La tour Eiffel est plus haute en été qu'en hiver.", true, "Le fer se dilate avec la chaleur : jusqu'à une quinzaine de centimètres."),
  c("mc6", "Musique et cinéma", "Quel chanteur belge a écrit « Ne me quitte pas » ?", ["Jacques Brel", "Salvatore Adamo", "Stromae", "Django Reinhardt"], 0),
  vf("vf8", "Paris est la capitale la plus peuplée d'Europe.", false),
  c("dv6", "Devinettes et logique", "« Je n'ai ni frère ni sœur, mais le père de cet homme est le fils de mon père. » De qui parle-t-on ?", ["De lui-même", "De son fils", "De son père", "De son neveu"], 1),
  c("an8", "Années 1980 à 2026", "Fin de quelle année ChatGPT a-t-il été rendu public ?", ["2020", "2021", "2022", "2023"], 2),
  vf("vf9", "Le miel peut se conserver des années sans se gâter.", true),
  c("cg7", "Culture générale", "Quel est le plus long fleuve de France ?", ["La Seine", "La Loire", "Le Rhône", "La Garonne"], 1),
  c("rv6", "Réveillon et traditions", "Quel jour tombe le réveillon de la Saint-Sylvestre ?", ["Le 24 décembre", "Le 25 décembre", "Le 31 décembre", "Le 1er janvier"], 2),
  // Ajoutées : fa* (famille et amis) et dc* (défis collectifs) sont génériques, à remplacer par vos propres questions.
  c("cg8", "Culture générale", "Quel est le plus grand pays du monde par sa superficie ?", ["Chine", "Canada", "Russie", "États-Unis"], 2),
  c("an9", "Années 1980 à 2026", "En quelle année Barack Obama a-t-il été élu président pour la première fois ?", ["2000", "2004", "2006", "2008"], 3),
  c("mc7", "Musique et cinéma", "Qui chante « Rolling in the Deep » ?", ["Adele", "Rihanna", "Beyoncé", "Lady Gaga"], 0),
  c("rv7", "Réveillon et traditions", "Quel dessert de Noël a la forme d'un rondin ?", ["La galette", "La bûche", "Le far", "Le kouign-amann"], 1),
  vf("vf10", "Les poissons rouges ont une mémoire de trois secondes.", false, "Ils retiennent des choses pendant des mois."),
  c("dv7", "Devinettes et logique", "Qu'est-ce qui t'appartient mais que les autres utilisent plus que toi ?", ["Ton argent", "Ton prénom", "Ton téléphone", "Ta voiture"], 1),
  c("in5", "Humour et insolite", "Quel est le seul mammifère capable de voler vraiment ?", ["L'écureuil volant", "La chauve-souris", "Le colugo", "Le lémurien"], 1),
  c("fa1", "Famille et amis", "Dans la série « Friends », comment s'appelle le café où les amis se retrouvent ?", ["Central Perk", "Starbucks", "Moe's", "Cheers"], 0),
  c("dc1", "Défis collectifs", "Défi calcul mental : combien font 15 × 4 ?", ["40", "45", "50", "60"], 3),
  c("cg9", "Culture générale", "Quel élément chimique a pour symbole O ?", ["Or", "Osmium", "Oxygène", "Oganesson"], 2),
  c("an10", "Années 1980 à 2026", "En quelle année la France a-t-elle remporté son premier Euro de football ?", ["1984", "1996", "2000", "2016"], 0),
  c("mc8", "Musique et cinéma", "Quel film d'animation suit un poisson-clown parti retrouver son fils ?", ["Le Monde de Nemo", "Shrek", "Cars", "Rebelle"], 0),
  c("rv8", "Réveillon et traditions", "Quand tire-t-on traditionnellement la galette des rois ?", ["Début janvier", "Début mars", "À Pâques", "À la Toussaint"], 0),
  c("dv8", "Devinettes et logique", "Un fermier a 17 moutons. Tous sauf 9 meurent. Combien lui en reste-t-il ?", ["8", "17", "0", "9"], 3),
  c("in6", "Humour et insolite", "Quel est l'animal terrestre le plus rapide ?", ["Le lion", "L'autruche", "Le guépard", "Le lévrier"], 2),
  c("fa2", "Famille et amis", "Quelle famille de dessin animé vit à Springfield ?", ["Les Griffin", "Les Simpson", "Les Pierrafeu", "Les Belcher"], 1),
  c("dc2", "Défis collectifs", "Défi observation : combien de lettres compte le mot « réveillon » ?", ["8", "9", "10", "11"], 1),
  c("cg10", "Culture générale", "Combien de côtés a un hexagone ?", ["6", "7", "8", "9"], 0),
  c("an11", "Années 1980 à 2026", "En quelle année le tunnel sous la Manche a-t-il été inauguré ?", ["1986", "1990", "1992", "1994"], 3),
  c("mc9", "Musique et cinéma", "Quel acteur incarne Jack Sparrow dans « Pirates des Caraïbes » ?", ["Orlando Bloom", "Johnny Depp", "Brad Pitt", "Tom Cruise"], 1),
  c("rv9", "Réveillon et traditions", "En Italie, que porte-t-on traditionnellement le soir du Nouvel An pour porter chance ?", ["Des sous-vêtements rouges", "Un chapeau vert", "Des chaussettes jaunes", "Un collier de fleurs"], 0),
  c("dv9", "Devinettes et logique", "Combien de mois de l'année ont au moins 28 jours ?", ["Un seul", "Six", "Tous", "Aucun"], 2),
  c("in7", "Humour et insolite", "Combien de pattes une araignée a-t-elle ?", ["8", "10", "12", "14"], 0),
  c("fa3", "Famille et amis", "Comment s'appelle la fille de « La Famille Addams » ?", ["Mercredi", "Jeudi", "Lundi", "Vendredi"], 0),
  c("dc3", "Défis collectifs", "Défi rapidité : combien de secondes dans 3 minutes ?", ["120", "150", "180", "210"], 2),
  c("cg11", "Culture générale", "Qui a peint « La Joconde » ?", ["Michel-Ange", "Raphaël", "Léonard de Vinci", "Botticelli"], 2),
  c("an12", "Années 1980 à 2026", "En quelle année Emmanuel Macron a-t-il été élu président pour la première fois ?", ["2012", "2014", "2015", "2017"], 3),
  c("mc10", "Musique et cinéma", "Quel groupe a chanté « Hotel California » ?", ["Eagles", "Led Zeppelin", "Fleetwood Mac", "The Doors"], 0),
  c("rv10", "Réveillon et traditions", "Dans quel pays brise-t-on traditionnellement de la vaisselle devant la porte de ses amis au Nouvel An ?", ["Le Danemark", "Le Portugal", "La Grèce", "La Suède"], 0),
  c("dv10", "Devinettes et logique", "Un train électrique roule vers le nord. De quel côté part la fumée ?", ["Vers le sud", "Vers le nord", "Vers l'est", "Il n'y a pas de fumée"], 3),
  c("in8", "Humour et insolite", "Quel est le plus gros animal terrestre ?", ["Le rhinocéros", "L'hippopotame", "L'éléphant d'Afrique", "La girafe"], 2),
  c("fa4", "Famille et amis", "Comment s'appellent les trois mousquetaires du roman d'Alexandre Dumas ?", ["Athos, Porthos et Aramis", "Athos, Aramis et d'Artagnan", "Porthos, Aramis et Richelieu", "Athos, Porthos et Milady"], 0),
  c("dc4", "Défis collectifs", "Défi : combien font 2 + 0 + 2 + 7 ?", ["9", "10", "11", "12"], 2),
  c("cg12", "Culture générale", "Quel est le plus haut sommet du monde ?", ["Le K2", "L'Everest", "Le mont Blanc", "Le Kilimandjaro"], 1),
  c("an13", "Années 1980 à 2026", "En quelle année a eu lieu le premier confinement en France ?", ["2020", "2021", "2022", "2023"], 0),
  c("mc11", "Musique et cinéma", "Quel chanteur est surnommé « le Roi de la pop » ?", ["Prince", "Michael Jackson", "Elvis Presley", "Justin Timberlake"], 1),
  c("in9", "Humour et insolite", "De quelle couleur est le sang d'une pieuvre ?", ["Rouge", "Bleu", "Vert", "Transparent"], 1),
  c("fa5", "Famille et amis", "Dans « Harry Potter », qui sont les deux meilleurs amis d'Harry ?", ["Ron et Hermione", "Drago et Neville", "Fred et George", "Luna et Ginny"], 0),
  c("dc5", "Défis collectifs", "Défi : combien de lettres compte « Saint-Sylvestre », sans le tiret ?", ["14", "15", "16", "17"], 0),
  c("cg13", "Culture générale", "Dans quelle ville se trouve le Colisée ?", ["Athènes", "Rome", "Madrid", "Naples"], 1),
  c("an14", "Années 1980 à 2026", "En quelle année la France a-t-elle remporté sa deuxième Coupe du monde masculine ?", ["2010", "2014", "2018", "2022"], 2),
  c("mc12", "Musique et cinéma", "Comment s'appelle le magicien gris du « Seigneur des anneaux » ?", ["Saroumane", "Gandalf", "Dumbledore", "Merlin"], 1),
  c("in10", "Humour et insolite", "Quel pays a un drapeau qui n'est pas un rectangle ?", ["Le Népal", "La Suisse", "Le Japon", "Le Brésil"], 0),
  c("cg14", "Culture générale", "Quel gaz les plantes absorbent-elles pour la photosynthèse ?", ["L'oxygène", "L'azote", "Le dioxyde de carbone", "L'hélium"], 2),
  c("an15", "Années 1980 à 2026", "En quelle année la cathédrale Notre-Dame de Paris a-t-elle été ravagée par un incendie ?", ["2015", "2017", "2018", "2019"], 3),
  c("mc13", "Musique et cinéma", "Quelle chanteuse a interprété « La Vie en rose » ?", ["Dalida", "Édith Piaf", "Mireille Mathieu", "Barbara"], 1),
  c("cg15", "Culture générale", "Combien de joueurs une équipe de basket a-t-elle sur le terrain ?", ["5", "6", "7", "11"], 0),
  c("mc14", "Musique et cinéma", "Quel film sud-coréen a remporté l'Oscar du meilleur film en 2020 ?", ["Parasite", "Old Boy", "Burning", "Snowpiercer"], 0),
  c("cg16", "Culture générale", "Quelle est la monnaie du Japon ?", ["Le won", "Le yen", "Le yuan", "Le baht"], 1),
  c("mc15", "Musique et cinéma", "Dans quelle ville se déroule le film « Taxi » (1998) ?", ["Paris", "Marseille", "Nice", "Lyon"], 1),
  c("cg17", "Culture générale", "Quel est le plus petit pays du monde ?", ["Monaco", "Saint-Marin", "Le Vatican", "Le Liechtenstein"], 2),
  c("cg18", "Culture générale", "Quel écrivain a créé Sherlock Holmes ?", ["Agatha Christie", "Arthur Conan Doyle", "Edgar Allan Poe", "Jules Verne"], 1),
  c("cg19", "Culture générale", "Combien y a-t-il de minutes dans une journée ?", ["1 240", "1 340", "1 440", "1 640"], 2),
  c("cg20", "Culture générale", "Quelle est la capitale du Canada ?", ["Toronto", "Montréal", "Ottawa", "Vancouver"], 2),
];

// Mélange stable des choix (même ordre à chaque appel, sur tous les serveurs) pour que la bonne réponse
// ne tombe pas toujours au même endroit. Les vrai/faux et les choix qui commencent par un chiffre gardent leur ordre.
function melanger(q: Question): Question {
  if (q.choix.length < 3 || q.choix.every((x) => /^\d/.test(x))) return q;
  let graine = 0;
  for (const ch of q.id) graine = (graine * 31 + ch.charCodeAt(0)) >>> 0;
  const alea = () => ((graine = (graine + 0x6d2b79f5) >>> 0), ((t) => ((t = Math.imul(t ^ (t >>> 15), t | 1)), (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)), ((t ^ (t >>> 14)) >>> 0) / 4294967296))(graine));
  const ordre = q.choix.map((_, i) => i);
  for (let i = ordre.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  }
  return { ...q, choix: ordre.map((i) => q.choix[i]), bonne: ordre.indexOf(q.bonne) };
}

export const QUESTIONS: Question[] = BANQUE.map(melanger);
