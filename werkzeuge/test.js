#!/usr/bin/env node
// Prüft die ganze App:  node werkzeuge/test.js
//   1. ohne Browser: Sätze, Szenen, Aufnahmen, Silbenzeiten, Offline-Liste
//   2. im Browser (Chrome ohne Fenster): werkzeuge/test.html spielt die App mit gestellter Uhr durch
// Braucht nur Node und Google Chrome, keine weiteren Pakete.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), http = require("http"), os = require("os");
const { spawn, execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const lies = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let gut = 0, schlecht = 0, teil = null;
const ist = (bed, was) => { if (bed) { gut++; teil.gut++; } else { schlecht++; teil.fehler.push(was); } };
function abschnitt(name) {
  if (teil) console.log(`${teil.fehler.length ? "✗" : "✓"} ${teil.name} (${teil.gut} Prüfungen)${teil.fehler.map(f => "\n    – " + f).join("")}`);
  teil = name ? { name, gut: 0, fehler: [] } : null;
}

// ---------- Sätze ----------
abschnitt("Sätze und Bausteine");
const ctx = vm.createContext({ window: {} });
vm.runInContext(lies("saetze.js") + "\nglobalThis.SAETZE = SAETZE;", ctx);
const SAETZE = ctx.SAETZE;
ist(SAETZE.length === 30, `30 Sätze (sind ${SAETZE.length})`);
SAETZE.forEach((s, i) => {
  const n = i + 1;
  ist(s.ko && s.de && s.c && Array.isArray(s.w) && s.w.length > 0, `${n}: Felder ko, de, c, w`);
  ist(s.ko.replace(/[\s.,!?]/g, "") === s.w.map(w => w[0].replace(/\s/g, "")).join(""), `${n}: Bausteine ergeben „${s.ko}“`);
  ist(s.w.every(w => w.length === 2 && w[1]), `${n}: jeder Baustein hat eine Bedeutung`);
});
ist(new Set(SAETZE.map(s => s.de)).size === 30, "alle deutschen Bedeutungen verschieden");

// ---------- Szenen ----------
abschnitt("Szenen (bilder.js)");
vm.runInContext(lies("bilder.js") + "\nglobalThis.B = { BILDER, STORY, BILDER_CSS };", ctx);
const { BILDER, STORY, BILDER_CSS } = ctx.B;
for (let n = 1; n <= 30; n++) {
  const svg = BILDER[n], st = STORY[n];
  ist(typeof svg === "string" && svg.length > 300, `Szene ${n} vorhanden`);
  if (typeof svg !== "string") continue;
  const stapel = [];
  let sauber = true;
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)\b[^>]*?(\/?)>/g)) {
    if (m[3]) continue;
    if (!m[1]) stapel.push(m[2]);
    else if (stapel.pop() !== m[2]) { sauber = false; break; }
  }
  ist(sauber && !stapel.length, `Szene ${n}: SVG sauber verschachtelt`);
  ist(!/NaN|undefined/.test(svg), `Szene ${n}: keine NaN/undefined`);
  const klassen = new Set([...svg.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/)).filter(k => /^(x|l|s\d+)-/.test(k)));
  for (const k of klassen) ist(new RegExp(`\\.${k}\\b`).test(BILDER_CSS), `Szene ${n}: Animation „${k}“ fehlt im CSS`);
  ist(st && st.spricht > 0 && st.dauer > st.spricht && st.dauer <= 6000, `Szene ${n}: Ablauf ${JSON.stringify(st)}`);
}

// ---------- Aufnahmen ----------
abschnitt("Aufnahmen und Silbenzeiten");
const zeiten = JSON.parse(lies("audio/zeiten.json"));
const texte = JSON.parse(lies("audio/texte.json")).texte;
SAETZE.forEach((s, i) => {
  const n = i + 1, nnn = String(n).padStart(3, "0");
  ist(texte[n] === s.ko, `${n}: Aufnahme passt nicht mehr zum Text – werkzeuge/audio.py laufen lassen`);
  const silben = [...s.ko].filter(c => /[가-힣]/.test(c)).length;
  for (const art of ["n", "l"]) {
    const z = (zeiten[n] || {})[art];
    ist(Array.isArray(z) && z.length === silben && z.every((t, k) => !k || t > z[k - 1]), `${n}/${art}: Silbenzeiten`);
  }
  for (const f of [`audio/${nnn}.mp3`, `audio/langsam/${nnn}.mp3`]) {
    const p = path.join(ROOT, f);
    ist(fs.existsSync(p) && fs.statSync(p).size > 2000, `${f} fehlt`);
  }
});

// ---------- Offline-Liste und Seite ----------
abschnitt("Offline-Liste (sw.js) und index.html");
const swCtx = vm.createContext({ self: { addEventListener() {} }, location: { origin: "" }, Request: class { constructor(u) { this.url = u; } } });
vm.runInContext(lies("sw.js") + "\nglobalThis.__ = { CACHE, KERN, EXTRA };", swCtx);
const { CACHE, KERN, EXTRA } = swCtx.__;
ist(/^30-saetze-v\d+$/.test(CACHE), `Cache-Name „${CACHE}“`);
const dateien = [...KERN, ...EXTRA].map(f => (f === "./" ? "index.html" : f.replace(/^\.\//, "")));
for (const f of dateien) ist(fs.existsSync(path.join(ROOT, f)), `${f} fehlt`);
const html = lies("index.html");
for (const m of html.matchAll(/<script src="([^"]+)"/g)) ist(dateien.includes(m[1]), `${m[1]} wird nicht offline gespeichert`);
try { new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]); ist(true); } catch (e) { ist(false, "Skript in index.html: " + e.message); }
let hinweis = "";
try {
  const inGit = new Set(execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n"));
  const fehlt = dateien.filter(f => !inGit.has(f));
  if (fehlt.length) hinweis = `Hinweis: ${fehlt.length} Dateien noch nicht in git (vor dem Veröffentlichen mit git add aufnehmen), z. B. ${fehlt.slice(0, 3).join(", ")}`;
} catch (e) {}
// Das Handy lädt eine neue Version nur, wenn die Nummer in sw.js steigt. Geänderte Dateien unter einer schon
// veröffentlichten Nummer kämen nie an. Veröffentlicht = Upstream bzw. origin/main; ohne Remote der letzte Commit.
try {
  const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  const liste = [...new Set(dateien)];
  const nummer = rev => (git("show", `${rev}:sw.js`).match(/const CACHE = "([^"]+)"/) || [])[1];
  const geaendertSeit = (von, bis) => [git("diff", "--name-only", von, ...(bis ? [bis] : []), "--", ...liste),
    bis ? "" : git("ls-files", "--others", "--exclude-standard", "--", ...liste)].join("\n").split("\n").filter(Boolean);
  let basis = "";
  for (const ref of ["@{upstream}", "origin/main"]) { try { if (git("rev-parse", "--verify", "-q", ref)) { basis = ref; break; } } catch (e) {} }
  if (basis) {
    // Commit, mit dem eine Nummer zum ersten Mal veröffentlicht wurde (leer: noch nicht veröffentlicht)
    const seit = n => git("log", "--format=%H", "--reverse", "-S", `const CACHE = "${n}"`, basis, "--", "sw.js").split("\n")[0];
    const x = seit(CACHE), g = x ? geaendertSeit(x) : [];
    ist(!g.length, `${g.length} gespeicherte Dateien geändert, aber die Nummer „${CACHE}“ ist schon veröffentlicht – in sw.js erhöhen`);
    if (git("rev-list", "--count", `${basis}..HEAD`) !== "0") {   // noch nicht gepushte Commits: zählt, was gepusht wird
      const h = nummer("HEAD"), xh = seit(h), gh = xh ? geaendertSeit(xh, "HEAD") : [];
      ist(!gh.length, `Der Commit ändert gespeicherte Dateien unter der schon veröffentlichten Nummer „${h}“ – sw.js mit neuer Nummer mitcommitten`);
    }
  } else {
    const g = geaendertSeit("HEAD");
    ist(!(g.length && nummer("HEAD") === CACHE), `${g.length} gespeicherte Dateien geändert, aber sw.js hat noch die Nummer „${CACHE}“ wie im letzten Commit – vor dem Veröffentlichen erhöhen`);
  }
} catch (e) {}
abschnitt(null);
if (hinweis) console.log("  " + hinweis);

// ---------- Lernlogik im Browser ----------
const CHROME = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]
  .find(p => fs.existsSync(p));
if (!CHROME) {
  console.log("– Lernlogik: Chrome nicht gefunden. werkzeuge/test.html bitte im Browser öffnen.");
  ende();
} else browserTests().then(ende);

function browserTests() {
  const TYPEN = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json",
    ".mp3": "audio/mpeg", ".png": "image/png", ".webmanifest": "application/manifest+json" };
  const server = http.createServer((req, res) => {
    const p = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TYPEN[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise(fertig => server.listen(0, "127.0.0.1", () => {
    const profil = fs.mkdtempSync(path.join(os.tmpdir(), "30-saetze-test-"));
    const url = `http://127.0.0.1:${server.address().port}/werkzeuge/test.html`;
    const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
      `--user-data-dir=${profil}`, "--window-size=1200,900", "--virtual-time-budget=900000", "--dump-dom", url], { stdio: ["ignore", "pipe", "ignore"] });
    let dom = "";
    const notbremse = setTimeout(() => chrome.kill(), 10 * 60e3);
    chrome.stdout.on("data", d => { dom += d; });
    chrome.on("close", () => {
      clearTimeout(notbremse);
      server.close();
      fs.rmSync(profil, { recursive: true, force: true });
      abschnitt("Lernlogik im Browser (werkzeuge/test.html)");
      const m = dom.match(/<pre id="ergebnis">([^<]*)<\/pre>/);
      if (!m || !m[1].trim()) { ist(false, "Browser-Tests sind nicht fertig geworden"); abschnitt(null); return fertig(); }
      const ergebnisse = JSON.parse(Buffer.from(m[1].trim(), "base64").toString("utf8"));
      for (const e of ergebnisse) {
        if (e.fails.length) e.fails.forEach(f => ist(false, `${e.name}: ${f}`));
        else { gut += e.checks; teil.gut += e.checks; }
      }
      teil.name += ` – ${ergebnisse.length} Abläufe`;
      abschnitt(null);
      fertig();
    });
  }));
}

function ende() {
  console.log(`\n${schlecht ? `✗ ${schlecht} Prüfungen fehlgeschlagen` : "✓ Alles in Ordnung"} (${gut} bestanden)`);
  process.exitCode = schlecht ? 1 : 0;
}
