"""Build the public restaurant site from an explicit runtime allowlist."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist'
FOLDERS = ('assets', 'table', 'photo-tour', 'panorama-tour', 'home', 'showcase', 'homepage-preview')
EXTENSIONS = {'.html', '.css', '.js', '.mjs', '.json', '.jpg', '.jpeg', '.png', '.webp', '.svg', '.pdf', '.ico', '.woff', '.woff2', '.glb', '.bin'}
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()
for name in ('index.html', 'restaurant.html'):
    shutil.copy2(ROOT / name, OUT / name)
for folder in FOLDERS:
    for source in (ROOT / folder).rglob('*'):
        relative = source.relative_to(ROOT)
        if not source.is_file() or source.suffix.lower() not in EXTENSIONS:
            continue
        if 'qa' in relative.parts or any(p.startswith('.') for p in relative.parts):
            continue
        target = OUT / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
# Ship only the three compressed soundscapes used in the tour.
for track in ('room.mp3', 'lake.mp3', 'street.mp3'):
    shutil.copy2(ROOT / 'panorama-tour' / track, OUT / 'panorama-tour' / track)
(OUT / '.nojekyll').touch()

class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.ids = set()
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids, f'Duplicate id: {attrs["id"]}'
            self.ids.add(attrs['id'])
        self.urls.extend(attrs[k] for k in ('src', 'href') if k in attrs)

for relative in ('showcase/index.html', 'homepage-preview/index.html', 'panorama-tour/index.html', 'restaurant.html'):
    path = OUT / relative
    parser = References()
    parser.feed(path.read_text())
    for url in parser.urls:
        parsed = urlsplit(url)
        if parsed.scheme or parsed.netloc:
            continue
        if parsed.path:
            asset = (path.parent / unquote(parsed.path)).resolve()
            assert asset.is_relative_to(OUT.resolve()) and asset.exists(), f'Missing asset: {relative}: {url}'
        elif parsed.fragment:
            assert parsed.fragment in parser.ids, f'Missing anchor: {relative}: {url}'

scene = json.loads((OUT / 'panorama-tour/scene.json').read_text())
assert len(scene['tables']) == 20, 'Expected 20 restaurant tables'
def check_json_assets(value):
    if isinstance(value, dict):
        for item in value.values(): check_json_assets(item)
    elif isinstance(value, list):
        for item in value: check_json_assets(item)
    elif isinstance(value, str) and value.lower().endswith(('.jpg', '.png', '.webp', '.pdf')):
        assert (OUT / 'panorama-tour' / value).exists(), f'Missing scene asset: {value}'
check_json_assets(scene)
check_json_assets(json.loads((OUT / 'panorama-tour/menu.json').read_text()))
assert 'Попробовать выбор стола' in (OUT / 'showcase/index.html').read_text()
files = [p for p in OUT.rglob('*') if p.is_file()]
print(f'Validated {len(files)} public files ({sum(p.stat().st_size for p in files)/1024/1024:.1f} MiB).')
