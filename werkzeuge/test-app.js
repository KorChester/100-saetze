// Browser-Tests für die App (läuft in werkzeuge/test.html, normalerweise über `node werkzeuge/test.js`).
// Jede „Welt“ ist ein eigener Rahmen mit der echten App, aber gestellter Uhr, eigenem Speicher,
// falschem Ton, falschem Mikrofon und falscher Handy-Stimme. So lassen sich Tage, Mitternacht,
// Doppeltipps und Unterbrechungen genau durchspielen.
"use strict";

const BASIS = new URL("../", location.href).href;
const KEY = "30-saetze-v1";
const TAG = 24 * 3600e3;
const TAG0 = new Date(2026, 11, 1, 9, 0, 0);                 // 1. Dezember 2026, 9 Uhr (Ortszeit)
const tagNr = d => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
const T0 = tagNr(TAG0);

// ---------- Umgebung im Rahmen (läuft vor der App; darf nur window und opts benutzen) ----------
function umgebung(opts) {
  const W = window, log = [], fehler = [];
  W.__log = log;
  W.__fehler = fehler;
  W.addEventListener("error", e => fehler.push(e.message));
  W.addEventListener("unhandledrejection", e => fehler.push("Promise: " + ((e.reason && e.reason.message) || e.reason)));

  // Uhr: Zeit läuft nur, wenn der Test sie weiterdreht
  let jetzt = opts.start;
  const EchtesDatum = Date;
  W.Date = class extends EchtesDatum {
    constructor(...a) { if (a.length) super(...a); else super(jetzt); }
    static now() { return jetzt; }
  };
  const uhren = [];
  let nr = 0;
  W.setTimeout = (fn, ms) => { const id = ++nr; uhren.push({ id, t: jetzt + Math.max(0, +ms || 0), fn }); return id; };
  W.clearTimeout = id => { const i = uhren.findIndex(u => u.id === id); if (i >= 0) uhren.splice(i, 1); };
  W.requestAnimationFrame = fn => W.setTimeout(() => fn(jetzt), 16);
  W.cancelAnimationFrame = W.clearTimeout;
  const mikro = async () => { for (let i = 0; i < 40; i++) await null; };
  W.__mikro = mikro;
  W.__zeit = async ms => {
    const ende = jetzt + ms;
    for (;;) {
      uhren.sort((a, b) => a.t - b.t || a.id - b.id);
      const u = uhren[0];
      if (!u || u.t > ende) break;
      uhren.shift();
      jetzt = u.t;
      try { u.fn(); } catch (e) { fehler.push("Uhr: " + e.message); }
      await mikro();
    }
    jetzt = ende;
    await mikro();
  };

  if (opts.zufall) { let s = opts.zufall; Math.random = () => (s = (s * 48271) % 2147483647) / 2147483647; }

  // Speicher nur für diese Welt
  const daten = new Map(Object.entries(opts.speicher || {}));
  Object.defineProperty(W, "localStorage", { configurable: true, value: {
    getItem: k => (daten.has(k) ? daten.get(k) : null), setItem: (k, v) => { daten.set(k, String(v)); }, removeItem: k => { daten.delete(k); },
  } });

  // Ton: spielt 1,5 s; Pause-Ereignisse kommen wie im Browser erst später an
  const kaputt = new Set(opts.kaputt || []);
  W.Audio = class {
    constructor(src) {
      this._lauf = null; this._ct = 0;
      this._src = src || ""; this.paused = true; this.ended = false; this.muted = false; this.duration = NaN;
      this.preload = ""; this._warte = []; this._tok = {}; this.onended = this.onerror = this.onpause = null;
    }
    // Abspielposition folgt der gestellten Uhr, solange der Ton läuft
    get currentTime() { return this._lauf === null ? this._ct : Math.min(1.5, (jetzt - this._lauf) / 1000); }
    set currentTime(v) { this._ct = v; if (this._lauf !== null) this._lauf = jetzt - v * 1000; }
    _halt() { this._ct = this.currentTime; this._lauf = null; }
    get src() { return this._src; }
    set src(v) { this._abbruch(); this._halt(); this._tok = {}; this._src = v; this.paused = true; this.ended = false; this._ct = 0; }
    _abbruch(name = "AbortError") { const w = this._warte; this._warte = []; w.forEach(x => x.rej(Object.assign(new Error(name), { name }))); }
    play() {
      const tok = this._tok, src = this._src;
      log.push(`play ${src}${this.muted ? " (stumm)" : ""}`);
      this.paused = false;
      this.ended = false;
      return new Promise((res, rej) => {
        this._warte.push({ res, rej });
        W.setTimeout(() => {
          if (this._tok !== tok || this.paused) return;
          if (kaputt.has(src)) {
            log.push(`fehler ${src}`);
            this.paused = true;
            if (this.onerror) this.onerror({});
            this._abbruch("NotSupportedError");
            return;
          }
          this.duration = 1.5;
          this._lauf = jetzt;
          const w = this._warte; this._warte = []; w.forEach(x => x.res());
          W.setTimeout(() => {
            if (this._tok !== tok || this.paused) return;
            this._halt();
            this.paused = true; this.ended = true;
            log.push(`ende ${src}`);
            if (this.onpause) this.onpause({});
            if (this.onended) this.onended({});
          }, 1500);
        }, 50);
      });
    }
    pause() {
      if (!this.paused) {
        this._halt();
        this.paused = true;
        log.push(`pause ${this._src}`);
        W.setTimeout(() => { if (this.onpause) this.onpause({}); }, 0);   // wie im Browser: Ereignis kommt später
      }
      this._abbruch();
    }
    unterbrechen() {   // z. B. Anruf oder Sperrbildschirm
      if (this.paused) return;
      this._halt();
      this.paused = true; this._tok = {};
      log.push(`UNTERBRECHUNG ${this._src}`);
      if (this.onpause) this.onpause({});
    }
  };
  Object.defineProperty(W, "speechSynthesis", { configurable: true, value: { speak: u => log.push("HANDY " + u.text), cancel() {} } });
  W.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };

  // Mikrofon: geht nach 200 ms auf
  let spuren = 0;
  const getUserMedia = () => {
    const n = ++spuren, spur = { stop() { log.push("mikro aus " + n); } };
    log.push("mikro an? " + n);
    return new Promise((res, rej) => W.setTimeout(() => (opts.keinMikro ? rej(new Error("NotAllowedError")) : res({ getTracks: () => [spur] })), 200));
  };
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  Object.defineProperty(navigator, "audioSession", { configurable: true, value: { type: "auto" } });
  Object.defineProperty(navigator, "storage", { configurable: true, value: undefined });
  W.MediaRecorder = class {
    constructor() { this.state = "inactive"; this.mimeType = "audio/mp4"; this.ondataavailable = this.onstop = null; }
    start() { this.state = "recording"; log.push("aufnahme start"); }
    stop() {
      if (this.state === "inactive") return;
      this.state = "inactive";
      log.push("aufnahme stopp");
      W.setTimeout(() => {
        if (this.ondataavailable) this.ondataavailable({ data: new Blob([new Uint8Array(5000)]) });
        const r = this.onstop && this.onstop();
        if (r && r.catch) r.catch(e => fehler.push("onstop: " + e.message));
      }, 10);
    }
  };

  W.prompt = m => { log.push("FRAGE " + m); return W.__antwort || null; };
  W.alert = m => log.push("HINWEIS " + m);
  W.confirm = m => { log.push("BESTÄTIGEN " + m); return true; };
}

// Zugriff auf den Zustand der App (läuft nach der App im selben Rahmen)
const HAKEN = `window.__T = {
  get S() { return S; }, set S(v) { S = v; }, get Q() { return Q; }, get R() { return R; }, get cur() { return cur; },
  get rec() { return rec; }, get ansicht() { return ansicht; }, get bau() { return bau; }, get tippN() { return tippN; },
  player, heute, neue, faellig, teile, optionen, bausteine, startseite, ABSTAENDE, SITZT_AB };`;

let QUELLEN = null;
async function quellen() {
  if (QUELLEN) return QUELLEN;
  const hol = async f => (await fetch(BASIS + f, { cache: "no-store" })).text();
  const [html, saetze, bilder] = await Promise.all(["index.html", "saetze.js", "bilder.js"].map(hol));
  QUELLEN = { app: html.match(/<script>([\s\S]*?)<\/script>/)[1], stil: html.match(/<style>[\s\S]*?<\/style>/)[0], saetze, bilder };
  return QUELLEN;
}
const sicher = js => js.replace(/<\/script/gi, "<\\/script");

async function welt(opts = {}) {
  const q = await quellen();
  const o = { start: (opts.start || TAG0).getTime(), speicher: {}, kaputt: opts.kaputt || [], zufall: opts.zufall || 0, keinMikro: !!opts.keinMikro };
  if (opts.stand) o.speicher[KEY] = JSON.stringify(opts.stand);
  const ifr = document.createElement("iframe");
  ifr.srcdoc = `<!doctype html><html lang="de"><head><meta charset="utf-8"><base href="${BASIS}">${q.stil}</head><body><main id="app"></main>`
    + `<script>(${umgebung})(${JSON.stringify(o)});<\/script><script>${sicher(q.saetze)}<\/script><script>${sicher(q.bilder)}<\/script>`
    + `<script>${sicher(q.app)}<\/script><script>${HAKEN}<\/script></body></html>`;
  const geladen = new Promise(r => { ifr.onload = r; });
  document.getElementById("rahmen").appendChild(ifr);
  await geladen;
  const W = ifr.contentWindow, d = W.document, T = W.__T;
  if (!T) throw new Error("App im Rahmen nicht gestartet: " + (W.__fehler || []).join(" | "));
  return {
    W, T, d,
    $: s => d.querySelector(s),
    $$: s => [...d.querySelectorAll(s)],
    text(s) { const e = d.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; },
    zeit: ms => W.__zeit(ms),
    async tippe(s) {   // wie ein Finger: kurz warten (Schutz vor Doppeltipps), dann antippen
      await W.__zeit(350);
      const e = typeof s === "string" ? d.querySelector(s) : s;
      if (!e) throw new Error("nicht gefunden: " + s);
      e.click();
      await W.__mikro();
    },
    log: () => W.__log,
    fehler: () => W.__fehler,
    tag: () => T.heute(),
  };
}

// Spielt die aktuelle Karte: art = "richtig" | "falsch" | "tipp" | "nochnicht"
async function spiele(w, art = "richtig") {
  const k = w.T.cur, id = k.id;
  if (k.mode === "intro") {
    await w.zeit(2000);
    await w.tippe('[data-act="next"]');
  } else if (k.mode === "waehlen") {
    const wahl = art === "falsch" ? w.$$(".opt").find(o => +o.dataset.id !== id) : w.$(`.opt[data-id="${id}"]`);
    await w.tippe(wahl);
    await w.tippe('[data-act="weiter"]');
  } else if (k.mode === "bauen") {
    const t = w.T.teile(id), chips = w.T.bau.chips;
    if (art === "falsch") await w.tippe(`.pool .bs[data-i="${chips.findIndex(c => !t.includes(c))}"]`);
    for (const p of t) {
      const i = chips.findIndex((c, j) => c === p && !w.$(`.pool .bs[data-i="${j}"]`).disabled);
      await w.tippe(`.pool .bs[data-i="${i}"]`);
    }
    await w.tippe('[data-act="weiter"]');
  } else {   // Sagen oder Hören
    if (art === "tipp" && k.mode === "sagen") await w.tippe('[data-act="tipp"]');
    await w.tippe('[data-act="reveal"]');
    await w.tippe(art === "nochnicht" || art === "falsch" ? '[data-act="again"]' : '[data-act="good"]');
    await w.zeit(500);
  }
}

// Eine ganze Runde ab der Startseite; liefert die Karten als Kürzel („1i 1w 1b 1s*“)
async function runde(w, plan = () => "richtig") {
  await w.tippe('[data-act="start"]');
  const karten = [];
  while (w.T.ansicht === "card") {
    if (karten.length > 60) throw new Error("Runde endet nicht: " + karten.join(" "));
    const k = w.T.cur;
    karten.push(`${k.id}${k.mode[0]}${k.uebung ? "*" : ""}${k.nochmal ? "²" : ""}`);
    await spiele(w, plan(k));
  }
  return karten;
}

const stand = (extra = {}) => Object.assign({ cards: {}, day: 0, introToday: 0, extra: 0, sound: true, prio: [], streak: 0, lastGoal: 0, backup: 0, hilfe: true }, extra);
const alleBekannt = (ausser = []) => Object.fromEntries(Array.from({ length: 30 }, (_, i) => i + 1).filter(id => !ausser.includes(id)).map(id => [id, { l: 5, d: T0 + 20 }]));

// ---------- Testfälle ----------
const faelle = [];
const test = (name, fn) => faelle.push({ name, fn });
let aktuell = null;
function ist(bed, was, info) {
  aktuell.checks++;
  if (!bed) aktuell.fails.push(was + (info === undefined ? "" : ` – ist: ${typeof info === "string" ? info : JSON.stringify(info)}`));
}

test("Erster Start: Begrüßung, danach Tagesziel mit einem neuen Satz", async () => {
  const w = await welt();
  ist((w.text(".page h2") || "").startsWith("Hallo Nina"), "Begrüßung", w.text(".page h2"));
  await w.tippe('[data-act="hilfe-ok"]');
  ist(w.text(".goal") === "Tagesziel für heute", "Tagesziel", w.text(".goal"));
  ist(w.text(".foot .cap") === "1 neuer Satz · ca. 2 Min.", "1 neuer Satz", w.text(".foot .cap"));
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("Tag 1: Kennenlernen → Verstehen → Bauen → frei sagen; Ton genau wenn Nina spricht", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="start"]');
  ist(w.T.cur.mode === "intro" && w.T.cur.id === 1, "beginnt mit Satz 1");
  await w.zeit(1000);
  ist(!w.log().includes("play audio/001.mp3"), "Ton noch nicht vor Ninas Blase", w.log());
  await w.zeit(600);
  ist(w.log().includes("play audio/001.mp3"), "Ton läuft, wenn Nina spricht", w.log());
  await w.zeit(400);
  ist(!!w.$(".ko.spielt .sy.an"), "Silben leuchten mit");
  await w.tippe('[data-act="next"]');
  ist(w.T.cur.mode === "waehlen", "dann Verstehen");
  const opts = w.$$(".opt").map(o => +o.dataset.id);
  ist(opts.length === 3 && opts.includes(1) && new Set(opts).size === 3, "drei verschiedene Antworten, eine richtig", opts);
  await w.tippe('.opt[data-id="1"]');
  ist(w.text(".foot .cap") === "Richtig! ✓" && !!w.$(".bild .szene"), "Lob und Szene erscheint", w.text(".foot .cap"));
  await w.tippe('[data-act="weiter"]');
  const karten = ["1i", "1w"];
  while (w.T.ansicht === "card") { const k = w.T.cur; karten.push(`${k.id}${k.mode[0]}${k.uebung ? "*" : ""}`); await spiele(w); }
  ist(karten.join(" ") === "1i 1w 1b 1s*", "Reihenfolge", karten.join(" "));
  ist(w.text(".fertig h2") === "Geschafft!", "Geschafft-Seite");
  const c = w.T.S.cards[1];
  ist(c.l === 1 && c.d === T0 + 1, "Satz 1: Stufe 1, morgen wieder", c);
  ist(w.T.S.lastGoal === T0 && w.T.S.streak === 1, "Tagesziel erreicht, Serie 1", [w.T.S.lastGoal - T0, w.T.S.streak]);
  await w.tippe('[data-act="home"]');
  ist(w.text(".goal") === "✓ Tagesziel erreicht", "Startseite: Ziel erreicht", w.text(".goal"));
  ist(!!w.$('[data-act="more"]'), "„Heute noch einen Satz lernen“ wird angeboten");
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("Tag 2: eine Wiederholung und ein neuer Satz, Serie 2", async () => {
  const w = await welt({ stand: stand() });
  await runde(w);
  await w.tippe('[data-act="home"]');
  await w.zeit(TAG);
  w.T.startseite();
  ist(w.text(".foot .cap") === "1 neuer Satz + 1 Wiederholung · ca. 2 Min.", "Tagesziel Tag 2", w.text(".foot .cap"));
  const karten = await runde(w);
  ist(karten.join(" ") === "1s 2i 2w 2b 2s*", "Ablauf", karten.join(" "));
  ist(w.T.S.cards[1].l === 2 && w.T.S.cards[1].d === T0 + 3, "Satz 1 eine Stufe weiter (in 2 Tagen)", w.T.S.cards[1]);
  await w.tippe('[data-act="home"]');
  ist(w.text(".streak") === "2 Tage in Folge", "Serie oben links", w.text(".streak"));
});

test("Tipp zeigt den echten Satzanfang; Gewusst mit Tipp hält die Stufe", async () => {
  const w = await welt({ stand: stand({ cards: { ...alleBekannt([12]), 12: { l: 2, d: T0 } } }) });
  await w.tippe('[data-act="start"]');
  ist(w.T.cur.id === 12 && w.T.cur.mode === "sagen", "Satz 12 zum Sagen", w.T.cur);
  await w.tippe('[data-act="tipp"]');
  ist(w.text(".tipp") === "화장실이 …", "1. Tipp", w.text(".tipp"));
  await w.tippe('[data-act="tipp"]');
  ist(w.text(".tipp") === "화장실이 어디…", "2. Tipp ohne falsche Lücke", w.text(".tipp"));
  await w.tippe('[data-act="tipp"]');
  ist(w.text(".tipp") === "화장실이 어디예요", "3. Tipp = ganzer Satz", w.text(".tipp"));
  await w.tippe('[data-act="reveal"]');
  ist(w.text('[data-act="again"]') === "Noch nicht" && w.text('[data-act="good"]') === "Gewusst", "Knöpfe „Noch nicht“ / „Gewusst“");
  await w.tippe('[data-act="good"]');
  await w.zeit(500);
  ist(w.T.S.cards[12].l === 2 && w.T.S.cards[12].d === T0 + 2, "Stufe bleibt 2, wieder in 2 Tagen", w.T.S.cards[12]);
});

test("Tipp: das Komma nach 네 / 아니요 gehört zum Anfang", async () => {
  for (const [id, erwartet] of [[3, "네, …"], [4, "아니요, …"]]) {
    const w = await welt({ stand: stand({ cards: { ...alleBekannt([id]), [id]: { l: 2, d: T0 } } }) });
    await w.tippe('[data-act="start"]');
    await w.tippe('[data-act="tipp"]');
    ist(w.text(".tipp") === erwartet, `Satz ${id}: 1. Tipp`, w.text(".tipp"));
  }
});

test("Noch nicht: Stufe halbiert, gleich bauen, am Schluss frei sagen", async () => {
  const w = await welt({ stand: stand({ sound: false, cards: { ...alleBekannt([7]), 7: { l: 4, d: T0 } } }) });
  const karten = await runde(w, k => (k.mode === "sagen" && !k.uebung ? "nochnicht" : "richtig"));
  ist(karten.join(" ") === "7s 7b* 7s*", "Ablauf", karten.join(" "));
  ist(w.T.S.cards[7].l === 2 && w.T.S.cards[7].d === T0 + 2, "Stufe 4 → 2", w.T.S.cards[7]);
  ist(w.T.S.lastGoal === T0, "Tagesziel trotzdem erreicht");
});

test("Verstehen falsch: kommt genau einmal nochmal", async () => {
  const w = await welt({ stand: stand({ sound: false }) });
  const karten = await runde(w, k => (k.mode === "waehlen" ? "falsch" : "richtig"));
  ist(karten.join(" ") === "1i 1w 1w² 1b 1s*", "Ablauf", karten.join(" "));
});

test("Verstehen: ähnliche Sätze stehen daneben (가세요 ↔ 계세요)", async () => {
  const w = await welt({ stand: stand() });
  for (let i = 0; i < 10; i++) {
    const o = w.T.optionen(25);
    ist(o.length === 3 && o.includes(25) && o.includes(19) && o.includes(30), "25 mit 19 und 30", o);
  }
});

test("Bauen: Doppeltipp zählt einmal, Rot verschwindet, zwei Fehler → nochmal bauen", async () => {
  const w = await welt({ stand: stand({ sound: false }) });
  await w.tippe('[data-act="start"]');
  await spiele(w);
  await spiele(w);
  ist(w.T.cur.mode === "bauen", "Bauen ist dran");
  const t = w.T.teile(1), chips = w.T.bau.chips;
  ist(chips.length === t.length + 2, "kurzer Satz: zwei Ablenker", chips);
  ist(w.text(".foot .cap") === "Bau den Satz: Tippe die Bausteine der Reihe nach – zwei gehören nicht dazu.", "Anleitung nennt die Ablenker", w.text(".foot .cap"));
  const falsch = chips.findIndex(c => !t.includes(c)), chip = w.$(`.pool .bs[data-i="${falsch}"]`);
  await w.tippe(chip);
  chip.click();
  await w.W.__mikro();
  ist(w.T.bau.fehler === 1, "Doppeltipp zählt als ein Fehler", w.T.bau.fehler);
  ist(chip.classList.contains("wackel"), "falscher Baustein wird rot");
  await w.zeit(800);
  ist(!chip.classList.contains("wackel"), "Rot verschwindet wieder");
  await w.tippe(`.pool .bs[data-i="${chips.indexOf(t[0])}"]`);
  ist(w.$$(".pool .bs.weg").length === 1, "gelegter Baustein lässt einen Platzhalter");
  await w.tippe(`.pool .bs[data-i="${chips.findIndex((c, j) => !t.includes(c) && j !== falsch)}"]`);
  ist(w.T.bau.fehler === 2, "Fehler an der zweiten Stelle", w.T.bau.fehler);
  await w.tippe(`.pool .bs[data-i="${chips.indexOf(t[1])}"]`);
  ist(w.text(".foot .cap") === "Geschafft! Zur Sicherheit kommt der Satz gleich nochmal.", "Hinweis", w.text(".foot .cap"));
  ist(w.T.Q[0] && w.T.Q[0].mode === "bauen" && w.T.Q[0].nochmal === 1, "noch einmal bauen eingereiht", w.T.Q);
  ist(w.text(".ko") === "안녕하세요.", "fertiger Satz steht da", w.text(".ko"));
});

test("Runde über Mitternacht zählt für den Tag, an dem sie begann", async () => {
  const w = await welt({ start: new Date(2026, 11, 1, 23, 58), stand: stand({ sound: false, cards: { ...alleBekannt([3]), 3: { l: 2, d: T0 } } }) });
  await w.tippe('[data-act="start"]');
  await w.zeit(3 * 60e3);
  ist(w.T.heute() === T0 + 1, "inzwischen ist Mitternacht vorbei");
  await spiele(w);
  ist(w.T.ansicht === "fertig", "Runde fertig", w.T.ansicht);
  ist(w.T.S.lastGoal === T0 && w.T.S.streak === 1, "Ziel für den Starttag", [w.T.S.lastGoal - T0, w.T.S.streak]);
});

// Bis zur Übung am Rundenende spielen (gebaut ist alles, was der Tag verlangt)
async function bisZurSchlussuebung(w) {
  const karten = [];
  await w.tippe('[data-act="start"]');
  while (w.T.ansicht === "card" && !w.T.cur.uebung) {
    if (karten.length > 30) throw new Error("keine Schlussübung: " + karten.join(" "));
    karten.push(`${w.T.cur.id}${w.T.cur.mode[0]}`);
    await spiele(w);
  }
  return karten;
}

test("Tagesziel zählt schon vor der Schlussübung: App dort beendet, am nächsten Tag ist die Serie da", async () => {
  const w = await welt({ stand: stand({ sound: false, cards: { 1: { l: 1, d: T0 } }, lastGoal: T0 - 1, streak: 5 }) });
  ist(w.text(".streak") === "5 Tage in Folge", "vorher", w.text(".streak"));
  const karten = await bisZurSchlussuebung(w);
  ist(karten.join(" ") === "1s 2i 2w 2b" && w.T.cur.uebung, "jetzt nur noch die freiwillige Übung", karten.join(" "));
  ist(w.T.S.lastGoal === T0 && w.T.S.streak === 6, "Tag zählt schon", [w.T.S.lastGoal - T0, w.T.S.streak]);
  // Die App wird hier beendet (oder vom iPhone geschlossen) und erst am nächsten Tag wieder geöffnet
  const w2 = await welt({ start: new Date(TAG0.getTime() + TAG), stand: JSON.parse(w.W.localStorage.getItem(KEY)) });
  ist(w2.text(".streak") === "6 Tage in Folge", "nächster Tag: Serie 6", w2.text(".streak"));
  const r = await runde(w2);
  await w2.tippe('[data-act="home"]');
  ist(w2.T.S.streak === 7 && w2.text(".streak") === "7 Tage in Folge", "nach der Runde: 7", [w2.T.S.streak, w2.text(".streak"), r.join(" ")]);
});

test("Runde vor Mitternacht, Schlussübung erst danach mit X beendet: der Starttag zählt", async () => {
  const w = await welt({ start: new Date(2026, 11, 1, 23, 56), stand: stand({ sound: false, cards: { 1: { l: 1, d: T0 } }, lastGoal: T0 - 1, streak: 5 }) });
  await bisZurSchlussuebung(w);
  await w.zeit(5 * 60e3);
  ist(w.T.heute() === T0 + 1, "inzwischen nach Mitternacht");
  await w.tippe('[data-act="home"]');
  ist(w.T.S.lastGoal === T0 && w.T.S.streak === 6, "Starttag zählt", [w.T.S.lastGoal - T0, w.T.S.streak]);
  ist(w.text(".streak") === "6 Tage in Folge", "Serie oben links", w.text(".streak"));
});

test("Neuer Satz erst nach Mitternacht kennengelernt: der Tag zählt erst, wenn er gebaut ist", async () => {
  const w = await welt({ start: new Date(2026, 11, 1, 23, 58), stand: stand({ sound: false, cards: { ...alleBekannt([1, 2, 3]), 1: { l: 1, d: T0 }, 2: { l: 1, d: T0 } } }) });
  await w.tippe('[data-act="start"]');
  ist(w.T.cur.mode === "sagen", "zuerst eine Wiederholung", w.T.cur);
  await spiele(w);
  await w.zeit(3 * 60e3);
  ist(w.T.heute() === T0 + 1 && w.T.cur.id === 3 && w.T.cur.mode === "intro", "nach Mitternacht: Satz 3 neu", [w.T.heute() - T0, w.T.cur]);
  await spiele(w);
  ist(w.T.cur.mode === "sagen", "dann die zweite Wiederholung", w.T.cur);
  await spiele(w);
  ist(w.T.S.lastGoal !== T0, "Satz 3 noch nicht gebaut → zählt noch nicht", w.T.S.lastGoal - T0);
  while (w.T.ansicht === "card" && !w.T.cur.uebung) await spiele(w);
  ist(w.T.S.lastGoal === T0 && w.T.S.cards[3].l === 1, "gebaut → der Starttag zählt", [w.T.S.lastGoal - T0, w.T.S.cards[3]]);
});

test("Letzter neuer Satz nach Mitternacht kennengelernt, X vor dem Bauen: der Starttag zählt nicht", async () => {
  const w = await welt({ start: new Date(2026, 11, 1, 23, 58), stand: stand({ sound: false, cards: { ...alleBekannt([1, 2, 3]), 1: { l: 1, d: T0 }, 2: { l: 1, d: T0 } }, day: T0, lastGoal: T0 - 1, streak: 5 }) });
  await w.tippe('[data-act="start"]');
  await spiele(w);
  await w.zeit(3 * 60e3);
  await spiele(w);
  await spiele(w);
  ist(w.T.cur.id === 3 && w.T.cur.mode === "waehlen" && Object.keys(w.T.S.cards).length === 30, "Satz 3 noch nicht gebaut", w.T.cur);
  await w.tippe('[data-act="home"]');
  ist(w.T.S.lastGoal === T0 - 1 && w.text(".streak") === "", "Starttag zählt nicht", [w.T.S.lastGoal - T0, w.T.S.streak, w.text(".streak")]);
  ist(w.text(".foot .cap") === "1 neuer Satz · ca. 2 Min.", "Satz 3 bleibt heute offen", w.text(".foot .cap"));
});

test("Verpasste Tage bleiben verpasst, auch wenn nach Mitternacht ein „Wieder üben“-Satz kennengelernt wird", async () => {
  const karten = { ...alleBekannt([4, 7]), 7: { l: 2, d: T0 - 2 }, 4: { l: 0, d: T0 - 2, k: 1 } };
  const w = await welt({ start: new Date(2026, 11, 1, 23, 55), stand: stand({ sound: false, cards: karten, day: T0 - 2, lastGoal: T0 - 3, streak: 10 }) });
  await w.tippe('[data-act="start"]');
  await w.zeit(6 * 60e3);
  while (w.T.ansicht === "card" && !(w.T.S.cards[4] && !w.T.S.cards[4].k && w.T.cur.id === 4)) await spiele(w);
  await w.tippe('[data-act="home"]');
  ist(w.T.S.cards[4].l === 0 && w.T.S.cards[7].l === 3, "7 wiederholt, 4 nur kennengelernt", [w.T.S.cards[4], w.T.S.cards[7]]);
  ist(w.T.S.lastGoal === T0 - 3 && w.text(".streak") === "", "Serie bleibt unterbrochen", [w.T.S.lastGoal - T0, w.T.S.streak, w.text(".streak")]);
});

test("Serie: Tage ganz ohne Aufgabe unterbrechen sie nicht, verpasste schon", async () => {
  const karten = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, { l: 5, d: T0 + 3 }]));
  const w = await welt({ stand: stand({ cards: karten, day: T0 - 5, lastGoal: T0 - 5, streak: 7 }) });
  ist(w.T.S.streak === 12 && w.T.S.lastGoal === T0, "7 + 4 freie Tage + heute", [w.T.S.streak, w.T.S.lastGoal - T0]);
  ist(w.text(".streak") === "12 Tage in Folge", "Anzeige", w.text(".streak"));
  const w2 = await welt({ stand: stand({ cards: { ...karten, 5: { l: 2, d: T0 - 2 } }, day: T0 - 5, lastGoal: T0 - 5, streak: 7 }) });
  ist(w2.text(".streak") === "", "verpasster Satz unterbricht die Serie", w2.text(".streak"));
});

test("Hören: spielt sofort, „Verstanden“ hält die Stufe", async () => {
  const w = await welt({ stand: stand({ cards: { ...alleBekannt([3]), 3: { l: 3, d: T0 } } }) });
  w.W.Math.random = () => 0.1;
  await w.tippe('[data-act="start"]');
  ist(w.T.cur.mode === "hoeren", "Hör-Karte", w.T.cur);
  ist(w.log().some(l => l.startsWith("play audio/003.mp3")), "Ton läuft sofort", w.log());
  await w.zeit(100);
  ist(!w.T.player.muted && !w.T.player.paused, "hörbar (nach dem Entsperren nicht mehr stumm)");
  await w.tippe('[data-act="reveal"]');
  ist(w.text('[data-act="again"]') === "Noch nicht" && w.text('[data-act="good"]') === "Verstanden", "Knöpfe", [w.text('[data-act="again"]'), w.text('[data-act="good"]')]);
  await w.tippe('[data-act="good"]');
  await w.zeit(500);
  ist(w.T.S.cards[3].l === 3 && w.T.S.cards[3].d === T0 + 4, "Stufe bleibt 3, wieder in 4 Tagen", w.T.S.cards[3]);
});

test("Nach dem Tagesziel: angefangener Bonus-Satz lässt das Ziel erreicht", async () => {
  const w = await welt({ stand: stand({ sound: false }) });
  await runde(w);
  await w.tippe('[data-act="home"]');
  await w.tippe('[data-act="more"]');
  ist(w.T.cur.mode === "intro" && w.T.cur.id === 2, "Satz 2 kommt", w.T.cur);
  await spiele(w);
  await w.tippe('[data-act="home"]');
  ist(w.text(".goal") === "✓ Tagesziel erreicht", "Ziel bleibt erreicht", w.text(".goal"));
  ist(w.text(".foot .cap") === "Noch offen: 1 neuer Satz · ca. 2 Min.", "Rest freiwillig, als neuer Satz gezählt", w.text(".foot .cap"));
  ist(w.text('[data-act="start"]') === "Weiterlernen", "Knopf „Weiterlernen“", w.text('[data-act="start"]'));
});

test("Gewusst und sofort beenden: kein falsches „Geschafft“", async () => {
  const w = await welt({ stand: stand({ sound: false, cards: { ...alleBekannt([2]), 2: { l: 1, d: T0 } } }) });
  await w.tippe('[data-act="start"]');
  await w.tippe('[data-act="reveal"]');
  await w.tippe('[data-act="good"]');
  await w.zeit(100);
  w.$('[data-act="home"]').click();
  await w.zeit(1000);
  ist(w.T.ansicht === "home", "bleibt auf der Startseite", w.T.ansicht);
});

test("Wieder üben: beginnt mit Kennenlernen und verbraucht keinen neuen Satz", async () => {
  const w = await welt({ stand: stand({ sound: false, cards: alleBekannt() }) });
  await w.tippe('[data-act="list"]');
  await w.tippe('[data-act="satz"][data-id="4"]');
  await w.tippe('[data-act="relearn"]');
  ist(w.text(".toast") === "Kommt beim nächsten Lernen dran ✓", "Meldung", w.text(".toast"));
  await w.tippe('[data-act="list"]');
  await w.tippe('[data-act="home"]');
  // Heute war nichts fällig → Ziel schon erreicht; der geübte Satz ist freiwillig dazu
  ist(w.text(".foot .cap") === "Noch offen: 1 neuer Satz · ca. 2 Min.", "Startseite", w.text(".foot .cap"));
  const karten = await runde(w);
  ist(karten.join(" ") === "4i 4w 4b 4s*", "alle vier Schritte", karten.join(" "));
  ist(w.T.S.introToday === 0, "kein neuer Satz verbraucht", w.T.S.introToday);
  ist(w.T.S.cards[4].l === 1 && !w.T.S.cards[4].k, "danach normal weiter", w.T.S.cards[4]);
});

test("Vormerken: nur der erste vorgemerkte Satz „kommt als Nächstes dran“", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="list"]');
  await w.tippe('[data-act="satz"][data-id="10"]');
  await w.tippe('[data-act="prio"]');
  const meldung = () => { const t = w.$$(".toast").pop(); return t ? t.textContent : null; };
  ist(meldung() === "Kommt als nächster neuer Satz ✓", "Meldung beim ersten", meldung());
  await w.tippe('[data-act="satz"][data-id="11"]');
  await w.tippe('[data-act="prio"]');
  ist(meldung() === "Vorgemerkt ✓", "Meldung beim zweiten passt zum Status", meldung());
  ist(w.text(".foot .cap") === "Status: vorgemerkt", "Satz 11", w.text(".foot .cap"));
  await w.tippe('[data-act="satz"][data-id="10"]');
  ist(w.text(".foot .cap") === "Status: kommt als Nächstes dran", "Satz 10", w.text(".foot .cap"));
  ist(JSON.stringify(w.T.neue()) === "[10]", "heute kommt Satz 10", w.T.neue());
});

test("Sicherung einfügen: nur gültige Einträge übernehmen", async () => {
  const w = await welt({ stand: stand() });
  const sicherung = { cards: { 1: { l: 2, d: 5 }, 99: { l: 1, d: 1 }, 2: null, 3: { l: "x", d: 1 } }, prio: [5, 77], streak: "viel", hilfe: true };
  w.W.__antwort = "Hanmadi – Sicherung\n30S1:" + btoa(JSON.stringify(sicherung));
  await w.tippe('[data-act="backup"]');
  await w.tippe('[data-act="import"]');
  ist(w.log().includes("BESTÄTIGEN Sicherung mit 1 begonnenen Satz übernehmen?\nDer jetzige Lernstand wird dabei ersetzt."), "Rückfrage in der Einzahl", w.log().filter(l => l.startsWith("BEST")));
  ist(JSON.stringify(Object.keys(w.T.S.cards)) === '["1"]' && JSON.stringify(w.T.S.prio) === "[5]", "ungültige Sätze verworfen", [w.T.S.cards, w.T.S.prio]);
  ist(w.T.S.streak === 0, "kaputte Zahl verworfen", w.T.S.streak);
  ist(w.T.ansicht === "home" && !w.fehler().length, "App läuft weiter", w.fehler());
});

test("Sicherung einfügen: Werte außerhalb des Bereichs verworfen, alte „100 문장“-Sicherung erkannt", async () => {
  const w = await welt({ stand: stand() });
  const sicherung = { cards: { 1: { l: 9, d: T0 }, 2: { l: 2, d: -3 }, 3: { l: 1, d: T0 + 1, s: "ja", x: 5 }, 4: { l: 0, d: T0, k: 1 } },
    prio: [5, 5, 6], day: T0, extra: 2, introToday: -1, streak: 3, sound: false, fremd: "x" };
  w.W.__antwort = "30S1:" + btoa(JSON.stringify(sicherung));
  await w.tippe('[data-act="backup"]');
  await w.tippe('[data-act="import"]');
  const S = w.T.S;
  ist(JSON.stringify(Object.keys(S.cards)) === '["3","4"]', "Stufe 9 und negativer Tag verworfen", S.cards);
  ist(JSON.stringify(S.cards[3]) === `{"l":1,"d":${T0 + 1},"s":1}` && JSON.stringify(S.cards[4]) === `{"l":0,"d":${T0},"k":1}`, "nur bekannte Felder", [S.cards[3], S.cards[4]]);
  ist(JSON.stringify(S.prio) === "[5,6]", "doppelt Vorgemerktes nur einmal", S.prio);
  ist(S.introToday === 0 && S.extra === 2 && S.streak === 3 && S.sound === false && !("fremd" in S), "Rest übernommen, negative Zahl nicht", [S.introToday, S.extra, S.streak, S.sound]);
  w.W.__antwort = "100 문장 – Sicherung vom 1. Dezember 2026\n100S1:" + btoa(JSON.stringify({ cards: { 1: { l: 1, d: T0 } } }));
  await w.tippe('[data-act="backup"]');
  await w.tippe('[data-act="import"]');
  ist(w.log().some(l => l.startsWith("HINWEIS Diese Sicherung stammt aus der alten App")), "eigene Meldung für die alte App", w.log().filter(l => l.startsWith("HINWEIS")));
  ist(JSON.stringify(Object.keys(w.T.S.cards)) === '["3","4"]', "Lernstand bleibt", w.T.S.cards);
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("Selbst sprechen: Doppeltipp startet nur eine Aufnahme; danach Original, dann eigene Stimme", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="start"]');
  await w.zeit(4000);
  const knopf = w.$('.tool[data-act="rec"]'), name = () => w.text('.tool[data-act="rec"] .tl');
  await w.tippe(knopf);
  knopf.click();
  await w.zeit(300);
  ist(w.log().filter(l => l.startsWith("mikro an?")).length === 1, "nur eine Mikrofon-Anfrage", w.log().filter(l => l.startsWith("mikro")));
  ist(name() === "Stopp", "Knopf zeigt „Stopp“", name());
  await w.tippe(knopf);
  await w.zeit(100);
  ist(name() === "Original …", "spielt das Original", name());
  await w.zeit(1700);
  ist(name() === "Du …", "dann die eigene Aufnahme", name());
  ist(w.log().some(l => l.startsWith("play blob:")), "eigene Aufnahme läuft");
  await w.zeit(1700);
  ist(name() === "Selbst sprechen", "wieder bereit", name());
  ist(w.log().includes("mikro aus 1"), "Mikrofon wieder aus");
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("Weitertippen während der Aufnahme beendet sie ohne Vergleich", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="start"]');
  await w.zeit(4000);
  await w.tippe('.tool[data-act="rec"]');
  await w.zeit(300);
  const vorher = w.log().length;
  await w.tippe('[data-act="next"]');
  await w.zeit(4000);
  const danach = w.log().slice(vorher);
  ist(danach.includes("aufnahme stopp") && danach.includes("mikro aus 1"), "Aufnahme und Mikrofon aus", danach);
  ist(!danach.some(l => l.startsWith("play blob:")), "kein Vergleich hinterher", danach);
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("„Anhören“, während das Mikrofon noch aufgeht: keine Aufnahme nebenher", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="start"]');
  await w.zeit(4000);
  const vorher = w.log().length;
  await w.tippe('.tool[data-act="rec"]');
  w.$('.tool[data-act="play"]').click();       // sofort danach – das Mikrofon braucht noch 200 ms
  await w.W.__mikro();
  await w.zeit(400);
  const log = w.log().slice(vorher);
  ist(!log.includes("aufnahme start"), "keine Aufnahme", log);
  ist(log.includes("mikro aus 1"), "Mikrofon gleich wieder aus", log);
  ist(w.W.navigator.audioSession.type === "playback", "Ton-Sitzung wieder normal", w.W.navigator.audioSession.type);
  ist(w.text('.tool[data-act="rec"] .tl') === "Selbst sprechen", "Knopf bereit", w.text('.tool[data-act="rec"] .tl'));
  ist(log.includes("play audio/001.mp3") && !w.T.player.paused, "das Original läuft", log);
  await w.zeit(2000);
  await w.tippe('.tool[data-act="rec"]');
  await w.zeit(300);
  ist(w.text('.tool[data-act="rec"] .tl') === "Stopp", "danach klappt die Aufnahme wieder", w.text('.tool[data-act="rec"] .tl'));
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("Szene antippen, während das Mikrofon aufgeht oder aufnimmt: Aufnahme endet sofort, der Satz kommt mit der Szene", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="start"]');
  await w.zeit(4000);
  let vorher = w.log().length;
  await w.tippe('.tool[data-act="rec"]');
  w.$('[data-act="szene"]').click();          // sofort danach, das Mikrofon geht noch auf
  await w.W.__mikro();
  await w.zeit(300);
  let log = w.log().slice(vorher);
  ist(!log.includes("aufnahme start") && log.includes("mikro aus 1"), "keine Aufnahme, Mikrofon wieder aus", log);
  ist(w.W.navigator.audioSession.type === "playback" && w.text('.tool[data-act="rec"] .tl') === "Selbst sprechen", "Sitzung und Knopf bereit", [w.W.navigator.audioSession.type, w.text('.tool[data-act="rec"] .tl')]);
  await w.zeit(2000);
  ist(w.log().slice(vorher).includes("play audio/001.mp3"), "der Satz kommt, wenn Nina in der Szene spricht", w.log().slice(vorher));
  await w.zeit(3000);
  vorher = w.log().length;
  await w.tippe('.tool[data-act="rec"]');
  await w.zeit(300);
  ist(w.text('.tool[data-act="rec"] .tl') === "Stopp", "Aufnahme läuft", w.text('.tool[data-act="rec"] .tl'));
  await w.tippe('[data-act="szene"]');
  log = w.log().slice(vorher);
  ist(log.includes("aufnahme stopp") && !log.some(l => l.startsWith("play blob:")), "Szene antippen beendet die Aufnahme sofort, ohne Vergleich", log);
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("Original unterbrochen (Anruf, Sperre): kein „Du“ hinterher, Silben nicht mehr gedimmt", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="start"]');
  await w.zeit(4000);
  const knopf = w.$('.tool[data-act="rec"]');
  await w.tippe(knopf);
  await w.zeit(300);
  await w.tippe(knopf);
  await w.zeit(300);
  ist(w.text('.tool[data-act="rec"] .tl') === "Original …", "Original läuft");
  w.T.player.unterbrechen();
  await w.zeit(3000);
  ist(!w.log().some(l => l.startsWith("play blob:")), "kein „Du“", w.log().slice(-6));
  ist(w.text('.tool[data-act="rec"] .tl') === "Selbst sprechen", "Knopf wieder bereit", w.text('.tool[data-act="rec"] .tl'));
  ist(!w.$(".ko.spielt"), "Satz nicht mehr gedimmt");
});

test("Pause-Ereignis einer alten Wiedergabe beendet die neue nicht", async () => {
  const w = await welt({ stand: stand() });
  await w.tippe('[data-act="list"]');
  await w.tippe('[data-act="satz"][data-id="6"]');
  await w.zeit(1600);                          // Szene spricht gerade
  await w.tippe('[data-act="slow"]');          // „Langsam“ unterbricht die laufende Aufnahme
  await w.zeit(300);
  ist(!!w.$(".ko.spielt"), "Silben leuchten bei der neuen Wiedergabe weiter");
  await w.zeit(1500);
  ist(w.log().includes("ende audio/langsam/006.mp3"), "langsame Aufnahme läuft zu Ende", w.log().slice(-4));
});

test("Fehlende Aufnahme: Handy-Stimme springt genau einmal ein", async () => {
  const w = await welt({ stand: stand(), kaputt: ["audio/005.mp3"] });
  await w.tippe('[data-act="list"]');
  await w.tippe('[data-act="satz"][data-id="5"]');
  await w.zeit(3000);
  ist(w.log().filter(l => l.startsWith("HANDY")).length === 1, "einmal Handy-Stimme", w.log().filter(l => l.startsWith("HANDY") || l.includes("005")));
});

test("Name antippen: Sprechblase erklärt 한마디, Tippen woanders oder Esc schließt sie", async () => {
  const w = await welt({ stand: stand() });
  const offen = () => !w.$("#namensinfo").hidden;
  ist(w.text(".name") === "Hanmadi" && !offen(), "Name da, Blase zu", w.text(".name"));
  await w.tippe(".name");
  ist(offen() && w.$(".name").getAttribute("aria-expanded") === "true", "Antippen öffnet");
  ist(/한마디/.test(w.text("#namensinfo")) && /kurzen Satz/.test(w.text("#namensinfo")), "Erklärung", w.text("#namensinfo"));
  await w.tippe(".name");
  ist(!offen() && w.$(".name").getAttribute("aria-expanded") === "false", "nochmal antippen schließt");
  await w.tippe(".name");
  await w.tippe("#namensinfo .ni-text");
  ist(!offen() && w.T.ansicht === "home", "Tippen auf die Blase schließt, Startseite bleibt");
  await w.tippe(".name");
  await w.tippe(".legend");
  ist(!offen(), "Tippen daneben schließt");
  await w.tippe(".name");
  w.d.body.dispatchEvent(new w.W.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  ist(!offen(), "Esc schließt");
  await w.tippe(".name");
  await w.tippe('[data-act="start"]');
  ist(w.T.ansicht === "card", "Lernen geht trotz offener Blase sofort los", w.T.ansicht);
  ist(!w.fehler().length, "keine Fehler", w.fehler());
});

test("Ton aus: Szene antippen bleibt still", async () => {
  const w = await welt({ stand: stand({ sound: false }) });
  await w.tippe('[data-act="list"]');
  await w.tippe('[data-act="satz"][data-id="7"]');
  await w.tippe('[data-act="szene"]');
  await w.zeit(4000);
  ist(!w.log().some(l => /^play audio\/.*\.mp3$/.test(l)), "kein Ton", w.log().filter(l => l.startsWith("play")));
});

test("Tastatur: gehaltene Leertaste bewertet nichts ungesehen", async () => {
  const w = await welt({ stand: stand({ sound: false, cards: { ...alleBekannt([9]), 9: { l: 1, d: T0 } } }) });
  await w.tippe('[data-act="start"]');
  const taste = repeat => w.d.body.dispatchEvent(new w.W.KeyboardEvent("keydown", { key: " ", bubbles: true, repeat }));
  await w.zeit(400);
  taste(false);
  await w.zeit(400);
  ist(!!w.$('[data-act="good"]'), "Leertaste deckt auf");
  taste(true);
  await w.zeit(600);
  ist(w.T.ansicht === "card" && w.T.S.cards[9].l === 1, "gehaltene Taste bewertet nicht", [w.T.ansicht, w.T.S.cards[9]]);
});

test("70 Tage lernen (mit Fehlern): jede Runde endet, nach 30 Tagen alle Sätze begonnen", async () => {
  const w = await welt({ stand: stand({ sound: false }), zufall: 4242 });
  let s = 987654;
  const zufall = () => (s = (s * 48271) % 2147483647) / 2147483647;
  let karten = 0, laengste = 0, ziele = 0;
  for (let tag = 1; tag <= 70; tag++) {
    w.T.startseite();
    if (w.$('[data-act="start"]')) {
      const r = await runde(w, () => (zufall() < 0.85 ? "richtig" : "falsch"));
      karten += r.length;
      laengste = Math.max(laengste, r.length);
      await w.tippe('[data-act="home"]');
    }
    if (w.T.S.lastGoal === w.tag()) ziele++;
    if (tag === 30) ist(Object.keys(w.T.S.cards).length === 30, "nach 30 Tagen alle 30 Sätze begonnen", Object.keys(w.T.S.cards).length);
    if (tag < 70) await w.zeit(TAG);
  }
  ist(ziele === 70 && w.T.S.streak === 70, "jeden Tag Ziel erreicht, Serie 70", [ziele, w.T.S.streak]);
  ist(laengste <= 30, "keine Runde ufert aus", laengste);
  ist(karten / 70 < 12, "im Schnitt unter 12 Karten am Tag", Math.round(karten / 70 * 10) / 10);
  const gelernt = Object.values(w.T.S.cards).filter(c => c.l >= w.T.SITZT_AB).length;
  ist(gelernt >= 25, "die meisten Sätze gelernt", gelernt);
  ist(!w.fehler().length, "keine Fehler", w.fehler().slice(0, 3));
});

// ---------- Ablauf ----------
const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
(async () => {
  const liste = document.getElementById("liste"), ergebnisse = [];
  for (const f of faelle) {
    aktuell = { name: f.name, checks: 0, fails: [] };
    const li = document.createElement("li");
    li.textContent = f.name + " …";
    liste.appendChild(li);
    try { await f.fn(); } catch (e) { aktuell.fails.push("Abbruch: " + e.message); }
    document.getElementById("rahmen").innerHTML = "";
    ergebnisse.push(aktuell);
    li.className = aktuell.fails.length ? "nein" : "ok";
    li.innerHTML = `${aktuell.fails.length ? "✗" : "✓"} ${esc(f.name)} <small>(${aktuell.checks} Prüfungen)</small>`
      + aktuell.fails.map(x => `<br><small>– ${esc(x)}</small>`).join("");
  }
  const schlecht = ergebnisse.filter(e => e.fails.length).length;
  document.getElementById("stand").textContent = schlecht ? `${schlecht} von ${ergebnisse.length} Tests fehlgeschlagen` : `Alle ${ergebnisse.length} Tests bestanden`;
  document.getElementById("ergebnis").textContent = btoa(unescape(encodeURIComponent(JSON.stringify(ergebnisse))));
  document.title = "fertig";
})();
