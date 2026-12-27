"""Verify the three paperback PDFs. Run with Python 3, PyMuPDF and pypdf."""
import hashlib
import json
import math
import re
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

import pymupdf as fitz
from pypdf import PdfReader


SRC = Path(__file__).resolve().parents[1]/'production/004'
OUT = Path(sys.argv[1]).resolve()
N = 64
W, H, BLEED = 576, 720, 9
SPINE = N * 0.002347 * 72
WRAP = 2 * W + 2 * BLEED + SPINE
TOPICS = [*range(6, 20, 2), *range(24, 36, 2), *range(40, 54, 2)]
EPS = 0.02  # points, allowing for PDF number rounding
BARCODE = fitz.Rect(423, 624.6, 567, 711)  # PyMuPDF uses a top-left origin


def within(box, area):
    x, y, r, b = area
    return box[0] >= x - EPS and box[1] >= y - EPS and box[2] <= r + EPS and box[3] <= b + EPS


def matches(box, expected):
    return all(abs(float(a) - b) < EPS for a, b in zip(box, expected))


def canonical(text):
    # Line wrapping, display capitalization, curly quotes and ligatures can vary.
    text = unicodedata.normalize('NFKC', text).casefold()
    text = text.translate(str.maketrans("‘’“”‐‑–", "''\"\"---"))
    return re.sub(r'[\s\u00ad\u200b]+', '', text)


def check_copy(pages, errors):
    topics = re.split(r'\n\s*\n', (SRC / 'questions.txt').read_text(encoding='utf-8').strip())
    if len(topics) != len(TOPICS):
        errors.append(f'Expected {len(TOPICS)} topics, found {len(topics)}')
    ids, questions = set(), set()
    counts = dict(questions=0, answers=0, activities=0)
    for n, block in zip(TOPICS, topics):
        lines = [s.strip() for s in block.splitlines()]
        if len(lines) != 6 or len(lines[0].split('|')) != 3 or len(lines[-1].split('|')) != 3:
            errors.append(f'Malformed source block at p. {n}')
            continue
        key, _, question = (s.strip() for s in lines[0].split('|'))
        ids.add(key)
        questions.update((canonical(question), canonical(lines[2])))
        for offset, kind, phrase in (
            (0, 'questions', question), (1, 'answers', lines[1]),
            (1, 'questions', lines[2]), (1, 'answers', lines[3]),
            (1, 'activities', lines[4])
        ):
            page = n + offset
            if not phrase or page > len(pages) or canonical(phrase) not in canonical(pages[page - 1]):
                errors.append(f'Interior p. {page} ({key}) missing or altered text: {phrase}')
            else:
                counts[kind] += 1
    if len(questions) != 40 or len(ids) != 20:
        errors.append(f'Found {len(ids)} distinct topics and {len(questions)} distinct questions')
    return {'unique_topics': len(ids), 'unique_questions': len(questions),
            'matched_interior_text': counts, 'topic_pages': TOPICS}


def inspect(kind, expected, errors):
    path = OUT / f'Million_Whys_{kind}.pdf'
    printing = kind != 'Review'
    interior = kind == 'Interior'
    pdf = PdfReader(path)
    if pdf.is_encrypted:
        raise ValueError(f'{path.name} is encrypted')
    if len(pdf.pages) != expected:
        errors.append(f'{kind} expected {expected} pages, found {len(pdf.pages)}')
    if printing and path.stat().st_size > 650_000_000:
        errors.append(f'{kind} exceeds the print file size limit')
    texts, ppi, sizes = [], [], []
    fonts, colors, dimensions = {}, set(), set()
    with fitz.open(path) as doc:
        for n, (raw, page) in enumerate(zip(pdf.pages, doc), 1):
            label = f'{kind} p. {n}'
            if interior:
                w, h = W + BLEED, H + 2 * BLEED
                x = 0 if n % 2 else BLEED
                if not matches(raw.trimbox, [x, BLEED, x + W, BLEED + H]):
                    errors.append(f'{label} incorrect interior TrimBox {list(raw.trimbox)}')
                safe = [(x + 27, BLEED + 27, x + W - 27, BLEED + H - 27)]
            elif kind == 'Cover':
                w, h = WRAP, H + 2 * BLEED
                safe = [(x + 18, BLEED + 18, x + W - 18, BLEED + H - 18)
                        for x in (BLEED, BLEED + W + SPINE)]
            else:
                w = W if n in (1, 2, 34, 35) else 2 * W
                h = H
            if not matches(raw.mediabox, [0, 0, w, h]) or page.rotation or not matches(page.rect, [0, 0, w, h]):
                errors.append(f'{label} expected {w:g} × {h:g} pt, got {list(raw.mediabox)}, rotated {page.rotation}°')
            dimensions.add((round(float(raw.mediabox.width) / 72, 6), round(float(raw.mediabox.height) / 72, 6)))
            text = page.get_text()
            texts.append(text)
            images = page.get_image_info()
            if not text.strip() and not images:
                errors.append(f'{label} has no text or images')
            if not printing:
                continue
            if raw.get('/Annots'):
                errors.append(f'{label} print page has annotations')
            for ref, _, _, name, *_ in page.get_fonts():
                if ref not in fonts:
                    fonts[ref] = name.split('+')[-1]
                    if not ref or not doc.extract_font(ref)[-1]:
                        errors.append(f'{label} unembedded font {name}')
            for im in images:
                colors.add(im['cs-name'])
                if im['cs-name'] != 'DeviceCMYK':
                    errors.append(f"{label} uses {im['cs-name']} image color space")
                a, b, c, d, _, _ = im['transform']
                dpi = min(72 * im['width'] / math.hypot(a, b), 72 * im['height'] / math.hypot(c, d))
                ppi.append(dpi)
                if dpi < 299.99:
                    errors.append(f'{label} effective image resolution {dpi:.2f} ppi')
            blocks = page.get_text('dict', flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)['blocks']
            for block in blocks:
                for line in block.get('lines', []):
                    for span in line['spans']:
                        value = span['text'].strip()
                        if not value:
                            continue
                        box = span['bbox']
                        sizes.append(span['size'])
                        if not any(within(box, area) for area in safe):
                            errors.append(f'{label} unsafe text {value!r} at {[round(x, 2) for x in box]}')
                        if kind == 'Cover' and BARCODE.intersects(fitz.Rect(box)):
                            errors.append(f'{label} text in barcode area: {value!r}')
                        if span['size'] < 6.99 or re.search('[\ufffd\u25a0\x00]', value):
                            errors.append(f"{label} check {span['size']:.2f} pt text {value!r}")
    with path.open('rb') as stream:
        digest = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    summary = {'name': path.name, 'pages': len(texts), 'sheet_sizes_inches': sorted(dimensions),
               'bytes': path.stat().st_size, 'sha256': digest.hexdigest()}
    if printing:
        if not sizes or not fonts or not ppi:
            errors.append(f'{kind} missing text, font resources or illustrations')
        summary.update(fonts=sorted(set(fonts.values())), image_color_spaces=sorted(colors),
                       image_placements=len(ppi), minimum_effective_image_ppi=round(min(ppi, default=0), 2),
                       checked_text_spans=len(sizes), minimum_font_size_pt=round(min(sizes, default=0), 2))
    return summary, texts


def check_play(errors):
    pages_with_star = []
    with fitz.open(OUT/'Million_Whys_Interior.pdf') as doc:
        for n, page in enumerate(doc,1):
            words=page.get_text('words')
            if n not in (1,64):
                if words[-1][4] != str(n):
                    errors.append(f'Interior p. {n} expected page number')
                zone=fitz.Rect(words[-1][:4])+(-11,-10,11,10)
                if any(zone.intersects(fitz.Rect(w[:4])) for w in words[:-1]):
                    errors.append(f'Interior p. {n} text too close to page number')
            for d in page.get_drawings():
                if len(d['items'])==10 and d['type']=='fs' and d['width']>2.7:
                    pages_with_star.append(n)
                    zone=d['rect']+(-1,-1,1,1)
                    if any(zone.intersects(fitz.Rect(w[:4])) for w in words):
                        errors.append(f'Interior p. {n} text too close to star')
        if [p//2 for p in pages_with_star] != list(range(1,32)):
            errors.append('Expected one smiling star per facing pair of pages from 2 to 63')
        keys=' '.join(p.get_text() for p in (doc[59],doc[60]))
        for n in range(2,64,2):
            if f'{n}–{n+1}' not in keys:
                errors.append(f'Star index missing spread starting on p. {n}')
        for n in [13,29,43,49,33,51]:
            if 'Page '+str(n) not in doc[57].get_text():
                errors.append('Missing answer reference to p. '+str(n))
    return {'stars': len(pages_with_star), 'star_pages': pages_with_star, 'quiz_references':6}

def main():
    errors = []
    report = {
        'checked_utc': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'scope': 'Local PDF checks only. Effective image ppi refers to placed print files, including resampled artwork. Visual review, KDP Print Previewer and a physical proof remain separate steps.',
        'trim_inches': [8, 10], 'bleed_inches': 0.125, 'spine_inches': round(SPINE / 72, 6),
        'paper': 'Premium color on white', 'files': [], 'errors': errors
    }
    for kind, count in [('Interior', N), ('Cover', 1), ('Review', 35)]:
        try:
            result, texts = inspect(kind, count, errors)
            report['files'].append(result)
            if kind == 'Interior':
                report['content_checks'] = check_copy(texts, errors)
                report['play_checks'] = check_play(errors)
        except Exception as exc:
            errors.append(f'{kind} inspection failed ({type(exc).__name__}): {exc}')
    report['status'] = 'failed' if errors else 'passed'
    data = json.dumps(report, indent=2, ensure_ascii=False)
    assert all(f['sha256']==hashlib.sha256((OUT/f['name']).read_bytes()).hexdigest() for f in json.loads((SRC/'preflight.json').read_text())['files'])
    print(data)
    return int(bool(errors))


if __name__ == '__main__':
    sys.exit(main())
