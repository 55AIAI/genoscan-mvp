"""Package only the public viewer and its public, synthetic evidence."""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
destination = ROOT / "output" / "site"
destination.mkdir(parents=True, exist_ok=True)
shutil.copy2(ROOT / "index.html", destination / "index.html")
for name in ("app", "assets", "v1", "v2"):
    shutil.copytree(ROOT / name, destination / name, dirs_exist_ok=True)
(destination / ".nojekyll").touch()
print(destination)
