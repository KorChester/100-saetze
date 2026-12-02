// Animierte Mini-Geschichten, eine pro Satz (Nummer = Position in saetze.js).
// Jede Szene: <svg class="szene" viewBox="0 0 200 120" fill="none" stroke="currentColor" stroke-width="2.5"
//   stroke-linecap="round" stroke-linejoin="round">…</svg>
// Ablauf: Klasse .story spielt die Geschichte einmal ab (STORY[id].dauer ms), danach kommt .lebt dazu (ruhige Endlos-Bewegung).
// Ohne .story steht jede Szene im Endbild der Geschichte (Vorschaubild, reduzierte Bewegung).
// Nina (Schleife am Ohr) spricht immer; ihre Sprechblase erscheint bei STORY[id].spricht ms – dann startet der Ton.
// Klassen: a = Akzent-Linie, f = Tinte gefüllt, fa = Akzent gefüllt, m = gedämpft, d = dünn.
// x-… = Geschichte (einmal), l-… = Endlos-Bewegung; beide sitzen immer auf eigenen <g>-Hüllen.
const BILDER = (() => {
  const r = n => Math.round(n * 10) / 10 || 0;

  // Verschiebt, skaliert und spiegelt ein SVG-Stück (Pfade nur mit M/L/Q/C/Z). Die Linienstärke bleibt gleich.
  const T = (s, dx = 0, dy = 0, k = 1, spiegel = false) => {
    const X = v => r((spiegel ? -v : v) * k + dx), Y = v => r(v * k + dy), S = v => r(v * k);
    return s
      .replace(/ d="([^"]*)"/g, (_, d) => ` d="${d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, a, b) => X(+a) + " " + Y(+b))}"`)
      .replace(/ (cx|x1|x2)="([^"]*)"/g, (_, a, v) => ` ${a}="${X(+v)}"`)
      .replace(/ (cy|y1|y2)="([^"]*)"/g, (_, a, v) => ` ${a}="${Y(+v)}"`)
      .replace(/ (r|rx|ry)="([^"]*)"/g, (_, a, v) => ` ${a}="${S(+v)}"`);
  };
  const p = (d, c) => `<path${c ? ` class="${c}"` : ""} d="${d}"/>`;
  const kreis = (x, y, rad, c) => `<circle${c ? ` class="${c}"` : ""} cx="${r(x)}" cy="${r(y)}" r="${r(rad)}"/>`;
  const oval = (x, y, rx, ry, c) => `<ellipse${c ? ` class="${c}"` : ""} cx="${r(x)}" cy="${r(y)}" rx="${r(rx)}" ry="${r(ry)}"/>`;

  // Hüllen für Bewegung. spec: "l-klasse" oder { k: "x-klasse", t: Verzögerung s, d: Dauer s, dx, dy, dx2 (px), r (Grad), s (±1), sy,
  //   aus: true (im Endbild unsichtbar), fr: feste Drehung in Grad (eigene Hülle ohne Animation), ox/oy: eigener Drehpunkt }
  const W = (specs, ox, oy, inhalt) => {
    if (!specs) return inhalt;
    if (!Array.isArray(specs)) specs = [specs];
    return specs.reduceRight((acc, s) => {
      if (!s) return acc;
      if (typeof s === "string") s = { k: s };
      const x = s.ox != null ? s.ox : ox, y = s.oy != null ? s.oy : oy;
      if (s.fr != null) acc = `<g transform="rotate(${s.fr} ${r(x)} ${r(y)})">${acc}</g>`;
      if (!s.k) return acc;
      const st = [`transform-origin:${r(x)}px ${r(y)}px`];
      for (const [n, e] of [["t", "s"], ["d", "s"], ["dx", "px"], ["dy", "px"], ["dx2", "px"], ["r", "deg"], ["s", ""], ["sy", ""]])
        if (s[n] != null) st.push(`--${n}:${s[n]}${e}`);
      if (s.aus) st.push("opacity:0");
      return `<g class="${s.k}" style="${st.join(";")}">${acc}</g>`;
    }, inhalt);
  };
  // weiche Linie durch Punkte
  const glatt = pts => {
    let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[i + 1];
      d += ` Q${r(x)} ${r(y)} ${r((x + nx) / 2)} ${r((y + ny) / 2)}`;
    }
    const l = pts[pts.length - 1];
    return d + ` L${r(l[0])} ${r(l[1])}`;
  };

  // ---------- Katzen (Kopf-Ursprung = Mitte zwischen den Augen, Maße bei Größe 1) ----------
  const KS = .72;   // Standardgröße; Ältere .8
  const KOPF = "M-17 -1 L-16 -22 L-6 -13 Q0 -14.5 6 -13 L16 -22 L17 -1 Q20 8 13 14 Q7 17.5 0 17.5 Q-7 17.5 -13 14 Q-20 8 -17 -1 Z";
  const KOPF_FLACH = "M-17.5 0 L-26 -4.5 L-10 -12.5 Q0 -17.5 10 -12.5 L26 -4.5 L17.5 0 Q20 8 13 14 Q7 17.5 0 17.5 Q-7 17.5 -13 14 Q-20 8 -17.5 0 Z";
  const SCHLEIFE = p("M11.5 -16.5 L5.5 -20.5 L5.5 -12.5 Z M11.5 -16.5 L17.5 -20.5 L17.5 -12.5 Z", "a");
  const DUTT = kreis(0, -18.8, 4.6);
  const BRILLE = kreis(-7, 2, 4.8, "d") + kreis(7, 2, 4.8, "d") + p("M-2.2 2 L2.2 2", "d");
  const SCHUERZE = p("M-10 26 L10 26 L12 46 Q12 48.5 9.5 48.5 L-9.5 48.5 Q-12 48.5 -12 46 Z") + p("M-7 26 L-5 17") + p("M7 26 L5 17");
  const ARME = {
    wink: "M12.5 15 Q22 12 25 3 Q26 -3 31 -3 Q36 -3 36 3 Q35 20 23 30",
    hoch: "M12.5 15 Q19 10 21 -16 Q21.5 -25 27 -25 Q32.5 -25 32.5 -16 Q32 14 23 30",
    vor: "M12.5 15 Q20 17 30 17 Q36 17 36 21.5 Q36 26 30 26 Q25 26 23 30",
    ohr: "M12.5 15 Q18.5 13 19.5 2 Q20 -4 24.5 -4 Q29 -4 29 2 Q28.5 20 23 30",
    zuck: "M12.5 15 Q21 15 26 7 Q28 3.5 31.5 4.5 Q35 6 33.5 10 Q30 21 23 30",
    kneif: "M12.5 15 Q20.5 13.5 25.5 8.3 Q28.5 5.2 32.5 4.6 M23 30 Q28.3 22.5 29.6 15.8 Q30.4 12.6 33.6 12.4",   // „ein bisschen“: Finger kommen als armRx dazu (17)
    reich: "M12.5 15 Q21 25 33 28 L42 28 Q48 28 48 32.5 Q48 37 42 37 Q29 37 23 30",   // reicht etwas weit hin, Pfote oben flach (3)
    abwink: "M12.5 15 Q20 19.5 23.5 18.5 Q23.5 10.5 31.5 10.5 Q39.5 10.5 39.5 18.5 Q39.5 30 23 30",   // winkt freundlich ab, Pfote auf Brusthöhe (4)
    ruf: "M12.5 15 Q20.9 10.3 26.5 -15.1 Q28.3 -24 33.7 -23.2 Q39.2 -22.4 37.9 -13.5 Q33.3 16.1 23 30",   // ruft: wie „hoch“, etwas weiter außen (9)
    ratlos: "M12.5 15 Q20 15.5 24 10.5 Q26 7.5 29.5 8.5 Q33 10 31.5 13.5 Q28.5 23 23 30",   // bescheidenes Schulterzucken (10)
    zeig: "M12.5 15 Q20.7 15.6 28.5 11.1 Q32.4 8.85 34.65 12.75 Q36.9 16.65 33 18.9 Q27.8 21.9 23 30",   // zeigt schräg nach oben (12)
    gib: "M12.5 15 Q26.4 18.5 39.2 20.6 Q44.6 21.4 43.9 25.9 Q43.2 30.3 37.8 29.4 Q28.9 28 23 30",   // reicht die Pfote zum Händedruck (15)
    gibhinten: "M12.5 15 Q25.3 21.1 36.5 24.8 M43.5 29.3 Q43.6 30.4 43.3 31.6 Q41.9 35.9 36.7 34.3 Q28.1 31.7 23 30",   // dieselbe Pfote hinter Ninas Pfote (15)
    bremse: "M12.5 15 Q26.5 14.5 31.2 26.6 M28.4 32.6 Q25.8 30.4 23 30",   // Pfote flach nach vorn: langsam! (22)
    ruehr: "M12.5 15 Q22 10 28 0 Q30.5 -4.5 34.5 -3.8 Q38.5 -2.5 37.2 1.8 Q33 16 23 30",   // rührt im Topf (26)
    trag: "M12.5 15 Q20 19.8 30 19.8 Q36 19.8 36 24.3 Q36 28.8 30 28.8 Q25.5 28.8 23 30",   // trägt etwas vor dem Bauch (26)
    vorSchlank: "M11.5 15.2 Q20 17 30 17 Q36 17 36 21.5 Q36 26 30 26 Q23.5 26 17.4 31",   // wie „vor“, für schlanke Figuren (28)
  };
  const BAUCH = "M23.5 31 Q14 36 7 37 Q2 38 2 41.5 Q2 45 7 44.5 Q15 43.5 24.8 40";       // Pfote auf dem Bauch
  const BAUCH_RUND = "M33.5 31 Q20 36 10 37 Q4 38 4 42 Q4 46 10 45 Q22 44 34.5 43";
  const BRUST = "M20.6 24 Q14 23 7 25 Q2 26.5 3 30 Q4 33 9 32 Q16 31 24.3 33";             // Pfote auf der Brust: „ich“
  const PFOTEN = "M-9 31 Q-4 26 -1 22 Q0 20.5 1 22 Q4 26 9 31";                           // Pfoten aneinander
  const SCHWANZ = { sitz: "M23 48.5 Q38 50 38 38 Q38 28 30 28", rund: "M30 53 Q44 54 43 42 Q42 33 35 33", schlank: "M16 48.5 Q31 50 31 38 Q31 28 23 28" };
  const UNTEN = { sitz: 54, rund: 59, schlank: 54 };

  const gesicht = (a = "punkt", m = "w", bx = 0, by = 0) => {
    const Y = 2 + by;
    const auge = c => ({
      punkt: kreis(c, Y, 2.5, "f"),
      froh: p(`M${r(c - 3.6)} ${r(Y + 1.5)} Q${r(c)} ${r(Y - 3.6)} ${r(c + 3.6)} ${r(Y + 1.5)}`),
      zu: p(`M${r(c - 3.6)} ${r(Y - .5)} Q${r(c)} ${r(Y + 3.6)} ${r(c + 3.6)} ${r(Y - .5)}`),
      gross: kreis(c, Y - .5, 4.6, "d") + kreis(c, Y, 2.2, "f"),
    })[a];
    const mund = {
      w: p("M-3.6 8.6 Q-1.8 11.2 0 8.6 Q1.8 11.2 3.6 8.6", "d"),
      lachen: p("M-4 8.2 Q0 14.5 4 8.2 Z", "d"),
      o: oval(0, 10.2, 2.2, 2.8, "d"),
      flach: p("M-3.2 10.4 Q0 8.9 3.2 10.4", "d"),
      wellig: p("M-4.2 9.8 Q-2.1 8.2 0 9.8 Q2.1 11.4 4.2 9.8", "d"),
      lecker: p("M-4.6 8.4 Q0 12.6 4.6 8.4", "d") + p("M1.4 10.3 Q1.2 15.6 4.7 15.3 Q8 15 5.8 9.4", "d"),
    }[m];
    return auge(-7 + bx) + auge(7 + bx) + mund;
  };

  // Gesichter, die sich im Lauf der Geschichte ändern: o.vorher = [{a, m, bx, by, bis: s}, …] (zeitlich geordnet)
  const gesichter = o => {
    const v = o.vorher || [];
    if (!v.length) return gesicht(o.a, o.m, o.bx, o.by);
    let s = "", von = null;
    v.forEach(g => {
      const inhalt = gesicht(g.a || o.a, g.m || o.m, g.bx != null ? g.bx : o.bx, g.by != null ? g.by : o.by);
      s += von == null ? W({ k: "x-ab", t: g.bis, d: .2, aus: true }, 0, 0, inhalt)
        : W({ k: "x-zwischen", t: von, d: r(g.bis - von), aus: true }, 0, 0, inhalt);
      von = g.bis;
    });
    return s + W({ k: "x-auf", t: von, d: .2 }, 0, 0, gesicht(o.a, o.m, o.bx, o.by));
  };

  // Eine sitzende/stehende Katze. o: x, y (Kopf), k, a, m, bx, by, form, koerper (sitz|rund|schlank|tisch|keiner), tisch (y),
  // armR/armL (Name), armRx/armLx (Zusatz an der Pfote, in Koordinaten des rechten Arms), ueber (Pfad auf dem Körper), kk (Körperklasse),
  // schwanz (r|l), nina, dutt, brille, schuerze, kopfX (Zusatz am Kopf), vorher, w: {ganz, kopf, armR, armL, ueber, schwanz}
  const katze = o => {
    const k = o.k || KS, x = o.x, y = o.y, w = o.w || {}, typ = o.koerper || "sitz";
    const t = s => T(s, x, y, k);
    let leib = "";
    if (typ === "tisch") {
      const tl = r((o.tisch - y) / k);
      leib = t(p(o.armL ? `M-23 30 L-24.5 ${tl}` : `M-12 15 Q-23 21 -24.5 ${tl}`) + p(o.armR ? `M23 30 L24.5 ${tl}` : `M12 15 Q23 21 24.5 ${tl}`));
    } else if (typ === "sitz") {
      leib = t(p((o.armL ? "M-23 30 Q-25.5 36 -25 44" : "M-12 15 Q-26 26 -25 44") + " Q-24 54 0 54 Q24 54 25 44" + (o.armR ? " Q25.5 36 23 30" : " Q26 26 12 15"), o.kk));
    } else if (typ === "rund") leib = t(p("M-12 15 Q-35 24 -34 45 Q-32 59 0 59 Q32 59 34 45 Q35 24 12 15", o.kk));
    else if (typ === "schlank") leib = t(p("M-11 15 Q-19 26 -18 44 Q-17 54 0 54 Q17 54 18 44 Q19 26 11 15", o.kk));
    const ub = (UNTEN[typ] || 0) * k;
    if (o.schuerze && typ !== "tisch") leib += t(SCHUERZE);
    if (o.schwanz && SCHWANZ[typ]) {
      const sp = o.schwanz === "l";
      leib += W(w.schwanz, x + (sp ? -26 : 26) * k, y + 48 * k, T(p(SCHWANZ[typ]), x, y, k, sp));
    }
    if (o.ueber) leib += W(w.ueber, x + 22 * k, y + 30 * k, t(o.ueber.startsWith("<") ? o.ueber : p(o.ueber, o.ueberK)));
    // Arm, der erst im Lauf der Geschichte hochkommt (o.armRvon / o.armLvon = Sekunde): bis dahin liegt er am Körper an
    const arm = (n, extra, sp, spec, von) => {
      const ox = x + (sp ? -22 : 22) * k, oy = y + 27 * k;
      let a = W(spec, ox, oy, T(p(ARME[n], o.armK) + (extra || ""), x, y, k, sp));
      if (von == null) return a;
      return W({ k: "x-auf", t: von, d: .12 }, ox, oy, a) + W({ k: "x-ab", t: von, d: .12, aus: true }, ox, oy, T(p("M23 30 Q21.5 20.5 12 15"), x, y, k, sp));
    };
    const arme = (o.armR ? arm(o.armR, o.armRx, false, w.armR, o.armRvon) : "") + (o.armL ? arm(o.armL, o.armLx, true, w.armL, o.armLvon) : "");
    const kopf = W(w.kopf, x, y + 15 * k, t(p(o.form || KOPF) + gesichter(o) + (o.brille ? BRILLE : "") + (o.dutt ? DUTT : "") + (o.kopfX || ""))
      + (o.nina ? t(SCHLEIFE) : ""));
    return W(w.ganz, x, typ === "tisch" ? o.tisch : y + ub, leib + arme + kopf);
  };

  // Laufende Katze von der Seite, Kopf vorn rechts. Füße bei y + 38k. o.lauf = [Start s, Dauer s] für die Beine.
  const gehkatze = o => {
    const k = o.k || KS, x = o.x, y = o.y, w = o.w || {}, t = s => T(s, x, y, k);
    const bein = (bx, by, s) => W(o.lauf ? { k: "x-beine", t: o.lauf[0], d: o.lauf[1], s } : null, x + bx * k, y + by * k, t(p(`M${bx} ${by} L${bx} 38`)));
    return W(w.ganz, x, y + 38 * k,
      t(p("M-18.5 4 Q-29 1 -38 6 Q-45 10 -44 19 Q-43 27 -36 27 L-16 27 Q-9 27 -9.5 16.5"))
      + bein(-15, 26, 1) + bein(-21, 27, -1) + bein(-33, 27, 1) + bein(-39, 26, -1)
      + W(w.schwanz, x - 43 * k, y + 14 * k, t(p("M-43 14 Q-54 11 -53 0 Q-52.5 -5.5 -47.5 -5.5")))
      + W(w.kopf, x, y + 15 * k, t(p(KOPF) + gesichter(o)) + (o.nina ? t(SCHLEIFE) : "")));
  };

  // ---------- Sprechblasen ----------
  const blasePfad = (cx, cy, bw, bh, tx, ty) => {
    const l = cx - bw / 2, re = cx + bw / 2, o = cy - bh / 2, u = cy + bh / 2, q = 6;
    let b1, b2;
    if (tx <= cx) { b1 = Math.min(Math.max(tx + 1, l + q), re - q - 7); b2 = b1 + 7; }
    else { b2 = Math.max(Math.min(tx - 1, re - q), l + q + 7); b1 = b2 - 7; }
    return `M${r(l + q)} ${r(o)} L${r(re - q)} ${r(o)} Q${r(re)} ${r(o)} ${r(re)} ${r(o + q)} L${r(re)} ${r(u - q)} Q${r(re)} ${r(u)} ${r(re - q)} ${r(u)} `
      + `L${r(b2)} ${r(u)} L${r(tx)} ${r(ty)} L${r(b1)} ${r(u)} L${r(l + q)} ${r(u)} Q${r(l)} ${r(u)} ${r(l)} ${r(u - q)} L${r(l)} ${r(o + q)} Q${r(l)} ${r(o)} ${r(l + q)} ${r(o)} Z`;
  };
  // Blase mit Zeichen; erscheint (Pop vom Zipfel aus) bei t Sekunden
  const blase = (cx, cy, tx, ty, inhalt, t, bw = 30, bh = 21) =>
    W(t != null ? { k: "x-pop", t, d: .5 } : null, tx, ty, p(blasePfad(cx, cy, bw, bh, tx, ty)) + (inhalt || ""));
  // Ninas Blase über ihrem Kopf (x, y = Kopf-Ursprung bei Größe .72)
  const nblase = (x, y, zeichenFn, t, o = {}) => {
    const cx = x + (o.dx != null ? o.dx : -8), cy = y - 38 + (o.dy || 0), tx = o.tx != null ? o.tx : x - 1, ty = o.ty != null ? o.ty : y - 21;
    return blase(cx, cy, tx, ty, zeichenFn ? zeichenFn(cx, cy) : "", t);
  };

  // ---------- kleine Zeichen ----------
  const FRAGE = "M-5 -7 Q-5 -13 0 -13 Q5.5 -13 5.5 -8 Q5.5 -4.5 1.5 -2.5 Q0 -1.5 0 1.5";
  const frage = (x, y, k = 1, c = "a") => T(p(FRAGE, c) + kreis(0, 7, 1.9, c.includes("a") ? "fa" : "f"), x, y, k);
  const ausruf = (x, y, k = 1, c = "a") => T(p("M0 -13 L0 1", c) + kreis(0, 7, 1.9, c.includes("a") ? "fa" : "f"), x, y, k);
  const HERZ = "M0 8 C-6 3 -11 -1 -11 -5.5 C-11 -9 -8 -11 -5.5 -11 C-3 -11 -1 -9.5 0 -7 C1 -9.5 3 -11 5.5 -11 C8 -11 11 -9 11 -5.5 C11 -1 6 3 0 8 Z";
  const herz = (x, y, k = 1, c = "a") => T(p(HERZ, c), x, y, k);
  const STERN = "M0 -6 Q0 0 6 0 Q0 0 0 6 Q0 0 -6 0 Q0 0 0 -6 Z";
  const stern = (x, y, k = 1, c = "") => T(p(STERN, c), x, y, k);
  const GA = "M-12 -8 L-2 -8 Q-2.5 2 -11 8 M6 -12 L6 10 M6 -1 L11.5 -1";
  const SCHALE = "M-21 0 L21 0 Q21 19 0 19 Q-21 19 -21 0 Z";
  const FUSS = "M-7.5 18.5 L-8.5 23 L8.5 23 L7.5 18.5";
  const REIS = "M-18 0 Q-18 -8 -11 -9.5 Q-7 -15 0 -14 Q7 -15 11 -9.5 Q18 -8 18 0";
  const schale_leer = (rx = 28) => oval(0, 0, rx, rx * .22) + p(`M${-rx} 0 Q${r(-rx * .96)} ${r(rx * .95)} 0 ${r(rx * .95)} Q${r(rx * .96)} ${r(rx * .95)} ${rx} 0`)
    + p(`M${r(-rx * .36)} ${r(rx * .92)} L${r(-rx * .4)} ${r(rx * 1.1)} L${r(rx * .4)} ${r(rx * 1.1)} L${r(rx * .36)} ${r(rx * .92)}`);
  const volle_schale = (x, y, k) => T(p(SCHALE) + p(FUSS) + p(REIS), x, y, k);    // y = Rand
  const spirale = (cx, cy, R, c) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, w = u * 2.1 * 2 * Math.PI + 2.6, rad = R * (.12 + .88 * u); pts.push([cx + rad * Math.cos(w), cy + rad * Math.sin(w)]); }
    return p(glatt(pts), c);
  };
  const bogenpfeil = (cx, cy, R, c) => {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const w = (-110 - i * 14.5) * Math.PI / 180; pts.push([cx + R * Math.cos(w), cy + R * Math.sin(w)]); }
    const e = pts[pts.length - 1], w = -400 * Math.PI / 180, tx = Math.sin(w), ty = -Math.cos(w), L = R * .6;
    const sp = dw => { const co = Math.cos(dw), si = Math.sin(dw); return [e[0] + L * (-tx * co + ty * si), e[1] + L * (-tx * si - ty * co)]; };
    const [a1, a2] = [sp(.6), sp(-.6)];
    return p(glatt(pts), c) + p(`M${r(a1[0])} ${r(a1[1])} L${r(e[0])} ${r(e[1])} L${r(a2[0])} ${r(a2[1])}`, c);
  };
  const ZEICHEN = {
    herz: (x, y, c = "a") => herz(x, y + 1.5, .55, c),
    frage: (x, y, c = "a") => frage(x, y + 1.3, .62, c),
    ausruf: (x, y, c = "a") => ausruf(x, y + 1.3, .62, c),
    fragaus: (x, y, c = "a") => ausruf(x - 4.5, y + 1.3, .58, c) + frage(x + 3.5, y + 1.3, .58, c),
    haken: (x, y, c = "a") => T(p("M-6.5 0.5 L-2 5 L6.5 -5", c), x, y),
    ga: (x, y, c = "a") => T(p(GA, c), x - .5, y + .5, .55),
    won: (x, y, c = "") => T(p("M-8 -10 L-4 9 L0 -3 L4 9 L8 -10", c) + p("M-10.5 -2.5 L10.5 -2.5", c) + p("M-10.5 3 L10.5 3", c), x, y, .45),
    welle: (x, y, c = "a") => T(p("M-9 0 Q-6.75 -4 -4.5 0 Q-2.25 4 0 0 Q2.25 -4 4.5 0 Q6.75 4 9 0", c), x, y),
    stern: (x, y, c = "") => stern(x, y, 1.05, c),
    pfeil: (x, y, c = "") => T(p("M-8 0 L7 0 M2.5 -4.5 L7 0 L2.5 4.5", c), x, y),
    krapfen: (x, y, c = "") => kreis(x, y, 5.5, c) + kreis(x, y, 1.6, c),
    schale: (x, y, c = "") => T(p(SCHALE, c) + p(REIS, c), x, y + 1.5, .36),
    globus: (x, y) => T(kreis(0, 0, 7, "d") + oval(0, 0, 3, 7, "d") + p("M-7 0 L7 0", "d"), x, y)
      + W({ k: "x-steig", t: 1.95, d: .45, dy: -7 }, x - 1.5, y, T(p("M0 0 Q-3.4 -4 -3.4 -6.3 Q-3.4 -9.8 0 -9.8 Q3.4 -9.8 3.4 -6.3 Q3.4 -4 0 0 Z", "fa"), x - 1.5, y - .5)),
    replay: (x, y) => W({ k: "x-dreh360", t: 2, d: .9 }, x, y, bogenpfeil(x, y, 5.8, "a")),
    schnecke: (x, y) => W("l-kriech", x, y, spirale(x - 2, y - 1, 5.6, "a")
      + p(`M${r(x - 9)} ${r(y + 5.5)} L${r(x + 6)} ${r(y + 5.5)} Q${r(x + 9.5)} ${r(y + 5.5)} ${r(x + 9.5)} ${r(y + 1.5)} L${r(x + 9.5)} ${r(y - 2)}`, "d")
      + p(`M${r(x + 8.5)} ${r(y - 2)} L${r(x + 7)} ${r(y - 6)} M${r(x + 10.5)} ${r(y - 2)} L${r(x + 12)} ${r(y - 6)}`, "d")),
    birne: (x, y) => T(p("M-3.5 4.5 Q-3.5 3 -5 1.5 Q-7 -.5 -7 -3 Q-7 -9 0 -9 Q7 -9 7 -3 Q7 -.5 5 1.5 Q3.5 3 3.5 4.5 Z", "d") + p("M-2.5 7 L2.5 7", "d"), x, y + 1)
      + W([{ k: "x-pop", t: 1.95, d: .45 }, "l-leucht"], x, y - 2, T(p("M0 -12 L0 -14.5 M8 -8 L10 -10 M-8 -8 L-10 -10 M10 -1.5 L12.5 -1.5 M-10 -1.5 L-12.5 -1.5", "a"), x, y + 1)),
    kreuz: (x, y, c = "a") => T(p("M-4.5 -4.5 L4.5 4.5 M4.5 -4.5 L-4.5 4.5", c), x, y),   // weiches ✗, Gegenstück zum Haken (4)
    freu: (x, y, c = "a") => [-1, 1].map(s => p(`M${r(x + s * 2.3)} ${r(y + 2.7)} L${r(x + s * 5.1)} ${r(y - 2.7)} L${r(x + s * 7.9)} ${r(y + 2.7)}`, c)).join(""),   // „^^“, das koreanische Lächeln (15)
  };
  const Z = n => (x, y) => ZEICHEN[n](x, y);

  // ---------- Kulissen ----------
  const BODEN = 106;
  const tisch = (x1, x2, ty) => p(`M${x1} ${ty} L${x2} ${ty}`) + p(`M${x1 + 5} ${ty} L${x1 + 5} ${BODEN}`) + p(`M${x2 - 5} ${ty} L${x2 - 5} ${BODEN}`);
  const theke = (x1, x2, ty) => p(`M${x1} ${BODEN} L${x1} ${ty} L${x2} ${ty} L${x2} ${BODEN}`);
  const tuer = (x, y, bw, bh) => p(`M${x} ${y + bh} L${x} ${y + 3} Q${x} ${y} ${x + 3} ${y} L${x + bw - 3} ${y} Q${x + bw} ${y} ${x + bw} ${y + 3} L${x + bw} ${y + bh}`) + kreis(x + bw - 5, y + bh * .55, 1.8, "f");
  const tuerrahmen = (x1, x2, y) => p(`M${x1} ${BODEN} L${x1} ${y + 4} Q${x1} ${y} ${x1 + 4} ${y} L${x2 - 4} ${y} Q${x2} ${y} ${x2} ${y + 4} L${x2} ${BODEN}`);
  const markise = (x1, x2, y, n = 4) => {
    const b = (x2 - x1) / n; let d = `M${x1} ${y}`;
    for (let i = 0; i < n; i++) d += ` Q${r(x1 + b * (i + .5))} ${y + 9} ${r(x1 + b * (i + 1))} ${y}`;
    return p(`M${x1} ${y} L${x2} ${y}`) + p(d) + p(`M${x1 + 4} ${y} L${x1 + 4} ${BODEN}`) + p(`M${x2 - 4} ${y} L${x2 - 4} ${BODEN}`);
  };
  const tasse = (x, y) => p(`M${x - 5} ${y - 9} L${x + 5} ${y - 9} L${x + 4} ${y} L${x - 4} ${y} Z`);   // y = Boden der Tasse
  const dampf = (x, y, c = "d", t = 0, v = 0) => W([{ k: "x-auf", t, d: .6 }, `l-dampf v${v}`], x, y, p(`M${x} ${y} Q${x - 3} ${y - 4.5} ${x} ${y - 9} Q${x + 3} ${y - 13.5} ${x} ${y - 18}`, c));
  const lauf = (t, d, dx, dy = 0) => [{ k: "x-rein", t, d, dx, dy }, { k: "x-lauf", t, d }];

  const S = {};

  // 1 안녕하세요 – draußen an einem sonnigen Tag kommt die ältere Nachbarin vorbei; Nina verbeugt sich (꾸벅) und grüßt, die Nachbarin nickt zurück
  S[1] = (() => {
    const nx = 60, ny = 67, ex = 138, ey = 63, sx = 175, sy = 23;
    // Sonne: Akzent-Kreis mit 8 kurzen Strahlen, die im Ruhezustand sanft leuchten (Gegenstück zum Mond in 30)
    const strahlen = Array.from({ length: 8 }, (_, i) => {
      const w = i * Math.PI / 4, c = Math.cos(w), s = Math.sin(w);
      return `M${r(sx + 10 * c)} ${r(sy + 10 * s)} L${r(sx + 13 * c)} ${r(sy + 13 * s)}`;
    }).join(" ");
    // Verbeugung ohne sich kreuzende Linien: Nina neigt sich als Ganzes zur Nachbarin und duckt sich,
    // der Kopf kippt mit und wird gestaucht (von vorn gesehen nach vorn gesenkt); Augen zu, Blick nach unten
    const verbeug = { t: 1.15, d: 1.3 };
    return kreis(sx, sy, 6.5, "a") + W("l-leucht", sx, sy, p(strahlen, "a"))
      + katze({ x: ex, y: ey, k: .8, dutt: true, a: "froh", bx: -2, vorher: [{ a: "punkt", bis: 2.6 }], schwanz: "r",
        w: { ganz: lauf(0, 1.1, 30), kopf: { k: "x-nick", t: 2.6, d: .9 } } })
      + katze({ x: nx, y: ny, nina: true, a: "froh", m: "lachen", bx: 2, schwanz: "l",
        vorher: [{ a: "punkt", m: "w", bis: .7 }, { a: "froh", m: "lachen", bis: 1.15 }, { a: "zu", m: "w", by: 2, bis: 2.35 }],
        w: { ganz: [{ k: "x-hin", ...verbeug, r: 7 }, { k: "x-beug", ...verbeug, sy: .86 }],
          kopf: [{ k: "x-hin", ...verbeug, r: 6 }, { k: "x-beug", ...verbeug, sy: .72 }] } })
      + nblase(nx, ny, null, 1.4);
  })();

  // 2 감사합니다 – im Laden reicht die Verkäuferin ein Geschenk über die Theke; Nina nimmt es mit beiden Pfoten und verbeugt sich
  S[2] = (() => {
    const nx = 70, ny = 67, sx = 128, sy = 60, top = 82, k = KS, s = .85;
    // Geschenk, Mitte der Schachtel bei 0 0; Band und Schleife in Akzentfarbe
    const GESCHENK = p("M-9 -6.5 L9 -6.5 L9 6.5 L-9 6.5 Z") + p("M0 -6.5 L0 6.5", "a")
      + p("M0 -6.5 Q-5 -12.5 -6.5 -9.5 Q-7.5 -6.5 0 -6.5 Q7.5 -6.5 6.5 -9.5 Q5 -12.5 0 -6.5", "a");
    // Ninas Pfoten: von beiden Seiten vor die Brust, das Geschenk liegt dazwischen
    const HALTEN = "M23 29 Q16 29.5 11.5 31.5 Q7 33.5 7.5 36.5 Q8 39 12 38.5 Q18 38 24.8 39.5"
      + " M-23 29 Q-16 29.5 -11.5 31.5 Q-7 33.5 -7.5 36.5 Q-8 39 -12 38.5 Q-18 38 -24.8 39.5";
    const gx = nx, gy = ny + 31.5 * k;                       // Schachtel-Mitte vor Ninas Brust
    const hx = sx - 32 * k, hy = sy + (17 - 6.5 * s) * k;    // Schachtel-Mitte auf der Pfote der Verkäuferin
    // Ladenregal an der Wand: Flasche, Glas mit Deckel, Dose; darunter Schachteln
    const REGAL = p("M152 42 L190 42") + p("M152 63 L190 63")
      + p("M157 42 L157 35 Q157 32.5 159 31.5 L159 28 L162 28 L162 31.5 Q164 32.5 164 35 L164 42", "d")
      + p("M168.5 42 L168.5 34 L177.5 34 L177.5 42", "d") + p("M167.5 34 L178.5 34 M169.5 34 L169.5 31.5 L176.5 31.5 L176.5 34", "d")
      + p("M182 42 L182 35 L189 35 L189 42", "d")
      + p("M156 63 L156 54 L166 54 L166 63", "d") + p("M170 63 L170 56 L177 56 L177 63", "d") + p("M181 63 L181 53 L188 53 L188 63", "d");
    return REGAL + theke(92, 192, top)
      // Verkäuferin: Arm liegt erst am Körper, schwingt dann mit dem Geschenk unter der Theke hervor; die leere Pfote bleibt auf der Theke
      + katze({ x: sx, y: sy, koerper: "tisch", tisch: top, armL: "vor", armLvon: .2,
        armLx: W({ k: "x-ab", t: 1.3, d: .15, aus: true }, 0, 0, T(GESCHENK, 32, 17 - 6.5 * s, s)),
        a: "froh", bx: -2, vorher: [{ a: "punkt", bis: 2.6 }],
        w: { armL: { k: "x-dreh", t: .2, d: .6, r: -50 }, kopf: { k: "x-nick", t: 2.6, d: .9 } } })
      // Nina hebt die Pfoten, das Geschenk gleitet hinein, dann verbeugt sie sich mit dem Geschenk
      + W({ k: "x-beug", t: 1.6, d: 1.3, sy: .86 }, nx, ny + 54 * k,
        katze({ x: nx, y: ny, nina: true, a: "froh", m: "w", bx: 1, vorher: [{ a: "punkt", bx: 2, bis: 1.6 }, { a: "zu", bis: 2.9 }], schwanz: "l",
          ueber: HALTEN, w: { ueber: { k: "x-steig", t: .85, d: .45, dy: 7 } } })
        + W({ k: "x-rein", t: 1.3, d: .4, dx: hx - gx, dy: hy - gy }, gx, gy, T(GESCHENK, gx, gy, s * k)))
      + nblase(nx, ny, (x, y) => W("l-puls", x, y, ZEICHEN.herz(x, y)), 1.6);
  })();

  // 3 네, 좋아요 – die Freundin hält Nina einen Kaffee hin und fragt „Kaffee?“; Nina nickt: Ja, gerne!
  S[3] = (() => {
    const nx = 60, ny = 67, fx = 136, fy = 67;
    // Tasse auf der hingestreckten Pfote (Henkel zeigt zu Nina), Dampf kräuselt im Ruhebild
    const TASSE = p("M34 14 L46 14 L45 26 Q44.5 28 42.5 28 L37.5 28 Q35.5 28 35 26 Z") + p("M45.8 17 Q50 17 50 20.5 Q50 24 45.2 24")
      + W("l-dampf", 0, 0, p("M40 10 Q37.5 6.5 40 3 Q42.5 -.5 40 -4", "d"));
    // „Kaffee?“: kleine Tasse (gespiegelt wie die echte) + Fragezeichen
    const BECHER = (x, y) => T(p("M-4.5 -4 L4.5 -4 L3.8 3.5 Q3.5 5 2 5 L-2 5 Q-3.5 5 -3.8 3.5 Z", "d") + p("M4.3 -1.8 Q7.3 -1.8 7.3 .6 Q7.3 3 4 3", "d"), x, y, 1, true);
    return katze({ x: fx, y: fy, armL: "reich", armLx: TASSE, a: "froh", m: "lachen", bx: -2,
        vorher: [{ a: "punkt", m: "w", bis: .95 }, { a: "punkt", m: "o", bis: 2.9 }], schwanz: "r",
        w: { ganz: [...lauf(0, .9, 30), { k: "x-hin", t: .9, d: 1.9, dx: 0, dy: 0, r: -4 }, { k: "x-hops", t: 2.9, d: .8 }] } })
      + blase(152, 30, 142.5, 46, BECHER(147.5, 31) + frage(158.5, 32, .45, ""), .95, 30, 20)
      + katze({ x: nx, y: ny, nina: true, a: "froh", m: "lachen", bx: 2, vorher: [{ a: "punkt", m: "w", bis: 1.6 }], schwanz: "l",
        w: { kopf: { k: "x-nick", t: 1.55, d: 1.1 } } })
      + nblase(nx, ny, (x, y) => W({ k: "x-pop", t: 1.95, d: .4 }, x, y, ZEICHEN.haken(x, y)), 1.7);
  })();

  // 4 아니요, 괜찮아요 – die Gastgeberin bietet Reiskuchen an; Nina winkt freundlich ab (손사래), die Gastgeberin nickt
  S[4] = (() => {
    const nx = 56, ny = 67, k = .72;
    const TELLER = p("M23 15.5 Q34 19 45 15.5") + kreis(28.5, 11.3, 3.4) + kreis(34.5, 10.4, 3.4) + kreis(40.5, 11.3, 3.4);
    const BALLEN = oval(31.5, 21.6, 4.1, 3.4, "fa") + kreis(27.6, 16.9, 1.6, "fa") + kreis(31.5, 15.2, 1.6, "fa") + kreis(35.4, 16.9, 1.6, "fa");
    const WEDEL = T(p("M21 7 Q19 10.5 21 14", "a d") + p("M42 7 Q44 10.5 42 14", "a d"), nx, ny, k);   // Wedel-Striche links und rechts der Pfote
    return katze({ x: 146, y: 63, k: .8, dutt: true, armL: "vor", armLx: TELLER, a: "froh", bx: -2, vorher: [{ a: "punkt", bis: 3 }], schwanz: "r",
        w: { ganz: { k: "x-hin", t: .2, d: 3.2, dx: -6, r: -4 }, kopf: { k: "x-nick", t: 3, d: .8 } } })
      + katze({ armRvon: 1.3, x: nx, y: ny, nina: true, a: "froh", bx: 1, vorher: [{ a: "punkt", bx: 2, bis: 1.3 }], armR: "abwink", armRx: BALLEN, schwanz: "l",
        w: { armR: [{ k: "x-dreh", t: 1.3, d: .35, r: 45 }, { k: "x-wink", t: 1.65, d: 1, r: 0 }, "l-pendel"], kopf: { k: "x-schuettel", t: 1.55, d: 1.3 } } })
      + W({ k: "x-auf", t: 1.6, d: .2 }, nx, ny, WEDEL)
      + nblase(nx, ny, (x, y) => W({ k: "x-pop", t: 1.85, d: .4 }, x, y, ZEICHEN.kreuz(x, y)), 1.6);
  })();

  // 5 죄송합니다 – Tee bei den Schwiegereltern: Nina stößt ihre Tasse um und verbeugt sich tief; der Schwiegervater lächelt gütig
  S[5] = (() => {
    const nx = 46, ny = 67, ty = 88, k = KS;
    // Tasse liegend (Endbild); Drehpunkt = untere Bodenkante (81|88) → steht anfangs aufrecht vor Nina, Henkel zu ihr
    const TASSE_LIEGT = p("M92 79.4 L81 80.2 Q79 84 81 87.6 L92 88") + oval(92, 83.7, 2, 4.3) + p("M84.5 80 Q84.5 75.8 87 75.8 Q89.5 75.8 89.5 79.6");
    const DAMPF = p("M77 74 Q74.5 70.5 77 67 Q79.5 63.5 77 60", "d");
    const PFUETZE = p("M93 87.8 Q95 84.6 100 85.4 Q106 84 111 85.8 Q117 85.2 120.5 87.2 Q121.5 88 119 88 Z", "fa");
    const TROPFEN = p("M121.5 90 Q123.5 93 121.5 94.5 Q119.5 93 121.5 90 Z", "a");
    // Ninas Ohren legen sich nach dem Missgeschick schräg nach außen (keine waagrechte „Hutkrempe“)
    const KOPF_SCHRAEG = "M-17 -1 L-23 -18 L-6.5 -12 Q0 -14 6.5 -12 L23 -18 L17 -1 Q20 8 13 14 Q7 17.5 0 17.5 Q-7 17.5 -13 14 Q-20 8 -17 -1 Z";
    const schreck = .55;
    const kopfX = W({ k: "x-ab", t: schreck, d: .15, aus: true }, 0, 0, p(KOPF) + SCHLEIFE)
      + W({ k: "x-auf", t: schreck, d: .15 }, 0, 0, p(KOPF_SCHRAEG) + T(SCHLEIFE, 3, 2.5))
      + W({ k: "x-auf", t: schreck, d: .2 }, 0, 0, p("M-10.5 -4.5 L-4 -7", "d") + p("M4 -7 L10.5 -4.5", "d"))
      + W({ k: "x-auf", t: 1, d: .3 }, 0, 0, p("M-31 -19 Q-27.5 -14.5 -27.5 -12.5 Q-27.5 -9.5 -31 -9.5 Q-34.5 -9.5 -34.5 -12.5 Q-34.5 -14.5 -31 -19 Z", "d"));
    // Verbeugung: ganz zum Schwiegervater neigen (12°, tief von ~1,75 bis ~2,8 s gehalten), danach leicht geneigt (4°) bleiben
    const bug = { t: 1.3, d: 2.1 };
    return tisch(70, 124, ty)
      + W({ k: "x-ab", t: .45, d: .12, aus: true }, 77, 74, DAMPF)
      + W({ k: "x-dreh", t: .45, d: .5, r: -90 }, 81, 88, TASSE_LIEGT)
      + W({ k: "x-wachs", t: .8, d: .6 }, 93, 88, PFUETZE)
      + W([{ k: "x-auf", t: 1.35, d: .25 }, "l-tropf"], 121.5, 90, TROPFEN)
      // Schwiegervater (Brille): erschrickt, dann gütiges Lächeln und Nicken
      + katze({ x: 156, y: 63, k: .8, brille: true, a: "froh", m: "w", bx: -2, schwanz: "r",
        vorher: [{ a: "punkt", m: "w", bis: .85 }, { a: "punkt", m: "o", bis: 2.9 }],
        w: { ganz: { k: "x-hops", t: .85, d: .7 }, kopf: { k: "x-nick", t: 3, d: .8 } } })
      + W([{ k: "x-pop", t: .9, d: .4 }, { k: "x-ab", t: 2.9, d: .2, aus: true }], 156, 38, ZEICHEN.ausruf(156, 31, ""))
      // Nina: Pfote stößt die Tasse an, Schreck, tiefe Verbeugung
      + W([{ fr: 4 }, { k: "x-kipp", t: bug.t, d: .45, r: -4 }, { k: "x-hin", ...bug, r: 8 }, { k: "x-beug", ...bug, sy: .88 }], nx, ny + 54 * k,
        katze({ x: nx, y: ny, form: "M0 0", a: "zu", m: "flach", schwanz: "l",
          vorher: [{ a: "punkt", m: "w", bx: 2, bis: schreck }, { a: "punkt", m: "o", bx: 2, bis: 1.3 }],
          armR: "vor", armRvon: .2, ueber: W({ k: "x-auf", t: 1.25, d: .15 }, 0, 0, p("M23 30 Q21.5 20.5 12 15")),
          kopfX,
          w: { armR: [{ k: "x-ab", t: 1.25, d: .15, aus: true }, { k: "x-dreh", t: .2, d: .3, r: 45 }],
            kopf: { k: "x-beug", ...bug, sy: .68 } } }))
      + nblase(nx, ny, null, 1.5, { tx: nx + 2 });
  })();

  // 6 잘 먹겠습니다 – die Schwiegermutter schiebt die dampfende Schale heran; Nina verbeugt sich zu ihr hin, sie nickt froh
  S[6] = (() => {
    const ty = 86, nx = 40, ny = 64, mx = 158, k = .5, rand = ty - 23 * k, s1 = 92, s2 = 116;
    // Schwiegermutter und zweite Schale gleiten gemeinsam (gleiche Kurve), die Pfote schiebt die Schale
    const schieb = { k: "x-geh", t: .1, d: .9, dx: 8 };
    // Löffel: Griff von (x0|y0) bis zum Hals (x1|y1), die Kelle setzt die Linie fort
    const loeffel = (x0, y0, x1, y1, rx = 4.2, ry = 2.6) => {
      const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      const cx = x1 + ux * rx, cy = y1 + uy * rx, w = Math.round(Math.atan2(uy, ux) * 1800 / Math.PI) / 10;
      return p(`M${x0} ${y0} L${x1} ${y1}`) + W({ fr: w }, cx, cy, oval(cx, cy, rx, ry));
    };
    // 수저: Stäbchen und Löffel lehnen außen an Ninas Schale, Kelle nach oben – unbenutzt
    const SUJEO = p("M66 86 L80.5 71.2", "d") + p("M68.5 86 L82 72.6", "d") + loeffel(60, 86, 72, 75.2);
    return tisch(10, 186, ty)
      + volle_schale(s1, rand, k) + dampf(s1 - 4, rand - 9, "a", .4, 0) + dampf(s1 + 4, rand - 9, "a", .6, 1)
      + SUJEO
      + W(schieb, s2, rand, volle_schale(s2, rand, k) + dampf(s2 - 4, rand - 9, "a", 1, 2) + dampf(s2 + 4, rand - 9, "a", 1.2, 0))
      + katze({ x: mx, y: 61, k: .8, koerper: "tisch", tisch: ty, dutt: true, armL: "vor", a: "froh", bx: -2,
        vorher: [{ a: "punkt", bis: 2.6 }],
        w: { ganz: schieb, kopf: { k: "x-nick", t: 2.6, d: .9 } } })
      // Nina: kleine Verbeugung am Tisch zur Schwiegermutter hin – die ganze Katze lehnt sich hinüber und duckt sich
      // (s6-lehn = Scherung um den Tischpunkt, so bleiben Kopf und Schulterlinien verbunden); der Kopf neigt sich zu ihr und bleibt leicht geneigt
      + katze({ x: nx, y: ny, nina: true, koerper: "tisch", tisch: ty, a: "froh", bx: 2,
        vorher: [{ a: "punkt", bis: 1.2 }, { a: "zu", bx: 1, bis: 2.4 }],
        w: { ganz: [{ k: "s6-lehn", t: 1.15, d: 1.3 }, { k: "x-beug", t: 1.15, d: 1.3, sy: .86 }],
          kopf: [{ fr: 6 }, { k: "x-kipp", t: 1.15, d: .6, r: -6 }] } })
      + nblase(nx, ny, null, 1.5);
  })();

  // 7 맛있어요 – Nina löffelt Reis, kaut mit geschlossenen Augen und strahlt die Köchin an; die Köchin hüpft vor Freude
  S[7] = (() => {
    // Genießer-Gesicht für die Blase: Kreis, frohe Augen, Lächeln, Zunge in Akzentfarbe
    const LECKER = (x, y) => T(kreis(0, 0, 7.2, "d") + p("M-4.3 -.6 Q-2.6 -3.2 -.9 -.6", "d") + p("M.9 -.6 Q2.6 -3.2 4.3 -.6", "d")
      + p("M-3.6 2.2 Q0 5.2 3.6 2.2", "d") + p("M.6 3.4 Q.4 7 2.4 6.8 Q4.2 6.5 3 3", "fa"), x, y + .6);

    const ty = 86, nx = 50, ny = 64, k = KS, sx = 90, rand = ty - 11.5;
    // Löffel: Griff von (x0|y0) bis zum Hals (x1|y1), die Kelle (gedrehte Ellipse rx × ry, als Pfad) setzt die Linie fort
    const loeffel = (x0, y0, x1, y1, rx = 3.8, ry = 2.4) => {
      const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, cx = x1 + ux * rx, cy = y1 + uy * rx, c = .5523;
      const P = (a, b) => `${r(cx + ux * a - uy * b)} ${r(cy + uy * a + ux * b)}`;
      return p(`M${r(x0)} ${r(y0)} L${r(x1)} ${r(y1)}`)
        + p(`M${P(rx, 0)} C${P(rx, c * ry)} ${P(c * rx, ry)} ${P(0, ry)} C${P(-c * rx, ry)} ${P(-rx, c * ry)} ${P(-rx, 0)} `
          + `C${P(-rx, -c * ry)} ${P(-c * rx, -ry)} ${P(0, -ry)} C${P(c * rx, -ry)} ${P(rx, -c * ry)} ${P(rx, 0)} Z`);
    };
    // Der Löffel liegt in Ninas Pfote (Arm „vor“) und schwenkt um die Pfote: erst schöpft er vom Reis, dann hebt sie ihn
    // neben den offenen Mund, zuletzt hält sie ihn locker aufrecht neben der Schale (nie im Reis stecken lassen: 제사).
    const [px, py] = [nx + 33.5 * k, ny + 18 * k], lang = 14, ruhe = -65;            // Pfote · Länge bis Kellenmitte · Ruhewinkel (Grad)
    const reis = -25, mund = -120;                                                    // Winkel: Kelle im Reis · Kelle neben dem Mund
    const bog = w => [Math.cos(w * Math.PI / 180), Math.sin(w * Math.PI / 180)];
    const [ux, uy] = bog(ruhe), kr = 3.8;
    const LOEFFEL = loeffel(px + ux * 2, py + uy * 2, px + ux * (lang - kr), py + uy * (lang - kr), kr, 2.4);
    const auf = .3, froh = 1.45;      // Löffel hoch (hält bis ~.9 s, zurück bis 1.2 s) · „lecker“
    return tisch(16, 120, ty)
      + volle_schale(sx, rand, .5)
      + katze({ x: nx, y: ny, nina: true, koerper: "tisch", tisch: ty, armR: "vor", a: "froh", m: "lecker", bx: 2,
        vorher: [{ a: "punkt", m: "w", bx: 2, by: 1.5, bis: auf }, { a: "punkt", m: "o", bx: 2, bis: .7 }, { a: "zu", m: "w", bx: 0, bis: froh }],
        w: { kopf: { k: "x-hin", t: auf, d: .8, r: 5 },                              // Kopf neigt sich höchstens 5° zum Löffel
          ganz: [{ k: "x-beug", t: 1.05, d: .2, sy: .95 }, { k: "x-beug", t: 1.25, d: .2, sy: .95 }] } })   // kauen: zweimal kurz gestaucht (kein Kopfnicken → kein Halsknick)
      + W([{ k: "x-dreh", t: auf, d: .25, r: reis - ruhe }, { k: "x-hebsenk", t: auf, d: .9, r: mund - ruhe }], px, py, LOEFFEL)
      + [[24, 52, 1.6, .8], [76, 52, 1.75, .65], [72, 36, 1.9, .55]].map(([x, y, t, s], i) =>
        W([{ k: "x-pop", t, d: .4 }, `l-funkel v${i}`], x, y, stern(x, y, s))).join("")
      + katze({ x: 160, y: 63, k: .8, dutt: true, schuerze: true, a: "froh", m: "lachen", bx: -2.5, vorher: [{ a: "punkt", m: "w", bis: 2.6 }], schwanz: "r",
        w: { kopf: { k: "x-hin", t: .2, d: 2.2, r: -5 }, ganz: { k: "x-hops", t: 2.6, d: .8 } } })
      + nblase(nx, ny, (x, y) => W("l-puls", x, y, LECKER(x, y)), 1.5);
  })();

  // 8 이거 주세요 – Bäckerei-Vitrine; Nina zeigt auf den Krapfen
  S[8] = (() => {
    const nx = 64, ny = 67;
    return p("M96 106 L96 72 L188 72 L188 106") + p("M96 98 L188 98", "m")
      + W({ k: "x-hops", t: 2.2, d: .8 }, 113, 98, kreis(113, 91, 6.5, "a") + kreis(113, 91, 2.2, "a"))
      + p("M131 95 Q132 85 140 85 Q148 85 149 95 Q144 91.5 140 92.5 Q136 91.5 131 95 Z")
      + p("M157 96 L157 90 Q157 84 166 84 Q175 84 175 90 L175 96 Z") + p("M162 86.5 L160.5 90 M167 86 L165.5 89.5", "d")
      + katze({ x: 158, y: 53, koerper: "tisch", tisch: 72, a: "froh", bx: -2, vorher: [{ a: "punkt", bis: 2.7 }], w: { kopf: { k: "x-nick", t: 2.7, d: .9 } } })
      + katze({ armRvon: 1.05, x: nx, y: ny, nina: true, armR: "vor", a: "punkt", m: "lachen", bx: 2.5, schwanz: "l",
        w: { ganz: lauf(0, 1, -24), armR: { k: "x-dreh", t: 1.05, d: .45, r: 45 } } })
      + nblase(nx, ny, Z("krapfen"), 1.4);
  })();

  // 9 저기요 – der Kellner geht mit dem Tablett weg; Nina hebt die Pfote und ruft, er dreht sich um und kommt zurück
  S[9] = (() => {
    // Reine Blickwechsel schnell umschalten statt 0,2 s überblenden (sonst kurz vier Augen).
    const flink = s => s.replace(/(class="x-(?:ab|auf)" style="[^"]*?--d:)0\.2s/g, "$10.06s");

    const ty = 86, nx = 52, ny = 64;
    const kx = 134, ky = 67, weg = -32, zurueck = 22;          // Kellner: Start kx+weg+zurueck = 124, fern 156, Ende 134
    // Tablett vorn auf der Pfote (armR "vor"), eine Schale mit Dampf – weit weg vom Kopf
    const TABLETT = p("M25 15 L50 15") + p("M30 6 L45 6 Q45 13 37.5 13 Q30 13 30 6 Z")
      + W("l-dampf", 37.5, 2.5, p("M37.5 2.5 Q35 -.5 37.5 -3.5 Q40 -6.5 37.5 -9.5", "d"));
    const hin = { k: "x-geh", t: 0, d: 1.4, dx: weg }, her = { k: "x-geh", t: 2.05, d: .65, dx: zurueck };
    return tisch(12, 96, ty) + tasse(30, ty)
      + flink(katze({ x: kx, y: ky, schuerze: true, armR: "vor", armRx: TABLETT, a: "froh", m: "w", bx: -2.5, schwanz: "l",
        vorher: [{ a: "punkt", m: "w", bx: 2.5, bis: 1.75 }, { a: "punkt", m: "o", bx: -3, bis: 2.85 }],
        w: { ganz: [hin, { k: "x-lauf", t: 0, d: 1.4 }, her, { k: "x-lauf", t: 2.05, d: .65 }],
             kopf: [{ fr: -5 }, { k: "x-kipp", t: 1.75, d: .6, r: 13 }, { k: "x-nick", t: 2.85, d: .8 }] } }))
      // er stutzt: kleines Tinten-„!“ über ihm, verschwindet, wenn er nickt
      + W([her, { k: "x-zwischen", t: 1.7, d: 1.2, aus: true }, { k: "x-pop", t: 1.7, d: .4 }], kx - 4, 40, ausruf(kx - 4, 40, .55, ""))
      + katze({ armRvon: 1.05, x: nx, y: ny, nina: true, koerper: "tisch", tisch: ty, armR: "ruf", a: "punkt", m: "lachen", bx: 2,
        w: { armR: { k: "x-dreh", t: 1.05, d: .45, r: 60 } } })
      + nblase(nx, ny, Z("ausruf"), 1.3, { dx: -10 });
  })();

  // 10 잘 모르겠어요 – eine Fremde mit Stadtplan fragt nach dem Weg; Nina zuckt bedauernd mit den Schultern, die Fremde bedankt sich trotzdem
  S[10] = (() => {
    const nx = 56, ny = 67, fx = 146, fy = 67;
    // Stadtplan (Armkoordinaten): weiter weg von der Wange; die Pfote hält die innere Unterkante
    const PLAN = p("M29 -2 L37 -5 L45 -2 L53 -5 L53 17 L45 20 L37 17 L29 20 Z") + p("M37 -5 L37 17 M45 -2 L45 20", "d");
    const zuck = 1.45, bug = { t: 2.35, d: .85 };
    return katze({ x: fx, y: fy, armL: "vor", armLx: PLAN, a: "froh", m: "w", bx: -2, vorher: [{ a: "punkt", bis: 3.1 }], schwanz: "r",
        w: { ganz: [...lauf(0, 1, 28), { k: "x-beug", t: 3.1, d: .9, sy: .9 }] } })
      + blase(161, 30, 153, 47, frage(161, 31.5, .55, ""), .95, 22, 18)
      + katze({ armLvon: zuck, armRvon: zuck, x: nx, y: ny, nina: true, armR: "ratlos", armL: "ratlos", a: "zu", m: "wellig", bx: 1, schwanz: "l",
        vorher: [{ a: "punkt", m: "w", bx: 2, bis: zuck }, { a: "punkt", bis: bug.t }],
        w: { ganz: [{ k: "x-hin", ...bug, r: 4 }, { k: "x-beug", ...bug, sy: .92 }],
          kopf: [{ fr: -9 }, { k: "x-kipp", t: 1.5, d: .6, r: 9 }],
          armR: { k: "x-dreh", t: zuck, d: .45, r: 45 }, armL: { k: "x-dreh", t: zuck, d: .45, r: -45 } } })
      + nblase(nx, ny, Z("welle"), 1.8);
  })();

  // 11 네, 알겠어요 – der Schwiegervater erklärt etwas (Liste in seiner Blase); Nina nickt, in ihrer Blase geht eine Glühbirne an
  S[11] = (() => {
    // ---- Augen hinter der Brille (Vorschlag für gesicht()/katze(): bei brille kleinere Augen, bx höchstens ±1) ----
    // Glas: r 4,8 (dünn) → innen ≈ 8 breit. Punkt r 1,9; froh/zu ±2,6 dünn – nichts berührt den Glasrand oder den Steg.
    const MUND = {
      w: p("M-3.6 8.6 Q-1.8 11.2 0 8.6 Q1.8 11.2 3.6 8.6", "d"),
      lachen: p("M-4 8.2 Q0 14.5 4 8.2 Z", "d"),
      o: oval(0, 10.2, 2.2, 2.8, "d"),
      flach: p("M-3.2 10.4 Q0 8.9 3.2 10.4", "d"),
      wellig: p("M-4.2 9.8 Q-2.1 8.2 0 9.8 Q2.1 11.4 4.2 9.8", "d"),
    };
    const brillenGesicht = (a = "punkt", m = "w", bx = 0, by = 0) => {
      const Y = 2 + by;
      const auge = c => ({
        punkt: kreis(c, Y, 1.9, "f s11-auge"),
        froh: p(`M${r(c - 2.6)} ${r(Y + 1.1)} Q${r(c)} ${r(Y - 2.6)} ${r(c + 2.6)} ${r(Y + 1.1)}`, "d s11-auge"),
        zu: p(`M${r(c - 2.6)} ${r(Y - .4)} Q${r(c)} ${r(Y + 2.6)} ${r(c + 2.6)} ${r(Y - .4)}`, "d s11-auge"),
      })[a];
      return auge(-7 + bx) + auge(7 + bx) + MUND[m];
    };
    // katze() mit Brille, aber mit den kleinen Augen: jedes Gesicht (auch die „vorher“-Gesichter) wird ersetzt
    const brillenkatze = o => {
      let s = katze({ ...o, brille: true });
      const k = o.k || KS;
      const faces = [...(o.vorher || []).map(g => [g.a || o.a, g.m || o.m, g.bx != null ? g.bx : o.bx, g.by != null ? g.by : o.by]), [o.a, o.m, o.bx, o.by]];
      for (const [a, m, bx, by] of faces) {
        const alt = T(gesicht(a, m, bx, by), o.x, o.y, k);
        if (!s.includes(alt)) throw new Error("Szene 11: Gesicht nicht gefunden");
        s = s.replace(alt, T(brillenGesicht(a, m, bx, by), o.x, o.y, k));
      }
      // Brille mit eigener Klasse: im Listenbild dünner, damit sie nicht zur Maske zuläuft
      return s.replace(T(BRILLE, o.x, o.y, k), T(BRILLE.replace(/class="d"/g, 'class="d s11-brille"'), o.x, o.y, k));
    };

    // ---- Glühbirne für Ninas Blase (ersetzt ZEICHEN.birne, das nur hier vorkommt) ----
    // Glas 0,8 so groß und tiefer gesetzt, kein Strahl nach oben, nur zwei kurze Strahlen schräg zur Seite:
    // überall ≥ 1,5 Luft zum Blasenrand (auch beim Überschwingen des Pops). Die Birne ist erst aus (Tinte) und geht
    // bei 2,15 s an – das Aufleuchten trifft im Ton das „알겠어요“ (das Nicken davor das „네“). Glas in Akzent, die Strahlen
    // poppen auf und glimmen danach nur über die Deckkraft (kein Skalieren mehr).
    const GLAS = "M-3.5 4.5 Q-3.5 3 -5 1.5 Q-7 -.5 -7 -3 Q-7 -9 0 -9 Q7 -9 7 -3 Q7 -.5 5 1.5 Q3.5 3 3.5 4.5 Z";
    const strahl = (x, y, grad, r1, r2) => {
      const w = grad * Math.PI / 180, c = Math.cos(w), s = Math.sin(w);
      return p(`M${r(x + r1 * c)} ${r(y + r1 * s)} L${r(x + r2 * c)} ${r(y + r2 * s)}`, "a");
    };
    const birne = (x, y, an = 2.15) => {
      const k = .8, by = y + 1, mitte = by - 2.4;
      return W({ k: "x-ab", t: an, d: .15, aus: true }, x, by, T(p(GLAS), x, by, k))
        + W({ k: "x-auf", t: an, d: .15 }, x, by, T(p(GLAS, "a s11-birne"), x, by, k))
        + T(p("M-2.5 7 L2.5 7", "d"), x, by, k)
        + W([{ k: "x-pop", t: an, d: .45 }, "s11-leucht"], x, mitte, strahl(x, mitte, -20, 8.8, 10.4) + strahl(x, mitte, -160, 8.8, 10.4));
    };

    // ---- Seine Blase: eine kurze Liste, die Punkt für Punkt erscheint (er erklärt etwas) ----
    const liste = (x, y, t0 = .4, dt = .28) => [[-4.5, 11], [0, 8], [4.5, 10]].map(([dy, len], i) => {
      const lx = x - 3.3, ly = y + dy, t = r(t0 + i * dt);
      return W({ k: "x-auf", t, d: .12 }, lx - 4, ly, kreis(lx - 4, ly, 1.2, "f"))
        + W({ k: "x-wachs", t, d: .3 }, lx, ly, p(`M${lx} ${ly} L${lx + len} ${ly}`, "d"));
    }).join("");

    const nx = 56, ny = 67, vx = 146, vy = 63, bcx = 160, bcy = 25;
    return brillenkatze({ x: vx, y: vy, k: .8, armL: "vor", a: "froh", m: "w", bx: -1, vorher: [{ a: "punkt", m: "lachen", bis: 2.7 }], schwanz: "r",
        w: { armL: { k: "x-erklaer", t: .2, d: 1.3, s: -.45 }, ganz: [{ k: "x-beug", t: 2.8, d: .45, sy: .95 }, { k: "x-beug", t: 3.25, d: .4, sy: .96 }] } })
      + blase(bcx, bcy, 152, 42, liste(bcx, bcy), .15, 28, 19)
      + katze({ x: nx, y: ny, nina: true, a: "froh", bx: 1.5, vorher: [{ a: "punkt", bis: 1.4 }], schwanz: "l",
        w: { ganz: [{ k: "x-beug", t: 1.5, d: .4, sy: .94 }, { k: "x-beug", t: 1.9, d: .4, sy: .95 }] } })
      + nblase(nx, ny, (x, y) => birne(x, y), 1.6);
  })();

  // 12 화장실이 어디예요? – Nina fragt die Bedienung nach der Toilette (Piktogramm); die Bedienung zeigt zur Tür mit demselben Schild
  S[12] = (() => {
    // Toiletten-Piktogramm (wie an koreanischen Toiletten): Männlein (Rechteck mit Beinen) | Weiblein (Kleid-Dreieck), gefüllt; Mitte ≈ x + .8, y
    const PIKTO = (x, y, k = 1) => T(
      kreis(-4.4, -5, 2, "f") + p("M-6.8 -1.9 L-2 -1.9 L-2 7 L-3.8 7 L-3.8 3.4 L-5 3.4 L-5 7 L-6.8 7 Z", "f")
      + p("M0 -6.5 L0 7", "d")
      + kreis(4.4, -5, 2, "f") + p("M3.4 -1.9 L5.4 -1.9 L8.4 4.6 L.4 4.6 Z M2.4 4.6 L3.8 4.6 L3.8 7 L2.4 7 Z M5 4.6 L6.4 4.6 L6.4 7 L5 7 Z", "f"), x, y, k);

    const nx = 46, ny = 67, tx = 164, ty = 40, sx = 177, sy = 55.5;
    const cx = nx - 5, cy = ny - 38;
    const bw = 9.5, bh = 7.5;   // halbe Breite/Höhe des Schilds
    const SCHILD = p(`M${sx - bw + 2} ${sy - bh} L${sx + bw - 2} ${sy - bh} Q${sx + bw} ${sy - bh} ${sx + bw} ${sy - bh + 2} L${sx + bw} ${sy + bh - 2} Q${sx + bw} ${sy + bh} ${sx + bw - 2} ${sy + bh} `
      + `L${sx - bw + 2} ${sy + bh} Q${sx - bw} ${sy + bh} ${sx - bw} ${sy + bh - 2} L${sx - bw} ${sy - bh + 2} Q${sx - bw} ${sy - bh} ${sx - bw + 2} ${sy - bh} Z`, "d")
      + PIKTO(sx - .8, sy, .75);
    // Pfeil in Verlängerung des zeigenden Arms (≈ 30° nach oben), Spitze kurz vor der Tür
    const PFEIL = p("M146 73.3 L161 64.6 M154.7 63.8 L161 64.6 L158.6 70.5", "m");
    return tuer(tx, ty, 26, 66) + W({ k: "x-pop", t: 2.75, d: .45 }, sx, sy, SCHILD)
      + W({ k: "x-steig", t: 2.5, d: .5, dx: -7, dy: 4 }, 153, 69, PFEIL)
      + katze({ armRvon: 2.1, x: 116, y: 67, schuerze: true, armR: "zeig", a: "froh", bx: 1, vorher: [{ a: "punkt", bx: -2, bis: 2.1 }], schwanz: "l",
        w: { armR: { k: "x-dreh", t: 2.1, d: .5, r: 55 } } })
      + katze({ x: nx, y: ny, nina: true, a: "punkt", m: "o", bx: 2, vorher: [{ m: "w", bis: 1.15 }], schwanz: "l",
        w: { ganz: lauf(0, .9, -22), kopf: [{ fr: 6 }, { k: "x-kipp", t: 1.15, d: .6, r: -6 }] } })
      + blase(cx, cy, nx - 1, ny - 21, PIKTO(cx - 5, cy, .9) + frage(cx + 9, cy + 1.3, .56), 1.2, 36, 21);
  })();

  // 13 잘 먹었습니다 – Nina legt die Stäbchen auf die leere Schale, wendet sich der Köchin zu und verbeugt sich; die Köchin strahlt
  S[13] = (() => {
    const ty = 86, rand = ty - 12.1, ny = 67, nx = 108, dx = -16, x0 = nx + dx;   // rand: Schalen stehen genau auf dem Tisch; x0: Nina sitzt anfangs am Tischende
    const leg = .45, los = .92, beug = 1.4;                                         // Stäbchen ablegen · Arm runter + losrücken · Verbeugung
    const sx = x0 - 22 * KS, sy = ny + 27 * KS;                                     // Ninas linke Schulter im Startbild (Drehpunkt des Arms)
    const px = x0 - 31 * KS, py = ny + KS;                                          // ihre Pfote (Arm „wink“) hält die Stäbchen
    const STAEBCHEN = T(p("M-22.1 2.6 L2.5 -1.8") + p("M-21.5 6.1 L3.1 1.7"), px, py);  // liegen zuletzt quer auf der rechten Schale
    // Blase: kleine leere Schale + Herz = „danke fürs Essen“
    const SCHALE_HERZ = (x, y) => T(oval(0, 0, 6.6, 1.7, "d") + p("M-6.6 0 Q-6.4 6.6 0 6.6 Q6.4 6.6 6.6 0") + p("M-2.4 6.4 L-2.7 8 L2.7 8 L2.4 6.4", "d"), x - 7, y - 2.6)
      + W("l-puls", x + 7.5, y, herz(x + 7.5, y + 1, .42));
    return tisch(6, 70, ty) + T(schale_leer(11), 20, rand) + T(schale_leer(11), 52, rand)
      + W({ k: "x-dreh", t: leg, d: .45, r: 6 }, sx, sy, W({ k: "x-dreh", t: leg, d: .45, r: 39 }, px, py, STAEBCHEN))
      + katze({ x: nx, y: ny, nina: true, a: "froh", bx: 2, schwanz: "r", armL: "wink",
        ueber: W({ k: "x-auf", t: los, d: .12 }, 0, 0, p("M-23 30 Q-21.5 20.5 -12 15")),     // Arm liegt wieder am Körper an
        vorher: [{ bx: -2, by: 1, bis: los }, { bis: beug }, { a: "zu", bx: 1, bis: 2.65 }],
        w: { armL: [{ k: "x-ab", t: los, d: .12, aus: true }, { k: "x-dreh", t: leg, d: .45, r: 6 }], kopf: { k: "x-nick", t: 0, d: .45 },
          ganz: [{ k: "x-geh", t: los, d: .55, dx }, { k: "x-lauf", t: los, d: .55 }, { k: "x-beug", t: beug, d: 1.4, sy: .86 }] } })
      + katze({ x: 166, y: 63, k: .8, dutt: true, schuerze: true, a: "froh", m: "lachen", bx: -2, vorher: [{ a: "punkt", m: "w", bis: 2.8 }],
        w: { kopf: { k: "x-nick", t: 2.8, d: .9 } } })
      + blase(nx - 8, ny - 38, nx - 1, ny - 21, SCHALE_HERZ(nx - 8, ny - 38), 1.5, 36);
  })();

  // 14 얼마예요? – am Marktstand fragt Nina nach dem Preis (₩?); die Verkäuferin antwortet mit einem Geldschein
  S[14] = (() => {
    // ₩ in Akzent: W in normaler Linie, Querstriche dünn (Ersatz für ZEICHEN.won); daneben ein kleines „?“
    const won = (x, y, k = .6, c = "a") => T(p("M-8 -9 L-4 8 L0 -4 L4 8 L8 -9", c) + p("M-11 -1 L11 -1", c + " d") + p("M-11 3.5 L11 3.5", c + " d"), x, y + .5, k);
    const wonFrage = (x, y) => won(x - 5, y, .55) + frage(x + 7.5, y + 1.3, .52);
    // Geldschein: abgerundetes Rechteck mit Kreis und zwei Punkten (Tinte, wie die Zeichen in den Blasen der anderen)
    const schein = (x, y) => T(p("M-7.5 -4.5 L7.5 -4.5 Q9.5 -4.5 9.5 -2.5 L9.5 2.5 Q9.5 4.5 7.5 4.5 L-7.5 4.5 Q-9.5 4.5 -9.5 2.5 L-9.5 -2.5 Q-9.5 -4.5 -7.5 -4.5 Z")
      + kreis(0, 0, 2.2, "d") + kreis(-6, 0, .9, "f") + kreis(6, 0, .9, "f"), x, y);

    const nx = 56, ny = 67, sx = 132;
    const FRUCHT = kreis(31, -10, 6.5) + p("M31 -16.5 Q32 -20 35 -20.5");
    const SCHILD = p(`M${sx} 39.5 L${sx} 43`) + p(`M${sx} 43 L${sx + 6.5} 47.5 L${sx + 6.5} 57 Q${sx + 6.5} 59 ${sx + 4.5} 59 L${sx - 4.5} 59 Q${sx - 6.5} 59 ${sx - 6.5} 57 L${sx - 6.5} 47.5 Z`)
      + frage(sx, 53, .42, "");
    return markise(108, 192, 36)
      + p("M106 84 L194 84") + [[127, 79], [138, 79], [132.5, 69.8]].map(([a, b]) => kreis(a, b, 5)).join("")
      + katze({ x: 170, y: 62, koerper: "tisch", tisch: 84, a: "froh", m: "lachen", bx: -2, vorher: [{ a: "punkt", m: "w", bis: 2.6 }],
        w: { kopf: { k: "x-nick", t: 2.75, d: .9 } } })
      + W([{ k: "x-schwing", t: .2, d: 1.3 }, "l-pendel"], sx, 39.5, SCHILD)
      + katze({ armRvon: .3, x: nx, y: ny, nina: true, armR: "wink", armRx: FRUCHT, a: "punkt", m: "o", bx: 2, schwanz: "l",
        w: { armR: { k: "x-dreh", t: .3, d: .7, r: 50 } } })
      + blase(nx - 8, ny - 38, nx - 1, ny - 21, wonFrage(nx - 8, ny - 38), 1.4, 34, 21)
      + blase(168, 17, 165, 32.5, schein(168, 17), 2.6, 30, 19);
  })();

  // 15 만나서 반가워요 – erstes Kennenlernen: die Fremde reicht die Pfote, beide verbeugen sich und schütteln die Pfoten
  S[15] = (() => {
    const GIB_SPITZE = p("M36.5 24.8 Q37.9 25.3 39.3 25.7 Q43 26.8 43.5 29.3");   // sichtbar, bis Nina zugreift

    const nx = 71, ny = 67, fx = 129;
    const beug = { k: "x-beug", t: 1.4, d: 1.2, sy: .88 };                     // beide gleichzeitig
    const schuettel = s => [{ k: "x-hebsenk", t: 1.75, d: .4, r: 8 * s }, { k: "x-hebsenk", t: 2.15, d: .4, r: 8 * s }];   // zweimal auf und ab
    return katze({ armLvon: .95, x: fx, y: ny, armL: "gibhinten", armLx: W({ k: "x-ab", t: 1.32, d: .1, aus: true }, 0, 0, GIB_SPITZE),
        a: "froh", m: "lachen", bx: -1.5, vorher: [{ a: "punkt", m: "w", bis: 2.6 }], schwanz: "r",
        w: { ganz: [...lauf(0, 1, 26), beug], armL: [{ k: "x-dreh", t: .95, d: .45, r: -45 }, ...schuettel(-1)], kopf: { k: "x-nick", t: 2.6, d: .8 } } })
      + katze({ armRvon: 1.15, x: nx, y: ny, nina: true, armR: "gib", a: "froh", m: "lachen", bx: 1.5, vorher: [{ a: "punkt", m: "w", bis: 1.3 }], schwanz: "l",
        w: { ganz: beug, armR: [{ k: "x-dreh", t: 1.15, d: .45, r: 45 }, ...schuettel(1)] } })
      + nblase(nx, ny, (x, y) => W("l-puls", x, y, ZEICHEN.freu(x, y)), 1.5);
  })();

  // 16 저는 독일 사람이에요 – die andere fragt nach dem Land (leeres Fähnchen + ?); Nina legt die Pfote auf die Brust, in ihrer Blase weht Schwarz-Rot-Gold
  S[16] = (() => {
    const nx = 58, ny = 67;
    // Fähnchen: Stab links (x − 7k), Tuch 14 × 8,4 mit leichter Welle um (x, y). voll = Streifen Tinte / Akzent / leer, sonst nur Umriss.
    // tuch = Hülle fürs Tuch allein (Drehpunkt am Stab), z. B. zum Entrollen.
    const fahne = (x, y, voll, k = 1, tuch) => {
      const a = 1, yo = -6, s = 2.8;
      const band = (o, u) => `M-7 ${r(o)} Q-3.5 ${r(o - a)} 0 ${r(o)} Q3.5 ${r(o + a)} 7 ${r(o)} L7 ${r(u)} Q3.5 ${r(u + a)} 0 ${r(u)} Q-3.5 ${r(u - a)} -7 ${r(u)} Z`;
      const stoff = (voll ? p(band(yo, yo + s), "f") + p(band(yo + s, yo + 2 * s), "fa") : "") + p(band(yo, yo + 3 * s), "d");
      return W(tuch, x - 7 * k, y, T(stoff, x, y, k)) + T(p(`M-7 ${yo} L-7 6.5`), x, y, k);
    };
    // Ninas Blase: das Tuch entrollt sich vom Stab aus, während die Blase aufploppt (fertig bei 2,05 s, kurz vor „독일“ im Ton);
    // nach der Geschichte pendelt das Fähnchen sacht um den Fuß des Stabs
    const flagge = (x, y) => W("l-pendel", x - 7, y + 6.5, fahne(x, y, true, 1, { k: "x-wachs", t: 1.55, d: .5 }));
    return katze({ x: 144, y: 67, a: "froh", bx: -2, vorher: [{ a: "punkt", m: "o", bis: 2.9 }], schwanz: "r",
        w: { kopf: { k: "x-nick", t: 2.9, d: .9 } } })
      // die Frage: leeres Fähnchen + ? = „Aus welchem Land?“ (Ninas gefülltes Fähnchen ist die Antwort darauf)
      + blase(158, 30, 151, 48, fahne(153.2, 30, false, .8) + frage(165.2, 31.6, .5, ""), .3)
      // die Pfote ist nur 0,1 s halb durchsichtig und schwenkt dann deckend von unten an die Brust (Drehpunkt auf der Kontur)
      + katze({ x: nx, y: ny, nina: true, a: "froh", m: "lachen", vorher: [{ a: "punkt", m: "w", bx: 2, bis: 1.25 }], ueber: BRUST, schwanz: "l",
        w: { ueber: [{ k: "x-auf", t: 1, d: .1 }, { k: "x-dreh", t: 1, d: .55, r: -25 }] } })
      + nblase(nx, ny, flagge, 1.5);
  })();

  // 17 한국어를 조금 해요 – das Gegenüber fragt „가?“ (Koreanisch?); Nina zeigt mit zwei Fingern „ein bisschen“
  S[17] = (() => {
    const nx = 58, ny = 67, bx = nx - 10, by = ny - 38;
    const ax = v => r(nx + v * KS), ay = v => r(ny + v * KS);
    // Zeigefinger und Daumen (Koordinaten des rechten Arms): erst weiter offen, ab 1,6 s auf den kleinen Spalt zusammen
    // (x-kipp federt kurz nach, der Spalt geht dabei fast zu); danach zwei kurze Akzent-Striche an den Spitzen
    const finger = (d, x0, y0, dr) => W({ k: "x-kipp", t: 1.6, d: .55, r: dr }, ax(x0), ay(y0), p(d));
    const KNEIF = finger("M32.5 4.6 Q37.5 3.9 40.3 5.8", 32.5, 4.6, -14) + finger("M33.6 12.4 Q38 12.7 40.4 12.6", 33.6, 12.4, 14)
      + W({ k: "x-pop", t: 1.8, d: .4 }, ax(41), ay(9.2), p("M43.2 3.6 L45.6 1.8", "a d") + p("M43.2 14.8 L45.6 16.6", "a d"));
    // Ninas Antwort: 가 + Füllstand aus drei Balken, nur der erste in Akzent gefüllt, die anderen gedämpft
    const balken = (x, h, c) => {
      const u = by + 6, o = u - h;
      return p(`M${r(x)} ${r(u)} L${r(x)} ${r(o + .9)} Q${r(x)} ${r(o)} ${r(x + .9)} ${r(o)} L${r(x + 2.3)} ${r(o)} Q${r(x + 3.2)} ${r(o)} ${r(x + 3.2)} ${r(o + .9)} L${r(x + 3.2)} ${r(u)} Z`, c);
    };
    const ANTWORT = W("l-puls", bx - 8.7, by, ZEICHEN.ga(bx - 8.1, by)) + balken(bx + 2.4, 5.6, "fa") + balken(bx + 7.2, 8.4, "f m") + balken(bx + 12, 11.2, "f m");
    // Die Frage des Gegenübers: „가?“ in Tinte
    const FRAGE_GA = T(p(GA), 153.5, 29.2, .5) + frage(165, 30.2, .5, "");
    return katze({ x: 144, y: 67, a: "froh", m: "lachen", bx: -2, vorher: [{ a: "punkt", m: "o", bis: 2.8 }], schwanz: "r",
        w: { ganz: { k: "x-hops", t: 2.8, d: .8 } } })
      + W({ k: "x-hops", t: 2.8, d: .8 }, 151, 48, blase(158, 29, 151, 48, FRAGE_GA, .3, 30, 20))   // Blase hüpft mit
      + katze({ armRvon: 1.1, x: nx, y: ny, nina: true, armR: "kneif", armRx: KNEIF, a: "froh", m: "w", bx: 1,
        vorher: [{ a: "punkt", m: "w", bx: 2, bis: 1.3 }], schwanz: "l",
        w: { armR: { k: "x-dreh", t: 1.1, d: .45, r: 50 }, kopf: [{ fr: 7 }, { k: "x-kipp", t: 1.3, d: .6, r: -7 }] } })
      + blase(bx, by, nx - 1, ny - 21, ANTWORT, 1.5, 40, 21);   // wie nblase, nur breiter
  })();

  // 18 다시 한번 말씀해 주세요 – die andere redet; Nina hält die Pfote ans Ohr: noch einmal, bitte
  S[18] = (() => {
    const nx = 58, ny = 67;
    const REDE = p("M150 24 Q152 22 154 24 Q156 26 158 24 Q160 22 162 24 Q164 26 166 24", "d") + p("M150 31 Q152 29 154 31 Q156 33 158 31 Q160 29 162 31", "d");
    return katze({ x: 146, y: 67, a: "punkt", m: "lachen", bx: -2, schwanz: "r" })
      + W({ k: "x-nochmal", t: 0, d: 3.9 }, 151, 47, p(blasePfad(158, 28, 30, 20, 151, 47)) + REDE)
      + katze({ armRvon: 1.3, x: nx, y: ny, nina: true, armR: "ohr", a: "punkt", m: "flach", bx: 2, schwanz: "l",
        w: { ganz: [{ fr: 5 }, { k: "x-kipp", t: 1.3, d: .6, r: -5 }], armR: { k: "x-dreh", t: 1.3, d: .5, r: 45 } } })
      + nblase(nx, ny, Z("replay"), 1.7, { dx: -12 });
  })();

  // 19 안녕히 가세요 – der Gast geht von Ninas Tür weg; Nina winkt ihm nach, der Gast schaut sich um und wedelt zurück
  S[19] = (() => {
    const nx = 64, ny = 67, gx = 172, gy = 106 - 38 * KS;
    const geh = 2.2, um = 2.35;                                  // Gast: Gehdauer · Zeitpunkt, an dem er sich umschaut
    // Spuren des Gastes: Tinte, gedämpft (grün bleibt Nina vorbehalten); jede erscheint, wenn die Hinterpfote vorbei ist
    const spuren = [[104, 103, .4], [114, 99.5, .67], [124, 103, .95], [134, 99.5, 1.3]]
      .map(([a, b, t]) => W({ k: "x-auf", t, d: .3 }, a, b, oval(a, b, 2.4, 3, "f m"))).join("");
    return tuerrahmen(6, 40, 42) + p("M6 46 L17 51 L17 101 L6 106") + kreis(14, 77, 1.6, "f")
      + spuren
      + gehkatze({ x: gx, y: gy, a: "froh", m: "lachen", bx: -3, vorher: [{ a: "punkt", m: "w", bx: 3, bis: um }], lauf: [0, geh],
        w: { ganz: { k: "x-geh", t: 0, d: geh, dx: -46 }, kopf: [{ fr: -8 }, { k: "x-kipp", t: um, d: .6, r: 8 }],
          schwanz: [{ k: "x-wink", t: r(um + .1), d: 1.3, r: 20 }, "l-wedel"] } })   // Schwanz beim Gehen hoch (+20°), dann Winken
      + W({ k: "x-pop", t: r(um + .2), d: .45 }, 130, 77, p("M128.5 73 Q126 77 128.5 81", "d") + p("M124 70.5 Q120.5 77 124 83.5", "d"))   // Schwanz winkt
      + katze({ armRvon: 1.2, x: nx, y: ny, nina: true, armR: "wink", a: "froh", m: "lachen", bx: 2, w: { armR: { k: "x-wink", t: 1.2, r: 45, d: 1.8 } } })
      + nblase(nx, ny, null, 1.3, { dx: -4 });
  })();

  // 20 배불러요 – die Schwiegermutter kommt mit der Kelle zum Nachschöpfen; Nina sitzt kugelrund vor zwei leeren Schalen und tätschelt den Bauch
  S[20] = (() => {
    const nx = 46, ny = 106 - 59 * KS, ty = 86;
    const sx = 91, rx = 12, yu = ty - 1.1 * rx - 7.5, yl = ty - 1.1 * rx;    // Stapel: obere Schale (Rand yu) steckt in der unteren (Rand yl)
    // zwei gestapelte, leere Schalen: oberer Rand ganz, unterer nur vorn; die obere Wand verschwindet hinter dem unteren Rand
    const STAPEL = oval(sx, yu, rx, rx * .22)
      + p(`M${sx - rx} ${yu} Q${r(sx - rx + .3)} ${r(yu + 5)} ${r(sx - 9.8)} ${r(yl + 1.5)}`) + p(`M${sx + rx} ${yu} Q${r(sx + rx - .3)} ${r(yu + 5)} ${r(sx + 9.8)} ${r(yl + 1.5)}`)
      + p(`M${sx - rx} ${yl} Q${sx} ${r(yl + rx * .44)} ${sx + rx} ${yl}`)
      + T(p(`M${-rx} 0 Q${r(-rx * .96)} ${r(rx * .95)} 0 ${r(rx * .95)} Q${r(rx * .96)} ${r(rx * .95)} ${rx} 0`)
        + p(`M${r(-rx * .36)} ${r(rx * .92)} L${r(-rx * .4)} ${r(rx * 1.1)} L${r(rx * .4)} ${r(rx * 1.1)} L${r(rx * .36)} ${r(rx * .92)}`), sx, yl);
    // Kelle in der erhobenen Pfote (Koordinaten des rechten Arms „zuck“, wird für die linke Seite gespiegelt):
    // Stiel schräg nach oben, tiefer Kopf mit Reishügel (Akzent) und Dampf
    const KELLE = p("M33 4.5 L48.5 -20.5")
      + p("M48 -21.5 Q48 -12.5 57 -12.5 Q66 -12.5 66 -21.5 Z")
      + p("M50 -22 Q50 -26 53 -26.5 Q55 -29.5 57.5 -28.5 Q60 -29.5 61.5 -26.5 Q64 -26 64 -22", "a")
      + W([{ k: "x-auf", t: 0, d: .6 }, "l-dampf"], 57, -32, p("M57 -32 Q54 -36 57 -40 Q60 -44 57 -48", "d"));
    // Pfote auf dem runden Bauch: kurz, folgt der Rundung und endet bei x ≈ 13
    const BAUCH_PFOTE = "M32.5 30.5 Q24 34.5 18 36.5 Q13 38 13 41.5 Q13 45 18 44.5 Q26 43.5 34.2 41";
    return tisch(74, 180, ty) + STAPEL
      // Die Schwiegermutter sitzt am Tisch und neigt sich ganz zu Nina hin (gleitet heran, Körper −3°, Kopf −6°); der Arm bleibt dran
      + katze({ x: 138, y: 61, k: .8, koerper: "tisch", tisch: ty - 1, dutt: true, armL: "zuck", armLx: KELLE, a: "froh", m: "lachen", bx: -2,
        vorher: [{ a: "punkt", m: "w", bis: 2.7 }],
        w: { ganz: [{ k: "x-geh", t: .15, d: 1, dx: 14 }, { k: "x-dreh", t: .3, d: .9, r: 3, fr: -3 }],
          kopf: [{ k: "x-nick", t: 2.7, d: .9 }, { k: "x-kipp", t: .3, d: .8, r: 6, fr: -6 }] } })
      + katze({ x: nx, y: ny, nina: true, koerper: "rund", kk: "a", ueber: BAUCH_PFOTE, a: "zu", m: "w", vorher: [{ a: "punkt", bis: 1.3 }], schwanz: "l",
        w: { ganz: { k: "x-puff", t: 1.2, d: .7 }, ueber: { k: "x-klopf", t: 1.6, d: 1.1 } } })
      + nblase(nx, ny, null, 1.5);
  })();

  // 21 이게 뭐예요? – Markt: ein zappelnder Oktopus; Nina zeigt darauf und fragt
  S[21] = (() => {
    const nx = 56, ny = 67;
    const OKTO = p("M121.5 70 Q120.5 51 130 51 Q139.5 51 138.5 70") + kreis(126.5, 63, 1.5, "f") + kreis(133.5, 63, 1.5, "f")
      + p("M121.5 70 Q114 69 113 73.5 Q112.5 78 116.5 77.5") + p("M124 71 Q118.5 74.5 120 78.5 Q121 81 123.5 79.5")
      + p("M127.5 72 Q125 76.5 127.5 80.5") + p("M132.5 72 Q135 76.5 132.5 80.5")
      + p("M136 71 Q141.5 74.5 140 78.5 Q139 81 136.5 79.5") + p("M138.5 70 Q146 69 147 73.5 Q147.5 78 143.5 77.5");
    return markise(108, 192, 36) + p("M106 84 L194 84") + oval(130, 82.4, 18, 2.2)
      + W([{ k: "x-zappel", t: 0, d: 1.3 }, "l-zappel"], 130, 81, OKTO)
      + katze({ x: 170, y: 62, koerper: "tisch", tisch: 84, a: "froh", bx: -2, vorher: [{ a: "punkt", bis: 2.6 }], w: { kopf: { k: "x-nick", t: 2.6, d: .9 } } })
      + katze({ armRvon: 1.1, x: nx, y: ny, nina: true, armR: "vor", a: "punkt", m: "o", bx: 2, schwanz: "l",
        w: { ganz: { k: "x-hops", t: .5, d: .6 }, armR: { k: "x-dreh", t: 1.1, d: .45, r: 45 } } })
      + nblase(nx, ny, Z("frage"), 1.4);
  })();

  // 22 천천히 말씀해 주세요 – die ältere Nachbarin redet wie ein Wasserfall; Nina drückt die Pfote sanft nach unten: langsam! Danach spricht die Nachbarin ruhig
  S[22] = (() => {
    const PFOTE_FLACH = "M31.2 26.6 Q34 25.5 38.6 25.9 Q43.8 26.4 43.8 29.8 Q43.8 33.4 39.2 33.4 Q33 33.4 28.4 32.6";

    // Schnecke: offener Gehäusekreis mit nur gut einer inneren Windung, kräftiger Fuß mit Kopfwölbung, zwei Fühler mit Punkt
    const windung = (cx, cy, R, n, w0, c) => {
      const pts = [];
      for (let i = 0; i <= 32; i++) { const u = i / 32, w = w0 + u * n * 2 * Math.PI, rad = R * (.18 + .82 * u); pts.push([cx + rad * Math.cos(w), cy + rad * Math.sin(w)]); }
      return p(glatt(pts), c);
    };
    const schnecke = (x, y) => {
      const gx = x - 3.4, gy = y - 1.4, P = (a, b) => `${r(x + a)} ${r(y + b)}`;
      return W("l-kriech", x, y,
        kreis(gx, gy, 6.2, "a") + windung(gx, gy, 3.3, 1.1, 3.6, "a d")
        + p(`M${P(2.6, 1.2)} Q${P(4, -2.2)} ${P(7.2, -2.2)} Q${P(10.6, -2.2)} ${P(10.6, 1.8)} Q${P(10.6, 5.9)} ${P(6.4, 5.9)} L${P(-12.2, 5.9)}`, "a")
        + p(`M${P(6.2, -2.2)} L${P(5, -6.6)} M${P(8.4, -2.2)} L${P(10.4, -6.2)}`, "a d")
        + kreis(x + 4.8, y - 7.2, 1.15, "fa") + kreis(x + 10.7, y - 6.8, 1.15, "fa"));
    };

    const nx = 56, ny = 67, bx = 154, by = 21, fx = 148, fy = 63;   // fy: die Ältere ist etwas größer (k .8), steht aber auf derselben Linie
    const ax = v => r(nx + v * KS), ay = v => r(ny + v * KS);
    const SCHNELL = p("M140 17.5 L143 14 L146 17.5 L149 14 L152 17.5 L155 14 L158 17.5 L161 14 L164 17.5 L167 14", "d")
      + p("M140 25 L143 21.5 L146 25 L149 21.5 L152 25 L155 21.5 L158 25 L161 21.5 L164 25", "d");
    const TEMPO = p("M175 13 L184 13 M176 20 L187 20 M175 27 L183 27", "d");
    const LANGSAM = p("M141 21 Q147.5 15 154 21 Q160.5 27 167 21", "d");
    // Die Pfote knickt im Handgelenk zweimal sanft nach unten (Drehpunkt Mitte Handgelenk); der Arm dreht gleichzeitig ein
    // wenig mit, aber um die Achsel – so bleibt sie fest, und der Schulteransatz gleitet nur unter dem Kinn entlang.
    const PFOTE = W([{ k: "s22-druck", t: 1.75, d: 1.6, r: 18 }, "l-pendel"], ax(29.8), ay(29.6), p(PFOTE_FLACH));
    const TROPFEN = W([{ k: "x-ab", t: 3.6, d: .3, aus: true }, { k: "x-auf", t: .35, d: .3 }], 0, 0,
      p("M-27 -21 Q-23.5 -16.5 -23.5 -14.5 Q-23.5 -11.5 -27 -11.5 Q-30.5 -11.5 -30.5 -14.5 Q-30.5 -16.5 -27 -21 Z", "d"));
    return katze({ x: fx, y: fy, k: .8, dutt: true, a: "froh", m: "lachen", bx: -2, vorher: [{ a: "punkt", m: "o", bis: 3.45 }], schwanz: "r",
        w: { kopf: { k: "x-nick", t: 3.45, d: .8 } } })
      // Blase der Nachbarin: Zickzack + Tempo-Striche zittern zusammen; ab 3,45 s ruhige Welle
      + W({ k: "x-pop", t: .1, d: .4 }, fx, 41, W({ k: "x-zitter", t: .4, d: 3 }, bx, by, p(blasePfad(bx, by, 34, 21, fx, 41))
        + W({ k: "x-ab", t: 3.45, d: .3, aus: true }, bx, by, SCHNELL + TEMPO) + W({ k: "x-auf", t: 3.45, d: .4 }, bx, by, LANGSAM)))
      + katze({ armRvon: 1.25, x: nx, y: ny, nina: true, armR: "bremse", armRx: PFOTE, a: "froh", m: "w", bx: 2,
        vorher: [{ a: "punkt", m: "flach", bis: 3.7 }], schwanz: "l", kopfX: TROPFEN,
        w: { armR: [{ k: "x-dreh", t: 1.25, d: .4, r: 45 }, { k: "s22-druck", t: 1.75, d: 1.6, r: 5, ox: ax(23), oy: ay(30) }],
          kopf: [{ fr: 5 }, { k: "x-kipp", t: 1.6, d: .6, r: -5 }] } })
      + blase(nx - 8, ny - 38, nx - 1, ny - 21, schnecke(nx - 8, ny - 38), 1.7, 34, 21);
  })();

  // 23 사랑해요 – Nina und Chang auf der Bank
  S[23] = (() => {
    const nx = 84, ny = 96 - 54 * KS, cx = 121, cy = 96 - 54 * .8;
    return p("M34 96 L166 96") + p("M42 96 L42 106 M158 96 L158 106")
      + katze({ x: cx, y: cy, k: .8, a: "froh", m: "w", bx: -1.5, vorher: [{ a: "punkt", bis: 2.5 }], schwanz: "r",
        w: { kopf: [{ fr: -6 }, { k: "x-kipp", t: 2.5, d: .7, r: 6 }] } })
      + katze({ x: nx, y: ny, nina: true, a: "froh", m: "lachen", bx: 1.5, schwanz: "l",
        w: { ganz: lauf(.1, .8, -10), kopf: [{ fr: 6 }, { k: "x-kipp", t: .8, d: .6, r: -6 }] } })
      + blase(101, 22, 91, 37, W("l-puls", 101, 23, herz(101, 23.5, .58)), 1.5)
      + W([{ k: "x-steig", t: 2.6, d: .9 }, "l-steig"], 128, 16, herz(128, 16, .3, ""))
      + W([{ k: "x-steig", t: 2.9, d: .9 }, "l-steig v1"], 74, 14, herz(74, 14, .26, ""));
  })();

  // 24 잠깐만요 – volle U-Bahn, Nina muss an ihrer Station raus; sie bittet um einen Moment, die Fahrgäste rücken, Nina schlüpft durch die Tür
  S[24] = (() => {
    const nx = 80, ny = 67, nx0 = 26;               // Nina: Endbild in der Tür, Start links davor
    const bx = 132, bx0 = 84, cx = 180, cx0 = 132;  // B steht anfangs in der Tür, C an der Schlaufe daneben
    const tl = 58, tr = 110, tm = (tl + tr) / 2;    // Türrahmen in der Wagenwand
    const gehen = (t, d, dx) => [{ k: "x-geh", t, d, dx }, { k: "x-lauf", t, d }];
    // Linie, die kurz hinter einer vorbeigehenden Katze verschwindet (von … bis s); im Endbild sichtbar
    const verdeckt = (von, bis, d) => W({ k: "x-ab", t: von, d: .05, aus: true }, 0, 0, p(d)) + W({ k: "x-auf", t: bis, d: .05 }, 0, 0, p(d));
    const schlaufe = x => p(`M${x} 9 L${x} 37.5`) + kreis(x, 43, 5.5);
    // Türflügel mit Fenster, im Endbild (offen) unsichtbar: gleiten ab .3 s um 10 zur Seite und blenden dabei aus
    const fenster = x1 => p(`M${x1 + 3} 21 L${x1 + 13} 21 Q${x1 + 16} 21 ${x1 + 16} 24 L${x1 + 16} 42 Q${x1 + 16} 45 ${x1 + 13} 45`
      + ` L${x1 + 3} 45 Q${x1} 45 ${x1} 42 L${x1} 24 Q${x1} 21 ${x1 + 3} 21 Z`);
    const fluegel = (x1, kante, dx) => W([{ k: "x-ab", t: .4, d: .35, aus: true }, { k: "x-geh", t: .3, d: .5, dx }], kante, 30,
      fenster(x1) + p(`M${kante} 15 L${kante} 49`));
    const TUER = p(`M${tl} 19 Q${tl} 15 ${tl + 4} 15 L${tr - 4} 15 Q${tr} 15 ${tr} 19`)
      + verdeckt(2.54, 2.85, `M${tl} 19 L${tl} 50`) + verdeckt(2.46, 2.96, `M${tl} 50 L${tl} 106`)   // Nina mit Blase geht davor vorbei
      + p(`M${tr} 19 L${tr} 50`) + verdeckt(2.21, 2.53, `M${tr} 50 L${tr} 106`)                       // B geht davor vorbei
      + fluegel(tm - 21 - 10, tm - 10, 10) + fluegel(tm + 5 + 10, tm + 10, -10);
    const SENKT = "M23 30 Q21.5 20.5 12 15";       // herabhängender rechter Arm (wie bei armRvon)
    return p("M4 9 L196 9") + schlaufe(cx0 + 24.6) + TUER
      // C hält sich an der Schlaufe, lässt los und rückt ganz nach rechts
      + katze({ x: cx, y: ny, armR: "hoch", ueber: SENKT, a: "froh", m: "w", bx: -2, vorher: [{ a: "punkt", bis: 1.95 }],
        w: { ganz: gehen(2, .55, cx0 - cx), armR: [{ k: "x-ab", t: 2, d: .12, aus: true }, { fr: 8 }], ueber: { k: "x-auf", t: 2, d: .12 },
             kopf: [{ fr: 5 }, { k: "x-kipp", t: 2.6, d: .7, r: -5 }] } })
      // B steht in der Tür, rückt nach, greift die frei gewordene Schlaufe und nickt
      + katze({ armRvon: 2.75, x: bx, y: ny, armR: "hoch", a: "froh", m: "w", bx: -2, vorher: [{ a: "punkt", bis: 1.9 }],
        w: { ganz: gehen(2.12, .55, bx0 - bx), armR: [{ fr: 8 }, { k: "x-dreh", t: 2.75, d: .45, r: 60 }], kopf: { k: "x-nick", t: 2.95, d: .8 } } })
      // Nina: Pfote vor, kleine Verbeugung, dann in die Tür
      + katze({ armRvon: 1.15, x: nx, y: ny, nina: true, armR: "vor", a: "froh", m: "w", bx: 1.5, vorher: [{ a: "punkt", bx: 2, bis: 1.3 }],
        w: { ganz: [{ k: "x-beug", t: 1.3, d: 1.1, sy: .92 }, ...gehen(2.35, .8, nx0 - nx)], armR: [{ fr: -10 }, { k: "x-dreh", t: 1.15, d: .45, r: 45 }] } })
      + W(gehen(2.35, .8, nx0 - nx), nx, ny, nblase(nx, ny, (x, y) => W("l-kriech", x, y, ZEICHEN.pfeil(x, y, "a")), 1.5, { dx: 2, dy: 2, ty: ny - 19 }));
  })();

  // 25 안녕히 계세요 – Nina geht mit ihrer Tasche aus dem Haus der Schwiegereltern, dreht sich um und verbeugt sich; die beiden bleiben und winken
  S[25] = (() => {
    // ---- Verdecken ohne Füllung: Teile einer Linie, die hinter einer Fläche liegen, werden weggelassen ----
    // Punkte entlang eines Pfads (nur M, L, Q; absolute Koordinaten) – eine Punktliste je Teilpfad
    const punkte = (d, n = 40) => {
      const z = d.match(/[MLQ]|-?[\d.]+/g), teile = [];
      let akt, cx, cy, i = 0;
      while (i < z.length) {
        const c = z[i++];
        if (c === "M") { cx = +z[i++]; cy = +z[i++]; teile.push(akt = [[cx, cy]]); }
        else if (c === "L") { const x = +z[i++], y = +z[i++]; for (let s = 1; s <= n; s++) akt.push([cx + (x - cx) * s / n, cy + (y - cy) * s / n]); cx = x; cy = y; }
        else if (c === "Q") {
          const qx = +z[i++], qy = +z[i++], x = +z[i++], y = +z[i++];
          for (let s = 1; s <= n; s++) { const u = s / n, v = 1 - u; akt.push([v * v * cx + 2 * u * v * qx + u * u * x, v * v * cy + 2 * u * v * qy + u * u * y]); }
          cx = x; cy = y;
        }
      }
      return teile;
    };
    const innen = ([x, y], poly) => {
      let a = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) a = !a;
      }
      return a;
    };
    const absolut = (d, x, y, k) => T(p(d), x, y, k).match(/ d="([^"]*)"/)[1];
    const flaeche = (d, x, y, k) => [].concat(...punkte(absolut(d, x, y, k)));
    // zeichnet nur die sichtbaren Stücke von d (absolut); verdeckt = Liste von Flächen (Punktlisten)
    const hinter = (d, verdeckt, c) => punkte(d).flatMap(l => {
      const st = []; let s = null;
      l.forEach(pt => { if (verdeckt.some(f => innen(pt, f))) s = null; else { if (!s) st.push(s = []); s.push(pt); } });
      return st;
    }).filter(s => s.length > 1).map(s => p("M" + s.map(([x, y]) => `${r(x)} ${r(y)}`).join(" L"), c)).join("");

    const ke = .8, ey = 106 - 54 * ke;                 // Schwiegereltern: Ältere-Größe, sitzend auf dem Boden
    const vx = 41, mx = 72;                            // Vater (Brille, halb hinten) · Mutter (Dutt, vorn, winkt zur freien Seite)
    const x1 = 6, x2 = 108, top = 36;                  // Türöffnung
    const nx = 183, ny = 106 - 38 * KS, weg = -30;     // Nina: Endposition (Kopf) · Weg, den sie geht
    const geh = 1.05, um = 1.05, beug = 1.4, auf = 2.4, wink = 2.35;   // Zeitpunkte s
    const gehe = { k: "x-geh", t: 0, d: geh, dx: weg };

    const SITZ = "M-12 15 Q-26 26 -25 44 Q-24 54 0 54 Q24 54 25 44 Q26 26 12 15";
    const mutter = [flaeche(SITZ + " L-12 15", mx, ey, ke), flaeche(KOPF, mx, ey, ke)];
    // Rucksack auf Ninas Rücken, Gurt über der Schulter (Koordinaten der gehkatze, Größe KS)
    const RUCKSACK = T(p("M-34 4.5 L-34 -5 Q-34 -10.5 -27.5 -10.5 Q-21 -10.5 -21 -5 L-21 3.5") + p("M-34 -2.5 Q-27.5 0 -21 -2.5", "d")
      + p("M-21 -6 Q-15 -5 -14 4 L-13.5 9", "d"), nx, ny, KS);
    // Bewegungsstriche hinter Nina, nur solange sie geht
    const STRICHE = p(`M${nx - 45} ${r(ny + 7)} L${nx - 55} ${r(ny + 7)} M${nx - 43} ${r(ny + 15)} L${nx - 57} ${r(ny + 15)}`, "d");

    return p(`M${x1 - 4} ${top + 2} L${(x1 + x2) / 2} ${top - 22} L${x2 + 4} ${top + 2}`)          // Satteldach
      + tuerrahmen(x1, x2, top) + p(`M${x1} ${top + 4} L${x1 + 11} ${top + 9} L${x1 + 11} 101 L${x1} 106`)   // offener Türflügel
      + `<circle class="f" cx="${x1 + 8}" cy="77" r="1.6"/>`
      + p("M2 106 L198 106", "d")                                                                        // Boden
      // Vater: Kopf über katze(), Körper nur dort, wo ihn die Mutter nicht verdeckt
      + katze({ x: vx, y: ey, k: ke, koerper: "keiner", brille: true, a: "froh", bx: 2, vorher: [{ a: "punkt", bis: 2.5 }],
        w: { kopf: { k: "x-nick", t: 2.5, d: .9 } } })
      + hinter(absolut(SITZ, vx, ey, ke), mutter)
      + katze({ armRvon: wink, x: mx, y: ey, k: ke, dutt: true, armR: "wink", a: "froh", bx: 2, vorher: [{ a: "punkt", bis: wink }],
        w: { armR: { k: "x-wink", t: wink, r: 9, d: 1.7 } } })
      + W(gehe, nx, ny, W({ k: "x-zwischen", t: 0, d: geh, aus: true }, nx, ny, STRICHE))
      + W(gehe, nx, ny, RUCKSACK)
      + gehkatze({ x: nx, y: ny, nina: true, a: "froh", m: "lachen", bx: -3, lauf: [0, geh],
        vorher: [{ a: "punkt", m: "w", bx: 3, bis: um }, { a: "punkt", m: "w", bx: -3, bis: beug }, { a: "zu", m: "w", bx: -2, by: 1, bis: auf }],
        w: { ganz: gehe, schwanz: "l-wedel",
          kopf: [{ fr: -8 }, { k: "x-kipp", t: um, d: .5, r: 8 }, { k: "x-hin", t: beug, d: 1.1, r: -6, dx: 0, dy: 3 }, { k: "x-beug", t: beug, d: 1.1, sy: .76 }] } })
      + nblase(nx, ny, null, 1.6, { tx: nx - 4 });
  })();

  // 26 도와드릴까요? – die Schwiegermutter rührt im Topf und balanciert Teller; Nina bietet Hilfe an und nimmt ihr die Teller mit beiden Pfoten ab
  S[26] = (() => {
    const nx = 52, ny = 67, mx = 120, my = 63, mk = .8;
    const TOPF = p("M155 64 L181 64 L180 78 Q180 80 178 80 L158 80 Q156 80 156 78 Z") + p("M155 67.5 L150.5 67.5 M181 67.5 L185.5 67.5");
    const HERD = p("M146 106 L146 80 L190 80 L190 106") + kreis(158, 93, 2.4, "d") + kreis(178, 93, 2.4, "d");
    const KELLE = p("M36.5 -1 L52 1.5");
    // Schürze mit kürzeren Trägern (oben bei y 20 statt 17), damit das Kinn beim Nicken nicht in die Träger stößt
    const SCHUERZE = p("M-10 26 L10 26 L12 46 Q12 48.5 9.5 48.5 L-9.5 48.5 Q-12 48.5 -12 46 Z") + p("M-7 26 L-5.5 20") + p("M7 26 L5.5 20");
    const TROPFEN = p("M-27 -21 Q-23.5 -16.5 -23.5 -14.5 Q-23.5 -11.5 -27 -11.5 Q-30.5 -11.5 -30.5 -14.5 Q-30.5 -16.5 -27 -21 Z", "d");
    // zweite Pfote (Ninas linke), die unter der rechten hinter dem Körper hervorkommt: beide Pfoten zum Gegenüber
    const ZWEITE = "M24.2 33.5 Q27 30.5 31 30.5 Q35.5 30.5 35.5 34.8 Q35.5 39 31 39 Q27.5 39 25 40.5";
    // Stapel aus drei flachen Tellern; cx = Mitte, uy = Unterkante
    const teller = (cx, uy, w = 8.5, h = 2.2, s = 3.4) => {
      const y0 = uy - 2 * s - h;
      return oval(cx, y0, w, h) + [1, 2].map(i => p(`M${r(cx - w)} ${r(y0 + i * s)} Q${r(cx)} ${r(y0 + i * s + 2 * h)} ${r(cx + w)} ${r(y0 + i * s)}`)).join("");
    };
    const uy = 77.8, tn = nx + 33 * .72, tm = mx - 33 * mk;   // Teller: Unterkante; Mitte bei Nina / bei der Schwiegermutter
    return HERD + TOPF
      + dampf(162, 58, "d", 0, 0) + dampf(170, 56, "d", .2, 1) + dampf(178, 58, "d", .4, 2)
      // Schwiegermutter: rührt, hält die Teller, schwitzt; schaut überrascht zu Nina, gibt die Teller ab und nickt froh
      + katze({ x: mx, y: my, k: mk, dutt: true, ueber: SCHUERZE, armR: "ruehr", armRx: KELLE, armL: "trag", a: "froh", m: "lachen", bx: -2,
        vorher: [{ a: "punkt", m: "wellig", bx: 2.5, bis: 1.9 }, { a: "punkt", m: "o", bx: -2, bis: 2.5 }], schwanz: "r",
        kopfX: W({ k: "x-ab", t: 2.4, d: .3, aus: true }, 0, 0, TROPFEN),
        w: { armR: { k: "x-ruehr", t: 0, d: 2.4 }, armL: { k: "x-ab", t: 2.95, d: .2, aus: true }, kopf: { k: "x-nick", t: 3.1, d: .9 } } })
      + W({ k: "x-auf", t: 2.95, d: .2 }, mx, my, T(p("M23 30 Q21.5 20.5 12 15"), mx, my, mk, true))
      // Nina: kommt herein, streckt beide Pfoten hin
      + katze({ armRvon: 1.1, x: nx, y: ny, nina: true, armR: "vor", ueber: ZWEITE, a: "froh", m: "lachen", bx: 2,
        vorher: [{ a: "punkt", m: "w", bis: 1.4 }, { a: "punkt", m: "lachen", bis: 3.2 }], schwanz: "l",
        w: { ganz: lauf(.2, .9, -22), armR: { k: "x-dreh", t: 1.1, d: .45, r: 45 },
          ueber: [{ k: "x-auf", t: 1.1, d: .12 }, { k: "x-dreh", t: 1.1, d: .45, r: 45, ox: nx + 23 * .72, oy: ny + 30 * .72 }] } })
      // Teller: liegen zuerst auf der Pfote der Schwiegermutter und wandern dann in Ninas Pfoten
      + W({ k: "x-geh", t: 2.5, d: .7, dx: r(tm - tn) }, tn, uy, teller(tn, uy))
      + nblase(nx, ny, Z("frage"), 1.5);
  })();

  // 27 진짜요? – die Freundin erzählt eine Neuigkeit; Nina staunt
  S[27] = (() => {
    const nx = 58, ny = 67;
    return katze({ x: 142, y: 67, a: "froh", m: "lachen", bx: -2, schwanz: "r", w: { ganz: { k: "x-hops", t: .3, d: .8 }, kopf: { k: "x-nick", t: 2.7, d: .8 } } })
      + blase(155, 29, 149, 48, stern(155, 29, 1.05), .2, 24, 19)
      + katze({ x: nx, y: ny, nina: true, a: "gross", m: "o", vorher: [{ a: "punkt", m: "w", bx: 2, bis: 1.25 }], schwanz: "l",
        w: { ganz: { k: "x-hops", t: 1.25, d: .8 } } })
      + nblase(nx, ny, Z("fragaus"), 1.4);
  })();

  // 28 배고파요 – Ninas Bauch knurrt, sie hält ihre leere Schale hin; die Schwiegermutter holt aus dem Kühlschrank eine dampfende Schale Reis
  S[28] = (() => {
    const nx = 40, ny = 67, mx = 118, my = 106 - 54 * .8;
    const f1 = 158, f2 = 188, fo = 28, ft = 54;          // Kühlschrank: links, rechts, oben, Trennlinie Gefrierfach
    const AUF = 2.3;                                      // die Kühlschranktür geht auf
    const bauch = { ox: nx, oy: ny + 27 * KS };

    // Kühlschrank: Korpus und Gefrierfach bleiben, die untere Tür schwingt um das rechte Scharnier nach außen auf
    const KORPUS = p(`M${f1} 106 L${f1} ${fo + 4} Q${f1} ${fo} ${f1 + 4} ${fo} L${f2 - 4} ${fo} Q${f2} ${fo} ${f2} ${fo + 4} L${f2} 106`)
      + p(`M${f1} ${ft} L${f2} ${ft}`) + p(`M${f1 + 5} 36 L${f1 + 5} 47`);
    const GRIFF = p(`M${f1 + 5} 60 L${f1 + 5} 74`);
    // Innenraum: Rückwand, zwei Fächer, ein Glas und eine Dose
    const INNEN = p(`M${f1 + 3} ${ft + 3} L${f2 - 3} ${ft + 3} L${f2 - 3} 103 L${f1 + 3} 103 Z`, "d")
      + p(`M${f1 + 3} 71 L${f2 - 3} 71 M${f1 + 3} 87 L${f2 - 3} 87`, "d")
      + p(`M${f1 + 7} 71 L${f1 + 7} 64 L${f1 + 13} 64 L${f1 + 13} 71 M${f1 + 6.5} 64 L${f1 + 13.5} 64`, "d")
      + p(`M${f1 + 17} 87 L${f1 + 17} 81 Q${f1 + 17} 80 ${f1 + 18} 80 L${f1 + 24} 80 Q${f1 + 25} 80 ${f1 + 25} 81 L${f1 + 25} 87`, "d");
    // offene Tür: schmaler Flügel rechts am Scharnier, mit zwei Türfächern
    const FLUEGEL = p(`M${f2} ${ft + 1} L${f2 + 8} ${ft - 2} L${f2 + 8} 104 L${f2} 106`)
      + p(`M${f2 + 1.5} 68 L${f2 + 6.5} 66.8 M${f2 + 1.5} 86 L${f2 + 6.5} 85.2`, "d");

    // Schalen (Koordinaten des rechten Arms „vor“, Pfote bei x 30–36, Oberkante y 17)
    const LEER = 11;                                       // Ninas leere Schale, Radius
    const NINA_SCHALE = T(schale_leer(LEER), 34, r(17 - 1.1 * LEER));
    // volle Schale wie das Zeichen in Ninas Blase (Schale + Reiskuppel), dazu Dampf
    const VOLL = T(p(SCHALE) + p(FUSS) + p(REIS), 34, 6.6, .45)
      + dampf(31, -2, "a", 3.2, 0) + dampf(37.5, -2, "a", 3.4, 1);

    // Knurren: je zwei kurze Schall-Bögen links und rechts neben dem Bauch (Kopf-Koordinaten bei Größe 1)
    const KNURR = p("M-24 32 Q-26.5 37 -24 42", "a") + p("M-29 30 Q-32.5 37 -29 44", "a")
      + p("M24 32 Q26.5 37 24 42", "a") + p("M29 30 Q32.5 37 29 44", "a");
    // Sabbertropfen am Mundwinkel (bleibt im Gesicht, über der Kinnlinie)
    const SABBER = W([{ k: "x-auf", t: .35, d: .3 }, { k: "x-ab", t: 3.3, d: .2, aus: true }], 0, 0,
      p("M3 11 Q5.2 13.6 5.2 14.8 Q5.2 16.4 3.4 16.4 Q1.6 16.4 1.6 14.8 Q1.6 13.6 3 11 Z", "fa"));

    return KORPUS + W({ k: "x-ab", t: AUF, d: .15, aus: true }, f1 + 5, 67, GRIFF)
      + W({ k: "x-auf", t: AUF + .05, d: .3 }, (f1 + f2) / 2, 80, INNEN)
      + W({ k: "x-wachs", t: AUF, d: .4 }, f2, 80, FLUEGEL)
      // leere Schale auf dem Boden – Nina hebt sie bei 1 s auf
      + W({ k: "x-ab", t: 1, d: .12, aus: true }, 76, 100, T(schale_leer(LEER), 76, r(106 - 1.1 * LEER * KS), KS))
      + katze({ x: mx, y: my, k: .8, dutt: true, schuerze: true, armL: "vor", armLx: VOLL, armLvon: 2.9, a: "froh", m: "lachen", bx: -2,
        vorher: [{ a: "punkt", m: "w", bx: -2, bis: 2.1 }, { a: "punkt", m: "w", bx: 2.5, bis: 2.9 }], schwanz: "r",
        w: { ganz: { k: "x-geh", t: 2.8, d: .7, dx: 5 }, armL: { k: "x-dreh", t: 2.9, d: .45, r: -45 } } })
      + katze({ x: nx, y: ny, nina: true, koerper: "schlank", armR: "vorSchlank", armRx: NINA_SCHALE, a: "froh", m: "lecker", bx: 1.5,
        vorher: [{ a: "punkt", m: "o", bx: 2.5, by: 1.5, bis: 1 }, { a: "punkt", m: "o", bx: 2.5, bis: 3.3 }],
        kopfX: SABBER, ueber: KNURR,
        w: { ueber: [{ k: "x-pop", t: .15, d: .4, ...bauch }, { k: "x-zitter", t: .55, d: 1.1, ...bauch }, { k: "l-knurr", ...bauch }],
          armR: [{ k: "x-auf", t: 1, d: .12 }, { k: "x-dreh", t: 1, d: .45, r: 45, ox: nx + 15 * KS, oy: ny + 23 * KS }],
          ganz: { k: "x-hops", t: 3.3, d: .7 } } })
      + nblase(nx, ny, (x, y) => ZEICHEN.schale(x, y), 1.5);
  })();

  // 29 계산해 주세요 – Nina steht vom leer gegessenen Tisch auf und geht mit der Karte zur Kasse; die Kassiererin nickt, der Bon wird gedruckt
  S[29] = (() => {
    // gedämpft (Hintergrund): eine gemeinsame Hülle mit Klasse m, damit Überschneidungen nicht dunkler werden
    const ged = s => `<g class="m">${s}</g>`;

    const nx = 82, ny = 67, x0 = 64, top = 82, ty = 86;   // x0: Ninas Platz direkt neben dem Tisch, nx: vorn an der Kasse
    // Karte hochkant über der Pfote (Arm „vor“), in Akzentfarbe wie der Bon
    const KARTE = p("M29.5 3.5 Q29.5 2 31 2 L37.5 2 Q39 2 39 3.5 L39 14.5 Q39 16 37.5 16 L31 16 Q29.5 16 29.5 14.5 Z", "a") + p("M32.5 2 L32.5 16", "a");
    // Kasse: Geldschublade, schräges Tastenfeld, Kundenanzeige auf dem Stiel
    const KASSE = p("M118 82 L118 72 L152 72 L152 82") + p("M131 77 L139 77", "d")
      + p("M120 72 L124 64 L147 64 L150.5 72") + [128, 132.5, 137, 141.5].map(x => kreis(x, 68, 1.2, "f")).join("")
      + p("M147 64 L147 58") + p("M141 50 L154 50 L154 58 L141 58 Z", "d");
    const BON = p("M126 64 L126 44 L128.5 41.5 L131 44 L133.5 41.5 L136 44 L136 64", "a") + p("M129 48.5 L133 48.5 M129 53.5 L132 53.5 M129 58.5 L133 58.5", "d");
    // gedämpft im Hintergrund: der Tisch nach dem Essen – leere Reisschale, die Stäbchen quer darübergelegt
    // (eine große Schale statt zwei kleiner: zwei Schalen nebeneinander sehen bei 260 px wie eine Brille aus)
    const ESSTISCH = ged(tisch(1, 37, ty) + T(schale_leer(11), 16, ty - 12.1) + p("M3 72 L35 66") + p("M4 74.5 L36 68.5"));
    return ESSTISCH
      + theke(114, 196, top) + W([{ k: "x-druck", t: 2.1, d: 1.4 }, "l-pendel"], 131, 64, BON) + KASSE
      + katze({ x: 176, y: 60, koerper: "tisch", tisch: top, a: "froh", bx: -2, vorher: [{ a: "punkt", bis: 2 }], w: { kopf: { k: "x-nick", t: 2, d: .9 } } })
      + katze({ armRvon: 1, x: nx, y: ny, nina: true, armR: "vor", armRx: KARTE, a: "punkt", m: "lachen", bx: 2, schwanz: "l",
        w: { ganz: [{ k: "x-geh", t: .2, d: .75, dx: x0 - nx }, { k: "x-lauf", t: .2, d: .75 }], armR: { k: "x-dreh", t: 1, d: .45, r: 45 } } })
      + nblase(nx, ny, null, 1.3);
  })();

  // 30 안녕히 주무세요 – abends im Schlafzimmer: die Schwiegereltern liegen im Bett; Nina verbeugt sich (배꼽인사), die beiden schlafen ein
  S[30] = (() => {
    const nx = 66, ny = 67, K = .68;
    // Mondsichel: äußerer Kreis um (cx|cy) mit Radius R (Bögen gehen nicht durch T, darum direkt gerechnet)
    const mond = (cx, cy, R, c) => {
      const ex = r(cx + .5 * R), y1 = r(cy - .8625 * R), y2 = r(cy + .8625 * R), ri = r(.875 * R);
      return p(`M${ex} ${y1} A${R} ${R} 0 1 0 ${ex} ${y2} A${ri} ${ri} 0 0 1 ${ex} ${y1} Z`, c);
    };
    // Geschlossene Augen dünn (für die Brille: dicke Bögen füllen die kleinen Ringe und wirken wie offene Augen)
    const duenn = s => s.replace(/<path d=/g, '<path class="d" d=');
    // Gesichter nacheinander (wie gesichter(), aber mit fertigen Gesichtern): [[inhalt, bis s], …], letztes = Endbild
    const folge = (schritte, ende) => {
      let s = "", von = null;
      schritte.forEach(([inhalt, bis]) => {
        s += von == null ? W({ k: "x-ab", t: bis, d: .2, aus: true }, 0, 0, inhalt)
          : W({ k: "x-zwischen", t: von, d: r(bis - von), aus: true }, 0, 0, inhalt);
        von = bis;
      });
      return s + W({ k: "x-auf", t: von, d: .2 }, 0, 0, ende);
    };
    // Kopf im Bett (gleiche Konstruktion wie katze() mit koerper "keiner"); bei t neigt er sich kurz zu Nina (um das Kinn, bleibt unter der Decke)
    const bettkopf = (x, y, zusatz, gesichter, t) => W({ k: "x-hin", t, d: .9, r: -5 }, x, y + 15 * K, T(p(KOPF) + gesichter + zusatz, x, y, K));

    // Fenster: eckig, mit zwei gerafften Vorhängen; der Mond geht auf
    const FENSTER = p("M85 12 L117 12 Q120 12 120 15 L120 43 Q120 46 117 46 L85 46 Q82 46 82 43 L82 15 Q82 12 85 12 Z")
      + p("M89.5 12.5 Q89.5 26 83 31.5", "d") + p("M112.5 12.5 Q112.5 26 119 31.5", "d");
    // Ninas Pfoten vor dem Bauch zusammen (배꼽인사): beide Arme laufen schräg nach vorn, die Pfoten treffen sich unten in der Mitte
    const ARM = "M21.4 26 Q11 32 4 39.5 Q.8 42.5 2 45 Q3.8 47.8 7.5 45.8 Q16 41.5 24.9 38";
    const NABEL = ARM + " " + ARM.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${-a} ${b}`);
    const verbeug = { t: 1.15, d: 1.3 };
    const zz = (x, y, k, t, v) => W([{ k: "x-steig", t, d: .8, dx: -3 }, `l-zz${v ? " v1" : ""}`], x, y, T(p("M-4 -4 L4 -4 L-4 4 L4 4"), x, y, k));

    return tuer(10, 42, 32, 64)
      + FENSTER + W({ k: "x-auf", t: 0, d: 1 }, 101, 29, mond(103, 29, 8, "a"))
      + p("M128 84 L128 56 Q128 49 135 49 L183 49 Q190 49 190 56 L190 84")
      // Schwiegermutter (Dutt) und Schwiegervater (Brille): schauen zu Nina, lächeln, schlafen ein
      + bettkopf(145, 70, DUTT, folge([[gesicht("punkt", "w", -1.5), 2.2], [gesicht("froh", "w", -1.5), 2.8]], gesicht("zu", "w")), 2.15)
      + bettkopf(173, 70, BRILLE, folge([[gesicht("punkt", "w", -1.5), 2.35], [duenn(gesicht("froh", "w", -1.5)), 2.95]], duenn(gesicht("zu", "w"))), 2.3)
      + p("M124 84 Q141 79 158 83 Q175 79 194 84 L194 96 L124 96 Z") + p("M129 96 L129 106 M189 96 L189 106")
      + zz(160, 38, .8, 3.05, 0) + zz(170, 28, 1.05, 3.3, 1)
      // Nina: Pfoten zusammen, dann eine Verbeugung zu den beiden hin (Augen zu), danach steht sie froh und aufrecht
      + katze({ x: nx, y: ny, nina: true, a: "froh", m: "w", bx: 1.5, schwanz: "r", ueber: NABEL,
        vorher: [{ a: "punkt", bx: 2, bis: 1.15 }, { a: "zu", bx: 1, bis: 2.4 }],
        w: { ueber: { k: "x-steig", t: .35, d: .45, dy: 6 },
          ganz: [{ k: "x-hin", ...verbeug, r: 6 }, { k: "x-beug", ...verbeug, sy: .86 }] } })
      + nblase(nx, ny, (x, y) => mond(x - 1.5, y, 5.2, "fa") + stern(x + 6, y - 3.5, .45, "f"), 1.4);
  })();

  // Baukasten für Entwürfe einzelner Szenen (werkzeuge/standbilder.html?probe=…). Die App selbst braucht ihn nicht.
  if (typeof window !== "undefined") window.BILDER_KIT = {
    r, T, p, kreis, oval, W, glatt, KS, KOPF, KOPF_FLACH, SCHLEIFE, DUTT, BRILLE, SCHUERZE, ARME, BAUCH, BAUCH_RUND, BRUST,
    PFOTEN, SCHWANZ, UNTEN, gesicht, gesichter, katze, gehkatze, blasePfad, blase, nblase, FRAGE, frage, ausruf, HERZ, herz,
    STERN, stern, GA, SCHALE, FUSS, REIS, schale_leer, volle_schale, spirale, bogenpfeil, ZEICHEN, Z, BODEN, tisch, theke,
    tuer, tuerrahmen, markise, tasse, dampf, lauf,
  };

  return S;
})();

// Ablauf jeder Geschichte: spricht = ms bis Ninas Blase erscheint (dann Ton), dauer = ms bis die Geschichte fertig ist (dann .lebt)
const STORY = {
  1: { spricht: 1400, dauer: 3600 }, 2: { spricht: 1600, dauer: 3800 }, 3: { spricht: 1700, dauer: 3800 },
  4: { spricht: 1600, dauer: 3800 }, 5: { spricht: 1500, dauer: 3900 }, 6: { spricht: 1500, dauer: 3600 },
  7: { spricht: 1500, dauer: 3600 }, 8: { spricht: 1400, dauer: 3600 }, 9: { spricht: 1300, dauer: 3700 },
  10: { spricht: 1800, dauer: 4100 }, 11: { spricht: 1600, dauer: 3700 }, 12: { spricht: 1200, dauer: 3400 },
  13: { spricht: 1500, dauer: 3800 }, 14: { spricht: 1400, dauer: 3800 }, 15: { spricht: 1500, dauer: 3600 },
  16: { spricht: 1500, dauer: 3900 }, 17: { spricht: 1500, dauer: 3700 }, 18: { spricht: 1700, dauer: 4000 },
  19: { spricht: 1300, dauer: 3800 }, 20: { spricht: 1500, dauer: 3700 }, 21: { spricht: 1400, dauer: 3600 },
  22: { spricht: 1700, dauer: 4300 }, 23: { spricht: 1500, dauer: 3900 }, 24: { spricht: 1500, dauer: 3800 },
  25: { spricht: 1600, dauer: 4100 }, 26: { spricht: 1500, dauer: 4100 }, 27: { spricht: 1400, dauer: 3600 },
  28: { spricht: 1500, dauer: 4100 }, 29: { spricht: 1300, dauer: 3600 }, 30: { spricht: 1400, dauer: 4100 },
};

const BILDER_CSS = `
.szene .a { stroke: var(--accent); }
.szene .f { fill: currentColor; stroke: none; }
.szene .fa { fill: var(--accent); stroke: none; }
.szene .m { opacity: .35; }
.szene .d { stroke-width: 1.5; }
.szene.mini .d { stroke-width: 3; }
.szene g[class] { transform-box: view-box; }

@media (prefers-reduced-motion: no-preference) {
  .szene.story .x-rein { animation: sz-rein var(--d, 1s) cubic-bezier(.25, .7, .3, 1) var(--t, 0s) both; }
  .szene.story .x-lauf { animation: sz-lauf var(--d, 1s) linear var(--t, 0s) both; }
  .szene.story .x-geh { animation: sz-geh var(--d, 2s) cubic-bezier(.3, .1, .4, 1) var(--t, 0s) both; }
  .szene.story .x-beine { animation: sz-beine var(--d, 2s) linear var(--t, 0s) both; }
  .szene.story .x-pop { animation: sz-pop var(--d, .5s) cubic-bezier(.3, 1.2, .5, 1) var(--t, 0s) both; }
  .szene.story .x-auf { animation: sz-auf var(--d, .4s) ease-out var(--t, 0s) both; }
  .szene.story .x-ab { animation: sz-ab var(--d, .3s) ease-in var(--t, 0s) both; }
  .szene.story .x-zwischen { animation: sz-zwischen var(--d, 1s) linear var(--t, 0s) both; }
  .szene.story .x-steig { animation: sz-steig var(--d, .8s) cubic-bezier(.2, .8, .3, 1) var(--t, 0s) both; }
  .szene.story .x-dreh { animation: sz-dreh var(--d, .5s) cubic-bezier(.3, 1.35, .5, 1) var(--t, 0s) both; }
  .szene.story .x-wink { animation: sz-wink var(--d, 1.6s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-erklaer { animation: sz-erklaer var(--d, 1.5s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-nick { animation: sz-nick var(--d, 1s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-beug { animation: sz-beug var(--d, 1.3s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-schuettel { animation: sz-schuettel var(--d, 1.2s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-hops { animation: sz-hops var(--d, .8s) ease-out var(--t, 0s) both; }
  .szene.story .x-hin { animation: sz-hin var(--d, 2s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-kipp { animation: sz-kipp var(--d, .6s) cubic-bezier(.3, 1.3, .5, 1) var(--t, 0s) both; }
  .szene.story .x-zitter { animation: sz-zitter var(--d, 1s) linear var(--t, 0s) both; }
  .szene.story .x-druck { animation: sz-druck var(--d, 1.4s) steps(7, end) var(--t, 0s) both; }
  .szene.story .x-dreh360 { animation: sz-dreh360 var(--d, .9s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-nochmal { animation: sz-nochmal var(--d, 3.8s) ease-out var(--t, 0s) both; }
  .szene.story .x-schwing { animation: sz-schwing var(--d, 1.6s) ease-out var(--t, 0s) both; }
  .szene.story .x-klopf { animation: sz-klopf var(--d, 1s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-hebsenk { animation: sz-hebsenk var(--d, 3s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-ruehr { animation: sz-ruehr var(--d, 1.5s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-bremse { animation: sz-bremse var(--d, 1.3s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-platz { animation: sz-platz var(--d, 3.4s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-nachvorn { animation: sz-nachvorn var(--d, 3.6s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-puff { animation: sz-puff var(--d, .7s) cubic-bezier(.3, 1.5, .5, 1) var(--t, 0s) both; }
  .szene.story .x-wachs { animation: sz-wachs var(--d, .6s) ease-out var(--t, 0s) both; }
  .szene.story .x-zappel { animation: sz-zappel var(--d, 1.2s) ease-in-out var(--t, 0s) both; }
  .szene.story .x-kneif { animation: sz-kneif var(--d, .9s) ease-in-out var(--t, 0s) both; }

  .szene.lebt .l-dampf { animation: sz-l-dampf 3s ease-in-out infinite; }
  .szene.lebt .l-puls { animation: sz-l-puls 2.2s ease-in-out infinite; }
  .szene.lebt .l-funkel { animation: sz-l-funkel 2.4s ease-in-out infinite; }
  .szene.lebt .l-pendel { animation: sz-l-pendel 3.2s ease-in-out infinite; }
  .szene.lebt .l-zz { animation: sz-l-zz 3.6s ease-in-out infinite; }
  .szene.lebt .l-zappel { animation: sz-l-zappel 2.6s ease-in-out infinite; }
  .szene.lebt .l-knurr { animation: sz-l-knurr 2.6s ease-in-out infinite; }
  .szene.lebt .l-wedel { animation: sz-l-wedel 2s ease-in-out infinite; }
  .szene.lebt .l-kriech { animation: sz-l-kriech 3.2s ease-in-out infinite; }
  .szene.lebt .l-steig { animation: sz-l-steig 3.4s ease-in-out infinite; }
  .szene.lebt .l-tropf { animation: sz-l-tropf 2.6s ease-in infinite; }
  .szene.lebt .l-leucht { animation: sz-l-leucht 2.4s ease-in-out infinite; }
  .szene.lebt .v1 { animation-delay: .7s; }
  .szene.lebt .v2 { animation-delay: 1.4s; }
}

@keyframes sz-rein { from { transform: translate(var(--dx, 0px), var(--dy, 0px)); opacity: 0; } 40% { opacity: 1; } }
@keyframes sz-lauf { 0%, 25%, 50%, 75%, 100% { transform: none; } 12.5%, 37.5%, 62.5%, 87.5% { transform: translateY(-2.5px); } }
@keyframes sz-geh { from { transform: translateX(var(--dx, 0px)); } }
@keyframes sz-beine { 0%, 100% { transform: none; } 12.5%, 62.5% { transform: rotate(calc(16deg * var(--s, 1))); } 37.5%, 87.5% { transform: rotate(calc(-16deg * var(--s, 1))); } }
@keyframes sz-pop { 0% { transform: scale(0); opacity: 0; } 55% { transform: scale(1.1); opacity: 1; } 80% { transform: scale(.97); } 100% { transform: none; opacity: 1; } }
@keyframes sz-auf { from { opacity: 0; } }
@keyframes sz-ab { from { opacity: 1; } to { opacity: 0; } }
@keyframes sz-zwischen { 0% { opacity: 0; } 4%, 96% { opacity: 1; } 100% { opacity: 0; } }
@keyframes sz-steig { from { transform: translate(var(--dx, 0px), var(--dy, 8px)); opacity: 0; } }
@keyframes sz-dreh { from { transform: rotate(var(--r, 60deg)); } }
@keyframes sz-wink { 0% { transform: rotate(var(--r, 70deg)); } 20% { transform: rotate(-16deg); } 36% { transform: rotate(9deg); } 52% { transform: rotate(-16deg); } 68% { transform: rotate(9deg); } 84% { transform: rotate(-5deg); } 100% { transform: none; } }
@keyframes sz-erklaer { 0%, 100% { transform: none; } 20% { transform: rotate(calc(-14deg * var(--s, 1))); } 40% { transform: rotate(calc(6deg * var(--s, 1))); } 60% { transform: rotate(calc(-12deg * var(--s, 1))); } 80% { transform: rotate(calc(5deg * var(--s, 1))); } }
@keyframes sz-nick { 0%, 40%, 80%, 100% { transform: none; } 20%, 60% { transform: translateY(3px); } }
@keyframes sz-beug { 0%, 100% { transform: none; } 30%, 65% { transform: translateY(1px) scaleY(var(--sy, .9)); } }
@keyframes sz-schuettel { 0%, 100% { transform: none; } 15% { transform: rotate(-8deg); } 35% { transform: rotate(8deg); } 55% { transform: rotate(-7deg); } 75% { transform: rotate(5deg); } }
@keyframes sz-hops { 0%, 55%, 88%, 100% { transform: none; } 28% { transform: translateY(-7px); } 72% { transform: translateY(-2.5px); } }
@keyframes sz-hin { 0%, 100% { transform: none; } 22%, 70% { transform: translate(var(--dx, 0px), var(--dy, 0px)) rotate(var(--r, 0deg)); } }
@keyframes sz-kipp { from { transform: rotate(var(--r, 0deg)); } }
@keyframes sz-zitter { 0%, 100% { transform: none; } 10% { transform: translate(-1.2px, .6px); } 20% { transform: translate(1.2px, -.6px); } 30% { transform: translate(-1px, -.6px); } 40% { transform: translate(1px, .6px); } 50% { transform: translate(-1.2px, 0); } 60% { transform: translate(1.2px, .4px); } 70% { transform: translate(-1px, -.4px); } 80% { transform: translate(1px, 0); } 90% { transform: translate(-.6px, .4px); } }
@keyframes sz-druck { from { transform: scaleY(0); } }
@keyframes sz-dreh360 { from { transform: none; } to { transform: rotate(-360deg); } }
@keyframes sz-nochmal { 0% { transform: scale(0); opacity: 0; } 5% { transform: scale(1.1); opacity: 1; } 9%, 40% { transform: none; opacity: 1; } 46%, 77% { transform: scale(0); opacity: 0; } 83% { transform: scale(1.1); opacity: 1; } 88%, 100% { transform: none; opacity: 1; } }
@keyframes sz-schwing { 0%, 100% { transform: none; } 15% { transform: rotate(16deg); } 35% { transform: rotate(-11deg); } 55% { transform: rotate(6deg); } 75% { transform: rotate(-3deg); } }
@keyframes sz-klopf { 0%, 30%, 60%, 90%, 100% { transform: none; } 15%, 45%, 75% { transform: translateY(-2.5px); } }
@keyframes sz-hebsenk { 0%, 100% { transform: none; } 22%, 68% { transform: rotate(var(--r, 60deg)); } }
@keyframes sz-ruehr { 0%, 100% { transform: none; } 12.5%, 62.5% { transform: rotate(9deg); } 37.5%, 87.5% { transform: rotate(-7deg); } }
@keyframes sz-bremse { 0%, 45%, 100% { transform: none; } 22%, 70% { transform: translateY(4px) rotate(4deg); } }
@keyframes sz-platz { 0% { transform: translateX(var(--dx, 0px)); opacity: 0; } 20% { transform: translateX(var(--dx2, 0px)); opacity: 1; } 62% { transform: translateX(var(--dx2, 0px)); } 85%, 100% { transform: none; opacity: 1; } }
@keyframes sz-nachvorn { 0%, 70% { transform: translateX(var(--dx, 0px)); } 100% { transform: none; } }
@keyframes sz-puff { from { transform: scale(.86, .93); } }
@keyframes sz-wachs { from { transform: scaleX(0); } }
@keyframes sz-zappel { 0%, 100% { transform: none; } 20% { transform: rotate(-7deg) scaleX(1.08); } 40% { transform: rotate(6deg) scaleX(.94); } 60% { transform: rotate(-5deg) scaleX(1.05); } 80% { transform: rotate(3deg); } }
@keyframes sz-kneif { 0%, 100% { transform: none; } 30%, 70% { transform: rotate(-6deg) translateY(-1.5px); } }

@keyframes sz-l-dampf { 0%, 100% { transform: none; opacity: 1; } 50% { transform: translateY(-6px); opacity: 0; } 51% { transform: translateY(4px); opacity: 0; } 85% { transform: none; opacity: 1; } }
@keyframes sz-l-puls { 0%, 50%, 100% { transform: none; } 12% { transform: scale(1.18); } 24% { transform: none; } 36% { transform: scale(1.1); } }
@keyframes sz-l-funkel { 0%, 100% { transform: none; opacity: 1; } 50% { transform: scale(.4) rotate(45deg); opacity: .35; } }
@keyframes sz-l-pendel { 0%, 100% { transform: none; } 25% { transform: rotate(4deg); } 75% { transform: rotate(-4deg); } }
@keyframes sz-l-zz { 0%, 100% { transform: none; opacity: 1; } 50% { transform: translate(4px, -7px); opacity: 0; } 51% { transform: translate(-2px, 4px); opacity: 0; } 80% { transform: none; opacity: 1; } }
@keyframes sz-l-zappel { 0%, 100% { transform: none; } 25% { transform: rotate(-4deg) scaleX(1.04); } 50% { transform: none; } 75% { transform: rotate(4deg) scaleX(.97); } }
@keyframes sz-l-knurr { 0%, 40%, 100% { transform: none; } 8% { transform: translateX(-1.2px) scaleX(1.12); } 16% { transform: translateX(1.2px) scaleX(.92); } 24% { transform: translateX(-.8px) scaleX(1.08); } 32% { transform: none; } }
@keyframes sz-l-wedel { 0%, 100% { transform: none; } 50% { transform: rotate(-14deg); } }
@keyframes sz-l-kriech { 0%, 100% { transform: none; } 50% { transform: translateX(1.5px); } }
@keyframes sz-l-steig { 0%, 100% { transform: none; opacity: 1; } 45% { transform: translateY(-7px); opacity: 0; } 46% { transform: translateY(4px); opacity: 0; } 75% { transform: none; opacity: 1; } }
@keyframes sz-l-tropf { 0%, 30% { transform: none; opacity: 1; } 70% { transform: translateY(10px); opacity: 0; } 71% { transform: scale(0); opacity: 0; } 100% { transform: none; opacity: 1; } }
@keyframes sz-l-leucht { 0%, 100% { transform: none; opacity: 1; } 50% { transform: scale(1.12); opacity: .55; } }

/* Szene 6 */
@media (prefers-reduced-motion: no-preference) {
  .szene.story .s6-lehn { animation: s6-lehn var(--d, 1.3s) ease-in-out var(--t, 0s) both; }
}
@keyframes s6-lehn { 0%, 100% { transform: none; } 30%, 65% { transform: skewX(-13deg); } }

/* Szene 11 */
@media (prefers-reduced-motion: no-preference) {
  .szene.lebt .s11-leucht { animation: s11-leucht 2.4s ease-in-out infinite; }
}
/* Listenbild (58×35): Brille und Augen dahinter dünner, Birnen-Glas nicht ganz so dick wie die übrigen Linien */
.szene.mini .s11-brille { stroke-width: 2; }
.szene.mini .s11-auge { stroke-width: 2; }
.szene.mini .s11-birne { stroke-width: 2.6; }
@keyframes s11-leucht { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }

/* Szene 22 */
@media (prefers-reduced-motion: no-preference) {
  .szene.story .s22-druck { animation: s22-druck var(--d, 1.6s) ease-in-out var(--t, 0s) both; }
}
@keyframes s22-druck { 0%, 50%, 100% { transform: none; } 25%, 75% { transform: rotate(var(--r, 8deg)); } }
`;
