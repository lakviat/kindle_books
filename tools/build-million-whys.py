"""Sync the revised, locally exported paperback to the public reader."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1]).resolve()
prod = root/'production/004'
dest = root/'downloads/004'
report = json.loads((src/'Source/preflight.json').read_text())
assert report['status']=='passed'
for f in report['files']:
    local=src/f['name']
    assert local.parent == src and hashlib.sha256(local.read_bytes()).hexdigest()==f['sha256'], f['name']
for name in ['book.json','questions.txt','fact-check.md','manuscript.md','sources.json','preflight.json']:
    (prod/name).write_bytes((src/'Source'/name).read_bytes().rstrip()+b'\n')
shutil.copyfile(src/'Million_Whys_Front_Cover.jpg',dest/'Million_Whys_Front_Cover.jpg')
review=src/'Million_Whys_Review.pdf'
parts=dest/'review'
parts.mkdir(exist_ok=True)
with review.open('rb') as f:
    i=0
    while data:=f.read(2_000_000):
        (parts/f'part-{i:03}').write_bytes(data)
        i+=1
assert len(list(parts.glob('part-*')))==i, 'Review any stale parts before deploying'
subprocess.run([sys.executable,root/'tools/pack-downloads.py','one-million-whys','004',
                src/'Million_Whys_Interior.pdf',src/'Million_Whys_Cover.pdf'],check=True)
subprocess.run([sys.executable,root/'tools/million-reader.py',review],check=True)
