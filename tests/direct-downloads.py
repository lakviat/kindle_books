"""Verify standalone downloads locally or from the deployed GitHub Pages site."""
import hashlib
import io
import json
import re
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://lakviat.github.io/kindle_books/"
LIVE = "--live" in sys.argv

def fetch(path, version, max_bytes):
    if not LIVE:
        return (ROOT / path).read_bytes()
    url = SITE + str(path) + "?v=" + version
    for wait in [0, 5, 15, 30]:
        time.sleep(wait)
        try:
            with urllib.request.urlopen(url, timeout=70) as resp:
                data = resp.read(max_bytes + 1)
            if len(data) > max_bytes:
                raise ValueError("Oversize file " + url)
            return data
        except OSError:
            if wait == 30:
                raise

def verify(pair):
    assert len(pair) == 2 and all(item.get("direct") for item in pair)
    assert [x["kind"] for x in pair] == ["interior", "cover"]
    folder = Path(pair[0]["base"]).parent
    assert re.fullmatch(r"downloads/[0-9]{3}", str(folder))
    files = {}
    for item in pair:
        name = item["name"]
        assert re.fullmatch(r"[A-Za-z0-9_-]+[.]pdf", name)
        assert Path(item["base"]) == folder / item["kind"]
        data = fetch(folder / name, item["sha256"][:12], item["bytes"])
        assert len(data) == item["bytes"] and data.startswith(b"%PDF-"), name
        assert hashlib.sha256(data).hexdigest() == item["sha256"], name
        files[name] = data
        print("Verified", name, len(data), "bytes")
    bundle = pair[0]["name"].split("_Interior")[0] + "_Print_Files.zip"
    version = "-".join(item["sha256"][:12] for item in pair)
    payload = fetch(folder / bundle, version, sum(map(len, files.values())) + 8192)
    with zipfile.ZipFile(io.BytesIO(payload)) as z:
        assert sorted(z.namelist()) == sorted(files)
        for name, data in files.items():
            assert z.getinfo(name).file_size == len(data)
            assert z.read(name) == data
    print("Verified ZIP and both extracted copies", bundle)

manifest = (ROOT / "files.js").read_text().removeprefix("const PRINT_FILES = ").strip().rstrip(";")
books = json.loads(manifest)
assert all(f.get("direct") for f in books["midnight-cookie-express"])
for files in books.values():
    if any(f.get("direct") for f in files):
        verify(files)

# Book 004 shares the reader's part loader. Check the same assets on the deployed site.
def verify_reader():
    from concurrent.futures import ThreadPoolExecutor
    root = Path("production/004")
    report = json.loads((ROOT / root / "preflight.json").read_text())
    expected = {item['name']: item for item in report['files']}
    pair = books['one-million-whys']
    for item in pair:
        assert expected[item["name"]]["sha256"] == item["sha256"]
    files = pair + [dict(expected["Million_Whys_Review.pdf"], base="downloads/004/review")]
    tag = files[-1]["sha256"][:12]
    for path in ["million.js","production/004/review.html","production/004/download.js","production/004/preflight.json"]:
        assert fetch(path,tag,200000) == (ROOT/path).read_bytes(),path
    def preview(i):
        path = f"assets/million-r2/{i:03}.webp"
        assert fetch(path,tag,2000000) == (ROOT/path).read_bytes(),path
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(preview,range(66)))
        for item in files:
            digest=hashlib.sha256()
            paths=[item['base']+f"/part-{i:03}" for i in range((item['bytes']+1999999)//2000000)]
            for part in pool.map(lambda p: fetch(p,item['sha256'][:12],2000000),paths):
                digest.update(part)
            assert digest.hexdigest()==item['sha256'],item["name"]
            print("Verified",item["name"],item['bytes'],"bytes")
    print("Verified Book 004 reader, review page and all 66 images", "live" if LIVE else "locally")

verify_reader()
