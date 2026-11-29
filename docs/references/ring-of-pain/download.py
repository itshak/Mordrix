"""Download reference screenshots for local design research; never ship these assets."""
from pathlib import Path
from urllib.request import urlretrieve
ROOT = Path(__file__).resolve().parent / "local"
ROOT.mkdir(exist_ok=True)
SOURCES = {
    "07-combat-hud.jpg": "https://www.gamegrin.com/assets/games/ring-of-pain/screenshots/ring-of-pain-screenshot-6.jpg",
    "05-stat-bar.jpg": "https://blog-uploads.eneba.games/uploads/2024/12/image-9.jpeg",
    "06-reward.jpg": "https://cdn.mobygames.com/screenshots/18522911-ring-of-pain-windows-finders-keepers-a-guaranteed-room-where-owl.jpg",
    "01-encounter.jpg": "https://cdn.cloudflare.steamstatic.com/steam/apps/998740/ss_852825088636f3af186d58092bf4d27219fb0295.1920x1080.jpg",
    "02-loot.jpg": "https://cdn.akamai.steamstatic.com/steam/apps/998740/ss_5ddd9b06b70a30eaf5be17befef8e2ef09ceb993.1920x1080.jpg",
    "03-creatures.jpg": "https://images.igdb.com/igdb/image/upload/t_original/sc65bp.jpg",
    "04-combat.jpg": "https://cdn.cloudflare.steamstatic.com/steam/apps/998740/ss_ac4e03bf21619de70fac3def5179dfff0f5b66e9.1920x1080.jpg",
}
for name, url in SOURCES.items():
    urlretrieve(url, ROOT / name)
    print(ROOT / name)
