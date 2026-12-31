// Teste l'intégration RÉELLE de chaque vidéo candidate : un vrai lecteur YouTube est chargé dans un Chrome sans fenêtre,
// et on ne retient que les vidéos qui passent « prêt » sans erreur (l'API oEmbed répond « OK » même pour des vidéos non intégrables).
// Écrit data/pack-integration.json : { videoId: "ok" | "erreur-150" | "delai-depasse" ... }
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const candidats = JSON.parse(readFileSync(new URL("../../data/pack-videos-candidats.json", import.meta.url), "utf8"));
const supplement = ["mGeIKt4n1F8", "vkiyW0vqat8", "68ugkg9RePc", "oGFr_NcKyfo", "lzGmpqN9zZc", "4iwHb189X84", "XgztfRBc2jM", "noEcsLl__aQ", "LYXvMKBryWg", "M7lc1UVf-VE"];
const ids = process.env.IDS ? process.env.IDS.split(",") : [...new Set([...candidats.flatMap((q) => q.candidats.map((c) => c.id)), ...supplement])];
const PORT_PAGE = 5072, PORT_DEBUG = 9361; // attention : Chrome refuse en dur certains ports (5060 et 5061 = SIP), la page de test ne s'y charge pas
const CONC = Number(process.env.CONC) || 3, ATTENTE = Number(process.env.ATTENTE) || 5000; // lecteurs en parallèle, attente par vidéo (ms)

const profil = mkdtempSync(join(tmpdir(), "chrome-integration-")); // profil neuf à chaque exécution : YouTube mémorise des états dans un profil réutilisé
const page = createServer((_, r) => { r.setHeader("content-type", "text/html"); r.end("<!doctype html><title>test</title><body></body>"); }).listen(PORT_PAGE, "127.0.0.1");
const chrome = spawn("google-chrome-stable", ["--headless=new", "--disable-gpu", "--no-sandbox", `--user-data-dir=${profil}`, `--remote-debugging-port=${PORT_DEBUG}`, `http://127.0.0.1:${PORT_PAGE}/`], { stdio: "ignore" });
const fin = () => { chrome.kill(); page.close(); try { rmSync(profil, { recursive: true, force: true }); } catch {} };
process.on("exit", fin);
await new Promise((r) => setTimeout(r, 3500));

const cible = (await (await fetch(`http://127.0.0.1:${PORT_DEBUG}/json`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(cible.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let n = 0;
const send = (method, params = {}) => new Promise((res) => { const i = ++n; const h = (m) => { const d = JSON.parse(m.data); if (d.id === i) { ws.removeEventListener("message", h); res(d); } }; ws.addEventListener("message", h); ws.send(JSON.stringify({ id: i, method, params })); });

const code = `(ids) => new Promise((fini) => {
  const res = {}; let k = 0, actifs = 0;
  const un = (v) => new Promise((ok) => {
    const f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + v + "?enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    f.referrerPolicy = "strict-origin-when-cross-origin"; f.allow = "autoplay; encrypted-media";
    f.style.cssText = "position:fixed;left:0;top:0;width:320px;height:200px;opacity:0";
    let pret = false, erreur = null;
    const on = (e) => { if (e.source !== f.contentWindow) return; try { const d = JSON.parse(e.data); if (d.event === "onReady") pret = true; if (d.event === "onError") erreur = d.info; } catch {} };
    window.addEventListener("message", on);
    f.onload = () => f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
    document.body.appendChild(f);
    setTimeout(() => { window.removeEventListener("message", on); f.remove(); res[v] = erreur !== null ? "erreur-" + erreur : pret ? "ok" : "delai-depasse"; ok(); }, ${ATTENTE});
  });
  const suite = () => { if (k >= ids.length && actifs === 0) return fini(res); while (actifs < ${CONC} && k < ids.length) { actifs++; un(ids[k++]).then(() => { actifs--; suite(); }); } };
  suite();
})`;
if (process.env.DEBUG_PAGE) { const d = await send("Runtime.evaluate", { expression: "JSON.stringify({href:location.href,origin:location.origin,ref:document.referrerPolicy||null,ua:navigator.userAgent.slice(0,60)})", returnByValue: true }); console.log("page de test :", d.result.result.value, "| cible :", cible.url, cible.type); }
console.log(`${ids.length} vidéos à tester (${CONC} en parallèle, ${ATTENTE} ms chacune)…`);
const r = await send("Runtime.evaluate", { expression: `(${code})(${JSON.stringify(ids)})`, awaitPromise: true, returnByValue: true, timeout: 600000 });
const resultats = r.result?.result?.value ?? {};
if (!Object.keys(resultats).length) { console.log("réponse brute du navigateur :", JSON.stringify(r).slice(0, 600)); fin(); process.exit(1); }
const fichier = new URL("../../data/pack-integration.json", import.meta.url);
let connus = {}; try { connus = JSON.parse(readFileSync(fichier, "utf8")); } catch {}
writeFileSync(fichier, JSON.stringify({ ...connus, ...resultats }, null, 2)); // fusion : un test partiel (IDS=…) ne perd pas le reste
const stats = {};
for (const v of Object.values(resultats)) stats[v] = (stats[v] ?? 0) + 1;
console.log("résultat :", JSON.stringify(stats));
ws.close(); fin(); process.exit(0);
