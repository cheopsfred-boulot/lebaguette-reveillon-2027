/** Photo du joueur (servie par /api/photo/[id]) ou, à défaut, sa première lettre sur fond coloré. */
const TEINTES = [340, 190, 45, 260, 150, 20, 300, 210];

export default function Avatar({ id, pseudo, photo }: { id: string; pseudo: string; photo: boolean }) {
  if (photo) return <img className="avatar" src={`/api/photo/${encodeURIComponent(id)}`} alt="" width={128} height={128} loading="lazy" decoding="async" />;
  let h = 0;
  for (const c of pseudo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span className="avatar initiale" style={{ background: `hsl(${TEINTES[h % TEINTES.length]} 70% 55%)` }} aria-hidden="true">
      {pseudo.trim().charAt(0).toUpperCase()}
    </span>
  );
}
