#!/usr/bin/env python3
"""Nimmt alle Sätze aus saetze.js mit einer Microsoft-Neuralstimme auf.

Einmalig:   pip install edge-tts
Dann:       python3 werkzeuge/audio.py

Erzeugt pro Satz zwei Aufnahmen und die Zeitpunkte jeder Silbe (für das Mitleuchten):
  audio/001.mp3          normales Tempo
  audio/langsam/001.mp3  langsam
  audio/zeiten.json      {"1": {"n": [ms, …], "l": [ms, …]}, …}  – Start jeder Silbe

Es werden nur Sätze neu aufgenommen, deren Text (oder Stimme/Tempo) sich geändert hat.
audio/texte.json merkt sich, was zuletzt aufgenommen wurde. Übrige alte Dateien werden gelöscht.
"""
import asyncio
import json
import re
from pathlib import Path

import edge_tts

STIMME = "ko-KR-SunHiNeural"    # Alternativen: ko-KR-InJoonNeural (m), ko-KR-HyunsuMultilingualNeural (m)
TEMPI = {"n": "-10%", "l": "-40%"}  # normal: etwas langsamer als üblich; langsam: zum genauen Hinhören

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "audio"
ORDNER = {"n": AUDIO, "l": AUDIO / "langsam"}
MERKER = AUDIO / "texte.json"
ZEITEN = AUDIO / "zeiten.json"

silben = lambda s: re.findall(r"[가-힣]", s)


def saetze():
    js = (ROOT / "saetze.js").read_text(encoding="utf-8")
    return re.findall(r'ko:\s*"([^"]+)"', js)


def silbenzeiten(text, grenzen):
    """Verteilt die Silben jedes Wortes gleichmäßig über dessen Dauer (Millisekunden)."""
    zeiten = []
    for wort, start, dauer in grenzen:
        s = silben(wort)
        zeiten += [round(start + i * dauer / len(s)) for i in range(len(s))]
    if len(zeiten) != len(silben(text)):          # passt nicht? → gleichmäßig über die ganze Sprechzeit
        a = grenzen[0][1]
        e = grenzen[-1][1] + grenzen[-1][2]
        n = len(silben(text))
        zeiten = [round(a + i * (e - a) / n) for i in range(n)]
    return zeiten


async def aufnehmen(nr, text, art, sem):
    async with sem:
        ziel = ORDNER[art] / f"{nr:03d}.mp3"
        com = edge_tts.Communicate(text, STIMME, rate=TEMPI[art], boundary="WordBoundary")
        grenzen = []
        with open(ziel, "wb") as f:
            async for teil in com.stream():
                if teil["type"] == "audio":
                    f.write(teil["data"])
                elif teil["type"] == "WordBoundary":
                    grenzen.append((teil["text"], teil["offset"] / 1e4, teil["duration"] / 1e4))
        print(f"{nr:03d} {art}  {text}")
        return nr, art, silbenzeiten(text, grenzen)


async def main():
    for o in ORDNER.values():
        o.mkdir(parents=True, exist_ok=True)
    texte = saetze()
    alt = json.loads(MERKER.read_text(encoding="utf-8")) if MERKER.exists() else {}
    gleich = alt.get("stimme") == STIMME and alt.get("tempi") == TEMPI
    alte_texte = alt.get("texte", {}) if gleich else {}
    zeiten = json.loads(ZEITEN.read_text(encoding="utf-8")) if ZEITEN.exists() and gleich else {}

    sem = asyncio.Semaphore(4)
    jobs = [
        aufnehmen(nr, text, art, sem)
        for nr, text in enumerate(texte, 1)
        for art in TEMPI
        if alte_texte.get(str(nr)) != text
        or not (ORDNER[art] / f"{nr:03d}.mp3").exists()
        or art not in zeiten.get(str(nr), {})
    ]
    for nr, art, z in await asyncio.gather(*jobs):
        zeiten.setdefault(str(nr), {})[art] = z

    # Aufräumen: Aufnahmen von Sätzen, die es nicht mehr gibt
    for o in ORDNER.values():
        for datei in o.glob("*.mp3"):
            if not datei.stem.isdigit() or not 1 <= int(datei.stem) <= len(texte):
                datei.unlink()
    zeiten = {k: zeiten[k] for k in sorted(zeiten, key=int) if 1 <= int(k) <= len(texte)}

    ZEITEN.write_text(json.dumps(zeiten, separators=(",", ":")), encoding="utf-8")
    MERKER.write_text(
        json.dumps({"stimme": STIMME, "tempi": TEMPI,
                    "texte": {str(nr): t for nr, t in enumerate(texte, 1)}},
                   ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    print(f"Fertig: {len(jobs)} Aufnahmen neu, {len(texte)} Sätze insgesamt.")


if __name__ == "__main__":
    asyncio.run(main())
