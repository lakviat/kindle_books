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
