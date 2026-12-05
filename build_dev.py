#!/usr/bin/env python3
"""Developer email landing pages (noindex, reached from tracked email links).

Run after build.py:  python3 build.py && python3 build_dev.py
Sources are in src/dev/ (pages, scripts, styles, dev-track.php, model.php). Pages use the site header and the
"Other services" bar, a short footer, no structured data, and are never in the sitemap, llms.txt or menus.
"""
import base64, io, json, re, shutil
import build as B

DEV = B.SRC / "dev"
PACK = B.ROOT / "samples" / "28295d432b2cd9597d4d"   # example report pages and PDFs (one copy in the repo)
PATCHES = B.ROOT / "tools" / "dev-tracking" / "app-shot-patches.json"

PAGES = [
    ("developers-design-audit.html", "Design Audit", "icon-design-audit"),
    ("developers-plot-road-scans.html", "Plot & road scans", "icon-plot-road-scans"),
    ("developers-condition-survey.html", "Condition Survey", "icon-condition-survey"),
    ("developers-qc-plot-records.html", "QC Plot Records", "icon-qc-plot-records"),
    ("developers-she-site.html", "SHE Site", "icon-she-site"),
]
BLURBS = {
    "developers-design-audit.html": "Drawings checked before work starts, with a 3D model of where water would stand.",
    "developers-plot-road-scans.html": "Foundations, slabs and roads measured against the drawings. Five example reports.",
    "developers-condition-survey.html": "A measured 3D record of roads and surroundings before work starts and at handback.",
    "developers-qc-plot-records.html": "Every plot and stage, with photos, NHBC scores and sign-off, on one record.",
    "developers-she-site.html": "Sign-in, inductions, plant checks, accidents and near misses in one app.",
}


def nav(cur):
    here = ' aria-current="page"'
    items = "".join(f'<a href="{s}"{here if s == cur else ""}><span class="dev-ico {i}" aria-hidden="true"></span>{B.esc(n)}</a>'
                    for s, n, i in PAGES)
    home = (f'<a class="home" href="developers.html"{here if cur == "developers.html" else ""}>'
            f'{"All services" if cur == "developers.html" else "&larr; All services"}</a>')
    return (f'<nav class="dev-nav" aria-label="Other services"><div class="wrap">{home}<span class="lbl">Other services</span>'
            f'{items}</div></nav>')


def dev_header(cur):
    """Own header for the developer pages: logo and one button, no main-website menu."""
    btn = "" if cur == "developers-contact.html" else '<a class="btn small" href="developers-contact.html">Book a call</a>'
    return (f'<a class="skip" href="#main">Skip to content</a>\n<header class="site-header dev-head"><div class="wrap head-in">'
            f'<a class="brand" href="developers.html" aria-label="Dimensure – all services">{B.LOGO}</a>{btn}</div></header>')


def cards():
    return '<div class="dev-cards">' + "".join(
        f'<a class="dev-card" href="{s}"><span class="dev-ico big {i}" aria-hidden="true"></span><div><h3>{B.esc(n)}</h3><p>{BLURBS[s]}</p></div></a>'
        for s, n, i in PAGES) + '</div>'


def footer():
    e = B.SITE["email"]
    return (f'<footer class="site-footer"><div class="wrap">\n<div class="foot-top"><a class="brand" href="developers.html" aria-label="Dimensure – all services">{B.LOGO}</a>\n'
            f'<p class="foot-tag">{B.SITE["tagline"]}</p></div>\n<p class="legal"><a href="mailto:{e}">{e}</a> &middot; Dimensure Ltd &middot; '
            f'Company no. 17572991 &middot; <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p>\n</div></footer>')


def page(slug, meta, body):
    body = body.replace("{{DEV_CARDS}}", cards())
    body = re.sub(r"\{\{IMG:([^|}]+)\|([^|}]+)(?:\|(eager))?\}\}", lambda m: B.img(m.group(1), m.group(2), eager=bool(m.group(3))), body)
    return f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{B.esc(meta["title"])}</title>
<meta name="description" content="{B.esc(meta["description"])}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#071820">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png">
{B.FONT_LINK}
<link rel="stylesheet" href="assets/site.css">
<link rel="stylesheet" href="assets/dev.css"><link rel="stylesheet" href="assets/dev-icons.css">
<script src="assets/found.js" defer></script><script src="assets/dev-track.js" defer></script>
</head>
<body>
{dev_header(slug)}
{nav(slug)}
<main id="main">
{body}
{"" if meta.get("no_cta") else B.cta_block(meta)}
</main>
{footer()}
</body>
</html>
'''


def main():
    out = B.OUT
    (out / "assets").mkdir(parents=True, exist_ok=True)
    for f in DEV.iterdir():
        if f.suffix in (".css", ".js"):
            shutil.copy(f, out / "assets" / f.name)
    shutil.copy(DEV / "dev-track.php", out / "dev-track.php")
    shutil.copy(DEV / "model.php", out / "model.php")
    if PACK.exists():
        shutil.copytree(PACK / "v3", out / "images" / "dev" / "reports", dirs_exist_ok=True)
        (out / "downloads" / "dev").mkdir(parents=True, exist_ok=True)
        for f in (PACK / "pdf").glob("DEMO-0*.pdf"):
            shutil.copy(f, out / "downloads" / "dev" / f.name)
    # app screenshots with site and company names replaced: small patches over the originals
    if PATCHES.exists():
        from PIL import Image
        (out / "images" / "dev" / "app").mkdir(parents=True, exist_ok=True)
        for name, p in json.loads(PATCHES.read_text()).items():
            im = Image.open(B.ROOT / "images" / p["src"]).convert("RGB")
            im.paste(Image.open(io.BytesIO(base64.b64decode(p["png"]))).convert("RGB"), (p["x"], p["y"]))
            im.save(out / "images" / "dev" / "app" / f"{name}.webp", quality=82)
    n = 0
    for p in sorted(DEV.glob("developers*.html")):
        raw = p.read_text()
        m = re.match(r"<!--META\s*(\{.*?\})\s*-->\s*", raw, re.S)
        (out / p.name).write_text(page(p.name, json.loads(m.group(1)), raw[m.end():]))
        n += 1
    print(f"Built {n} developer pages (noindex)")


if __name__ == "__main__":
    main()
