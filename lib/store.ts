import { neon } from "@neondatabase/serverless";
import { LIMITES } from "./config";
import { BANQUE_DEFAUT, trouverBanque } from "./questions";
import type { Brut, Jeu, LigneScore } from "./types";

const url = process.env.DATABASE_URL;
const sql = url ? neon(url) : null;
const S = process.env.SESSION_ID || "defaut";

const JEU_INITIAL: Jeu = { phase: "lobby", q: 0, debut: 0, auto: false, total: trouverBanque(BANQUE_DEFAUT).questions.length, banque: BANQUE_DEFAUT, essai: 0, secours: false, pause: 0 };

export class BaseAbsente extends Error {}
function verifier() {
  if (!sql && process.env.VERCEL) throw new BaseAbsente("Base Neon non reliée : définis DATABASE_URL sur Vercel.");
}

// ---------- Mémoire locale : développement seulement (sur Vercel, chaque instance aurait la sienne) ----------
type Mem = {
  jeu: Jeu | null;
  joueurs: Map<string, { pseudo: string; cle: string; photo: string | null }>;
  reponses: Map<string, { joueur: string; q: number; choix: number; points: number }>;
  compteurs: Map<string, { n: number; fin: number }>;
};
const g = globalThis as unknown as { __li?: Mem };
const mem = (g.__li ??= { jeu: null, joueurs: new Map(), reponses: new Map(), compteurs: new Map() });
const cle = (pseudo: string) => pseudo.trim().toLowerCase();

// ---------- Schéma Neon, créé au premier appel ----------
let schema: Promise<unknown> | null = null;
function pret() {
  if (!sql) return Promise.resolve();
  schema ??= sql
    .transaction([
      sql`create table if not exists li_jeu (session text primary key, phase text not null, q int not null, debut bigint not null, auto boolean not null, total int not null)`,
      sql`create table if not exists li_joueurs (session text not null, id text not null, pseudo text not null, cle text not null, cree bigint not null, primary key (session, id), unique (session, cle))`,
      sql`alter table li_joueurs add column if not exists photo text`,
      sql`alter table li_jeu add column if not exists banque text not null default 'reveillon'`,
      sql`alter table li_jeu add column if not exists essai int not null default 0`,
      sql`alter table li_jeu add column if not exists secours boolean not null default false`,
      sql`alter table li_jeu add column if not exists pause bigint not null default 0`,
      sql`create table if not exists li_reponses (session text not null, joueur text not null, q int not null, choix int not null, points int not null, at bigint not null, primary key (session, joueur, q))`,
    ])
    .catch((e) => {
      schema = null;
      throw e;
    });
  return schema;
}

/** Une seule requête HTTP vers Neon par lecture : état, scores, répartition, réponse du joueur. */
export async function lire(joueur?: string): Promise<Brut> {
  verifier();
  if (!sql) {
    const jeu = (mem.jeu ??= { ...JEU_INITIAL });
    const maxQ = jeu.phase === "question" ? jeu.q - 1 : jeu.q;
    const pts = new Map<string, number>();
    const bon = new Map<string, number>();
    const repartition: Record<number, number> = {};
    let moi: Brut["moi"] = null;
    for (const r of mem.reponses.values()) {
      if (r.q <= maxQ) {
        pts.set(r.joueur, (pts.get(r.joueur) ?? 0) + r.points);
        if (r.points > 0) bon.set(r.joueur, (bon.get(r.joueur) ?? 0) + 1);
      }
      if (r.q === jeu.q) {
        repartition[r.choix] = (repartition[r.choix] ?? 0) + 1;
        if (r.joueur === joueur) moi = { choix: r.choix, points: r.points };
      }
    }
    const scores = [...mem.joueurs].map(([id, j]) => ({ id, pseudo: j.pseudo, points: pts.get(id) ?? 0, bonnes: bon.get(id) ?? 0, photo: j.photo !== null }));
    return { jeu: { ...jeu }, scores, repartition, moi };
  }
  await pret();
  const [, j, s, rep, m] = await sql.transaction([
    sql`insert into li_jeu (session, phase, q, debut, auto, total, banque) values (${S}, 'lobby', 0, 0, false, ${JEU_INITIAL.total}, ${JEU_INITIAL.banque}) on conflict do nothing`,
    sql`select phase, q, debut::float8 as debut, auto, total, banque, essai, secours, pause::float8 as pause from li_jeu where session = ${S}`,
    sql`select p.id, p.pseudo, (p.photo is not null) as photo, coalesce(sum(a.points), 0)::int as points, (count(a.points) filter (where a.points > 0))::int as bonnes from li_joueurs p join li_jeu g on g.session = p.session left join li_reponses a on a.session = p.session and a.joueur = p.id and a.q <= (case when g.phase = 'question' then g.q - 1 else g.q end) where p.session = ${S} group by p.session, p.id`,
    sql`select a.choix, count(*)::int as n from li_reponses a join li_jeu g on g.session = a.session and a.q = g.q where a.session = ${S} group by a.choix`,
    sql`select a.choix, a.points from li_reponses a join li_jeu g on g.session = a.session and a.q = g.q where a.session = ${S} and a.joueur = ${joueur ?? ""}`,
  ]);
  const repartition: Record<number, number> = {};
  for (const r of rep) repartition[r.choix as number] = r.n as number;
  return {
    jeu: j[0] as unknown as Jeu,
    scores: s as unknown as LigneScore[],
    repartition,
    moi: m[0] ? { choix: m[0].choix as number, points: m[0].points as number } : null,
  };
}

/** Change d'étape seulement si l'état n'a pas bougé entre-temps (deux appels simultanés n'avancent qu'une fois). */
export async function transition(de: { phase: string; q: number }, vers: Jeu): Promise<boolean> {
  verifier();
  if (!sql) {
    if (!mem.jeu || mem.jeu.phase !== de.phase || mem.jeu.q !== de.q) return false;
    mem.jeu = { ...vers };
    return true;
  }
  await pret();
  const r = await sql`update li_jeu set phase = ${vers.phase}, q = ${vers.q}, debut = ${vers.debut}, auto = ${vers.auto}, total = ${vers.total}, banque = ${vers.banque}, essai = ${vers.essai}, secours = ${vers.secours}, pause = ${vers.pause} where session = ${S} and phase = ${de.phase} and q = ${de.q} returning 1 as ok`;
  return r.length > 0;
}

export async function ecrireJeu(j: Jeu) {
  verifier();
  if (!sql) {
    mem.jeu = { ...j };
    return;
  }
  await pret();
  await sql`insert into li_jeu (session, phase, q, debut, auto, total, banque, essai, secours, pause) values (${S}, ${j.phase}, ${j.q}, ${j.debut}, ${j.auto}, ${j.total}, ${j.banque}, ${j.essai}, ${j.secours}, ${j.pause}) on conflict (session) do update set phase = excluded.phase, q = excluded.q, debut = excluded.debut, auto = excluded.auto, total = excluded.total, banque = excluded.banque, essai = excluded.essai, secours = excluded.secours, pause = excluded.pause`;
}

/** Efface les réponses d'une question (quand elle est remplacée par sa version de secours : les choix ont changé). */
export async function effacerReponses(q: number) {
  verifier();
  if (!sql) {
    for (const [k, r] of mem.reponses) if (r.q === q) mem.reponses.delete(k);
    return;
  }
  await pret();
  await sql`delete from li_reponses where session = ${S} and q = ${q}`;
}

export async function ajouterJoueur(id: string, pseudo: string, photo: string | null = null): Promise<"ok" | "pris" | "plein"> {
  verifier();
  if (!sql) {
    if (mem.joueurs.size >= LIMITES.joueurs) return "plein";
    if ([...mem.joueurs.values()].some((j) => j.cle === cle(pseudo))) return "pris";
    mem.joueurs.set(id, { pseudo, cle: cle(pseudo), photo });
    return "ok";
  }
  await pret();
  const [{ n }] = await sql`select count(*)::int as n from li_joueurs where session = ${S}`;
  if ((n as number) >= LIMITES.joueurs) return "plein";
  const r = await sql`insert into li_joueurs (session, id, pseudo, cle, cree, photo) values (${S}, ${id}, ${pseudo}, ${cle(pseudo)}, ${Date.now()}, ${photo}) on conflict do nothing returning id`;
  return r.length ? "ok" : "pris";
}

/** Retrouve un joueur par son pseudo (insensible à la casse), pour « reprendre ma place » sur un autre appareil. */
export async function trouverJoueur(pseudo: string): Promise<{ id: string; pseudo: string } | null> {
  verifier();
  if (!sql) {
    for (const [id, j] of mem.joueurs) if (j.cle === cle(pseudo)) return { id, pseudo: j.pseudo };
    return null;
  }
  await pret();
  const r = await sql`select id, pseudo from li_joueurs where session = ${S} and cle = ${cle(pseudo)}`;
  return r[0] ? { id: r[0].id as string, pseudo: r[0].pseudo as string } : null;
}

/** Photo du joueur, en base64 (JPEG redimensionné côté navigateur), ou null. Servie par /api/photo/[id]. */
export async function lirePhoto(id: string): Promise<string | null> {
  verifier();
  if (!sql) return mem.joueurs.get(id)?.photo ?? null;
  await pret();
  const r = await sql`select photo from li_joueurs where session = ${S} and id = ${id}`;
  return (r[0]?.photo as string | null | undefined) ?? null;
}

export async function retirerJoueur(id: string) {
  verifier();
  if (!sql) {
    mem.joueurs.delete(id);
    for (const [k, r] of mem.reponses) if (r.joueur === id) mem.reponses.delete(k);
    return;
  }
  await pret();
  await sql.transaction([
    sql`delete from li_reponses where session = ${S} and joueur = ${id}`,
    sql`delete from li_joueurs where session = ${S} and id = ${id}`,
  ]);
}

/** Une seule réponse par joueur et par question : un doublon réseau ne compte pas deux fois. */
export async function repondre(joueur: string, q: number, choix: number, points: number): Promise<"ok" | "deja" | "inconnu"> {
  verifier();
  if (!sql) {
    if (!mem.joueurs.has(joueur)) return "inconnu";
    const k = `${joueur}:${q}`;
    if (mem.reponses.has(k)) return "deja";
    mem.reponses.set(k, { joueur, q, choix, points });
    return "ok";
  }
  await pret();
  const r = await sql`insert into li_reponses (session, joueur, q, choix, points, at) select ${S}, ${joueur}, ${q}, ${choix}, ${points}, ${Date.now()} where exists (select 1 from li_joueurs where session = ${S} and id = ${joueur}) on conflict do nothing returning joueur`;
  if (r.length) return "ok";
  const e = await sql`select 1 from li_joueurs where session = ${S} and id = ${joueur}`;
  return e.length ? "deja" : "inconnu";
}

export async function reinitialiser(garderJoueurs: boolean) {
  verifier();
  if (!sql) {
    mem.reponses.clear();
    mem.jeu = null;
    if (!garderJoueurs) mem.joueurs.clear();
    return;
  }
  await pret();
  await sql.transaction([
    sql`delete from li_reponses where session = ${S}`,
    garderJoueurs ? sql`select 1` : sql`delete from li_joueurs where session = ${S}`,
    sql`delete from li_jeu where session = ${S}`,
  ]);
}

/** Limiteur léger par instance : suffisant contre un script qui boucle, sans bloquer une salle sur le même wifi. */
export function limiteDepassee(cleLimite: string, max: number, secondes: number): boolean {
  const t = Date.now();
  const c = mem.compteurs.get(cleLimite);
  if (!c || c.fin < t) {
    mem.compteurs.set(cleLimite, { n: 1, fin: t + secondes * 1000 });
    return false;
  }
  return ++c.n > max;
}
