"""Content and print-geometry checks for Book 004. Run after building the PDFs."""
from pathlib import Path
import hashlib, json, re
import pymupdf as fitz
from pypdf import PdfReader

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'production/004';OUT=ROOT/'downloads/004'
B=json.loads((SRC/'book.json').read_text())
normalize=lambda s:re.sub(r'\s+',' ',s).strip()
report={'checked':'2026-12-25','status':'passed','scope':'Automated print and content checks; visual review performed separately. Not KDP acceptance.','files':[]}
for kind,count,size in [('Interior',40,(585,738)),('Cover',1,(1176.75936,738))]:
    path=OUT/f'One_Million_Whys_{kind}.pdf'
    pdf=PdfReader(path);doc=fitz.open(path)
    assert not pdf.is_encrypted
    assert len(pdf.pages)==count
    fonts=set();ppi=[];text_spans=0
    for i,(page,rendered) in enumerate(zip(pdf.pages,doc),1):
        assert abs(float(page.mediabox.width)-size[0])<.001
        assert abs(float(page.mediabox.height)-size[1])<.001
        assert not page.get('/Annots'),(kind,i,'annotation')
        for fontref in page['/Resources']['/Font'].values():
            font=fontref.get_object();descriptor=font.get('/FontDescriptor')
            assert descriptor,(kind,i,'missing font descriptor')
            assert any(k in descriptor for k in ['/FontFile','/FontFile2','/FontFile3'])
            fonts.add(str(font['/BaseFont']).split('+')[-1])
        for im in rendered.get_image_info():
            assert im['cs-name']=='DeviceCMYK',im['cs-name']
            a,b,c,d,_,_=im['transform'];width=(a*a+b*b)**.5;height=(c*c+d*d)**.5
            actual=min(im['width']*72/width,im['height']*72/height)
            assert actual>=300,actual
            ppi.append(actual)
        if kind=='Interior':
            trim_x=0 if i%2 else 9
            assert abs(float(page.trimbox.width)-576)<.001 and abs(float(page.trimbox.height)-720)<.001
            for block in rendered.get_text('dict')['blocks']:
                for line in block.get('lines',[]):
                    for span in line['spans']:
                        x0,y0,x1,y1=span['bbox'];x0-=trim_x;x1-=trim_x;y0-=9;y1-=9
                        assert x0>=27 and x1<=549 and y0>=27 and y1<=693,(i,'unsafe text bounds',span['text'],(x0,y0,x1,y1))
                        assert '\ufffd' not in span['text'] and '\u25a0' not in span['text']
                        text_spans+=1
    assert len(fonts)==3,(kind,'Expected distinct regular, bold, and display fonts',fonts)
    report['files'].append({'name':path.name,'pages':count,'page_inches':[round(float(pdf.pages[0].mediabox.width)/72,6),round(float(pdf.pages[0].mediabox.height)/72,6)],'fonts_embedded':sorted(fonts),'image_color_space':'DeviceCMYK','minimum_effective_image_ppi':round(min(ppi),2),'checked_text_spans':text_spans,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size})
interior=fitz.open(OUT/'One_Million_Whys_Interior.pdf')
assert len(B['topics'])==16
questions=[]
for i,t in enumerate(B['topics']):
    left=normalize(interior[5+2*i].get_text());right=normalize(interior[6+2*i].get_text())
    assert normalize(t['question']) in left,(i,'main question missing')
    for key in ['answer','bonus_question','bonus_answer','notice']:
        assert normalize(t[key]) in right,(i,key,'missing')
    questions.extend([t['question'],t['bonus_question']])
assert len(set(questions))==32
review=fitz.open(OUT/'One_Million_Whys_Review.pdf')
assert len(review)==42
assert all(abs(p.rect.width-576)<.001 and abs(p.rect.height-720)<.001 for p in review)
assert len(list((ROOT/'assets/million-r1').glob('*.webp')))==42
report['content_checks']={'unique_questions':32,'complete_answers':32,'noticing_activities':16,'review_pages_including_covers':42,'preview_images':42}
report['remaining_before_publication']=['Owner review and approval','KDP Print Previewer with exact premium-color, white-paper, 8 x 10, bleed settings','ISBN assignment and KDP barcode placement','AI-generated text and image disclosure','Physical proof for color, trim and readability','Recheck current pricing and royalty calculation']
(SRC/'preflight.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
