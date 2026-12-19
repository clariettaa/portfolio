"""
Genera le versioni ridimensionate delle foto e il file js/data.js.

Uso (dalla cartella del sito):
    python tools/build-images.py

Cosa fa:
  1. Per ogni foto in images/<categoria>/*.webp crea
       images/_sm/<categoria>/<nome>.webp   (640 px di larghezza)  -> griglie, preview
       images/_md/<categoria>/<nome>.webp   (1280 px di larghezza) -> griglie su schermi retina
     L'originale resta com'è e si usa solo nella vista a schermo intero.
     Le versioni già aggiornate vengono saltate.
  2. Ridimensiona images/myself.webp in images/myself-1600.webp.
  3. Scrive js/data.js con l'elenco delle foto per categoria e le loro
     dimensioni (larghezza/altezza), così le pagine non devono scaricare
     le immagini solo per conoscerne le proporzioni.

Per aggiungere foto: mettile in images/<categoria>/ e rilancia lo script.
Ordine: alfabetico/numerico. Per un ordine personalizzato crea
images/<categoria>/order.txt con un nome file per riga (quelli non
elencati vengono aggiunti in fondo).
"""
import json
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "images"

# Categorie nell'ordine in cui compaiono in Projects, con il titolo mostrato.
CATEGORIES = [
    ("landscape", "LANDSCAPE"),
    ("street", "STREET"),
    ("portraits", "PORTRAITS"),
    ("backstage", "BACKSTAGE"),
    ("fashion", "FASHION"),
    ("commercial", "COMMERCIAL"),
    ("fine-art", "FINE ART"),
]

# Categorie mescolate nella griglia infinita di Gallery.
GALLERY = ["landscape", "street", "portraits", "fine-art"]

# Foto che compaiono al passaggio del mouse nella home.
HOME_HERO = [
    "fine-art/fine-art-13", "fine-art/fine-art-01", "fine-art/fine-art-02",
    "portraits/portraits-13", "fine-art/fine-art-03", "fine-art/fine-art-04",
    "fine-art/fine-art-05", "portraits/portraits-22", "fine-art/fine-art-06",
    "fine-art/fine-art-07", "portraits/portraits-02", "fine-art/fine-art-08",
    "fine-art/fine-art-09", "portraits/portraits-21", "fine-art/fine-art-10",
    "fine-art/fine-art-11", "fine-art/fine-art-12",
]

SIZES = {"_sm": 640, "_md": 1280}
QUALITY = 80


def natural_key(s):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", s)]


def resize(src: Path, dst: Path, width: int):
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return False
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        if im.width > width:
            h = round(im.height * width / im.width)
            im = im.resize((width, h), Image.LANCZOS)
        im.save(dst, "WEBP", quality=QUALITY, method=6)
    return True


def ordered_files(folder: Path):
    files = sorted((p for p in folder.glob("*.webp")), key=lambda p: natural_key(p.name))
    order_file = folder / "order.txt"
    if not order_file.exists():
        return files
    wanted = [l.strip() for l in order_file.read_text(encoding="utf-8").splitlines() if l.strip()]
    by_name = {p.name: p for p in files}
    out = [by_name.pop(n) for n in wanted if n in by_name]
    return out + [p for p in files if p.name in by_name]


def main():
    data = {"categories": [], "gallery": GALLERY, "hero": HOME_HERO}
    made = 0
    for cat, title in CATEGORIES:
        folder = IMAGES / cat
        items = []
        for f in ordered_files(folder):
            with Image.open(f) as im:
                w, h = im.size
            for sub, width in SIZES.items():
                made += resize(f, IMAGES / sub / cat / f.name, width)
            items.append([f.stem, w, h])
        data["categories"].append({"id": cat, "title": title, "images": items})
        print(f"{cat:12s} {len(items):3d} foto")

    me = IMAGES / "myself.webp"
    if me.exists():
        made += resize(me, IMAGES / "myself-1600.webp", 1067)

    out = ROOT / "js" / "data.js"
    out.parent.mkdir(exist_ok=True)
    out.write_text(
        "/* File generato da tools/build-images.py — non modificarlo a mano.\n"
        "   Ogni foto: [nome, larghezza, altezza] dell'originale. */\n"
        "window.SITE_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"\n{made} immagini generate/aggiornate, scritto {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
