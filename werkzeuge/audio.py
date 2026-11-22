#!/usr/bin/env python3
"""Erzeugt audio/001.mp3 … audio/100.mp3 aus saetze.js mit einer Microsoft-Neuralstimme.

Einmalig:   pip install edge-tts
Dann:       python3 werkzeuge/audio.py

Es werden nur Sätze neu aufgenommen, deren Text (oder Stimme/Tempo) sich geändert hat.
audio/texte.json merkt sich, was zuletzt aufgenommen wurde.
"""
import asyncio
import json
import re
from pathlib import Path

import edge_tts

STIMME = "ko-KR-SunHiNeural"   # Alternativen: ko-KR-InJoonNeural (m), ko-KR-HyunsuMultilingualNeural (m)
TEMPO = "-10%"                 # etwas langsamer als normal – gut zum Nachsprechen

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "audio"
MERKER = AUDIO / "texte.json"


def saetze():
    js = (ROOT / "saetze.js").read_text(encoding="utf-8")
    return re.findall(r'ko:\s*"([^"]+)"', js)


async def aufnehmen(nr, text, sem):
    async with sem:
        ziel = AUDIO / f"{nr:03d}.mp3"
        await edge_tts.Communicate(text, STIMME, rate=TEMPO).save(str(ziel))
        print(f"{nr:03d}  {text}")


async def main():
    AUDIO.mkdir(exist_ok=True)
    texte = saetze()
    alt = json.loads(MERKER.read_text(encoding="utf-8")) if MERKER.exists() else {}
    gleich = alt.get("stimme") == STIMME and alt.get("tempo") == TEMPO
    alte_texte = alt.get("texte", {}) if gleich else {}

    sem = asyncio.Semaphore(4)
    jobs = [
        aufnehmen(nr, text, sem)
        for nr, text in enumerate(texte, 1)
        if alte_texte.get(str(nr)) != text or not (AUDIO / f"{nr:03d}.mp3").exists()
    ]
    await asyncio.gather(*jobs)

    MERKER.write_text(
        json.dumps({"stimme": STIMME, "tempo": TEMPO,
                    "texte": {str(nr): t for nr, t in enumerate(texte, 1)}},
                   ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    print(f"Fertig: {len(jobs)} neu aufgenommen, {len(texte)} Sätze insgesamt.")


if __name__ == "__main__":
    asyncio.run(main())
