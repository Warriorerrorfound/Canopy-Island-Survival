"""Build the portable, single-file version of Canopy."""
from pathlib import Path

root = Path(__file__).resolve().parent
page = (root / "index.html").read_text(encoding="utf-8")
css = (root / "style.css").read_text(encoding="utf-8")
page = page.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + css + "\n</style>")
for name in ("engine.js", "world.js", "characters.js", "animals.js", "audio.js", "items.js", "cinema-data.js", "cinema-audio.js", "intro.js", "game.js"):
    source = (root / name).read_text(encoding="utf-8").replace("</script", "<\\/script")
    page = page.replace(f'<script src="{name}"></script>', "<script>\n" + source + "\n</script>")
(root / "Canopy.html").write_text(page, encoding="utf-8")
print("Built Canopy.html")
