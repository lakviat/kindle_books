"""Build the integrity manifest for every pair of original print PDFs."""
import argparse,hashlib,json,zlib
from pathlib import Path
base=Path(__file__).resolve().parent.parent
chunk=2000000
ap=argparse.ArgumentParser()
ap.add_argument('book_id')
ap.add_argument('number')
ap.add_argument('interior',type=Path)
ap.add_argument('cover',type=Path)
a=ap.parse_args()
assert a.number.isdigit() and len(a.number)==3
target=base/'files.js'
prefix='const PRINT_FILES = '
entries=json.loads(target.read_text().removeprefix(prefix).rstrip(';\n')) if target.exists() else {}
new=[]
for kind,src in [('interior',a.interior),('cover',a.cover)]:
 data=src.read_bytes()
 assert data.startswith(b'%PDF-') and src.name.isascii() and src.suffix.lower()=='.pdf'
 folder=base/'downloads'/a.number/kind
 folder.mkdir(exist_ok=True,parents=True)
 parts=0
 for start in range(0,len(data),chunk):
  part=folder/('part-%03d'%parts)
  expected=data[start:start+chunk]
  if not part.exists() or part.read_bytes()!=expected:part.write_bytes(expected)
  parts+=1
 assert len(list(folder.glob('part-*')))==parts,'Review any old extra chunks before publishing'
 new.append(dict(kind=kind,name=src.name,base=folder.relative_to(base).as_posix(),bytes=len(data),parts=parts,sha256=hashlib.sha256(data).hexdigest(),crc=zlib.crc32(data)))
entries[a.book_id]=new
target.write_text(prefix+json.dumps(entries,indent=2)+';\n')
