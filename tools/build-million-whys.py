"""Rebuild Book 004 from its manuscript, licensed fonts, and original illustrations.

Python dependencies: reportlab, pypdf, pymupdf, pillow. No external service calls.
"""
from pathlib import Path
import hashlib, json, math, re
from io import BytesIO
from xml.sax.saxutils import escape
from PIL import Image, ImageDraw
import pymupdf as fitz
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import CMYKColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'production/004'
OUT = ROOT / 'downloads/004'
TMP = SRC / 'output'
PREV = ROOT / 'assets/million-r1'
for p in (OUT, TMP, PREV): p.mkdir(parents=True, exist_ok=True)
B = json.loads((SRC/'book.json').read_text())
TOPICS = B['topics']
W,H = 576,720
BLEED = 9
PW,PH = 585,738
SPINE = 40 * .002347 * 72
ARTSIZE = 4.15 * 72
for name,file in [('Body','nunito-400.ttf'),('Bold','nunito-700.ttf'),('Display','fredoka-600.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(SRC/'fonts'/file)))

def color(s):
    s=s.lstrip('#');r,g,b=[int(s[i:i+2],16)/255 for i in (0,2,4)]
    k=1-max(r,g,b)
    return CMYKColor(0 if k==1 else (1-r-k)/(1-k),0 if k==1 else (1-g-k)/(1-k),0 if k==1 else (1-b-k)/(1-k),k)

CREAM=color('FFF7E8');WHITE=color('FFFFFF');INK=CMYKColor(0,0,0,.88)
TEAL=color('146B68');CORAL=color('C84E3F');GOLD=color('E7AC32');BLUE=color('24658C')
PALETTE={'teal':(TEAL,color('E5F1E8')),'coral':(CORAL,color('FBE9DE')),
         'gold':(color('886018'),color('FFF0C9')),'blue':(BLUE,color('E5F0F6'))}
IMAGES={};IMAGE_AUDIT=[];BLOCKS=[];PAGES=[]
for a in sorted((SRC/'art').glob('*.png')):
    im=Image.open(a).convert('CMYK')
    data=BytesIO();im.save(data,format='JPEG',quality=96,subsampling=0)
    IMAGES[a.stem]=ImageReader(BytesIO(data.getvalue()))
    IMAGE_AUDIT.append({'asset':a.name,'pixels':list(im.size),'max_placed_inches':4.15,'minimum_effective_ppi':round(min(im.size)/4.15,2)})

C=None;PAGE=0
def rect(x,top,w,h,fill,radius=0):
    C.setFillColor(fill)
    if radius:C.roundRect(x,H-top-h,w,h,radius,fill=1,stroke=0)
    else:C.rect(x,H-top-h,w,h,fill=1,stroke=0)

def text(s,x,top,width,size=20,font='Body',fill=INK,leading=None,align=0,maxh=None):
    leading=leading or size*1.3
    style=ParagraphStyle('p',fontName=font,fontSize=size,leading=leading,textColor=fill,alignment=align,splitLongWords=False)
    p=Paragraph(escape(s).replace('\n','<br/>'),style)
    _,height=p.wrap(width,1000)
    if maxh is not None:assert height<=maxh+.1,(PAGE,s,height,maxh)
    assert top+height<=H-24,(PAGE,'page overflow',s,top+height)
    p.drawOn(C,x,H-top-height)
    if PAGE:BLOCKS.append({'page':PAGE,'text':s,'x':x,'top':top,'width':width,'height':height,'size':size})
    return top+height

def art(name,x,top,size=ARTSIZE):
    assert size<=ARTSIZE+.01
    C.drawImage(IMAGES[name],x,H-top-size,width=size,height=size)

def badge(label,x,top,width,fill=TEAL):
    rect(x,top,width,27,fill,13)
    text(label,x+8,top+6,width-16,10.5,'Bold',WHITE,leading=13,align=1,maxh=15)

def start(number,label,chapter='Start exploring',fill=CREAM,**meta):
    global PAGE
    PAGE=number
    C.saveState()
    # Odd pages bleed at the outside right; even pages at the outside left.
    C.translate(0 if number%2 else BLEED,BLEED)
    rect(-BLEED,-BLEED,W+2*BLEED,H+2*BLEED,fill)
    PAGES.append({'type':'story','id':f'page-{number}','number':number,'label':label,'chapter':chapter,**meta})

def end(footer=True):
    if footer:
        C.setStrokeColor(color('DBD6C8'));C.setLineWidth(.6);C.line(44,49,532,49)
        text('ONE MILLION WHYS',44,680,350,8.5,'Bold',TEAL,leading=11)
        text(str(PAGE),492,675,40,12,'Bold',TEAL,align=2,leading=16)
    C.restoreState();C.showPage()

def new_canvas(path,size):
    c=canvas.Canvas(str(path),pagesize=size,pageCompression=1,invariant=1,initialFontName='Body',initialFontSize=12,enforceColorSpace='CMYK')
    c.setTitle(B['title']+' - '+B['subtitle']);c.setAuthor(B['author']);c.setSubject('Original illustrated nonfiction for ages 3-7. Review proof.');return c

def title_art(cover=False):
    text('NORA BOOKS  /  LITTLE DISCOVERIES',48,35,480,10.5,'Bold',TEAL,align=1)
    text('ONE MILLION',30,67,516,47,'Display',TEAL,leading=52,align=1)
    text('WHYS',30,115,516,91,'Display',CORAL,leading=100,align=1)
    badge('READ TOGETHER  ·  AGES 3–7',181,221,214,TEAL)
    art('cover',(W-ARTSIZE)/2,265)
    text('32 Little Questions',44,583,488,23,'Bold',TEAL,align=1,leading=28)
    text('for Big Curious Minds',44,613,488,23,'Bold',TEAL,align=1,leading=28)
    text('NORA BOOKS',44,666,488,13,'Bold',CORAL,align=1,leading=17)

C=new_canvas(TMP/'interior-unboxed.pdf',(PW,PH))
start(1,'Title page');title_art();end(False)
start(2,'A note for grown-ups')
text('For the grown-ups',48,56,480,33,'Display',TEAL)
y=text('Little questions make room for big conversations.',48,111,472,22,'Bold',leading=29)
y=text('Read a little at a time. Let your child point, guess, repeat, and change their mind. Younger children can enjoy the pictures and your voice; older children can try the words and explain an idea back to you.',48,y+22,472,18,leading=25)
y=text('Explore safely together',48,y+28,472,21,'Bold',TEAL)
y=text('Observe the sky without looking at the Sun. Stay indoors during storms. Watch wildlife from a distance, leave plants and animals undisturbed, and keep children away from unsupervised water. All outdoor noticing is for a child with a grown-up.',48,y+13,472,16,leading=22)
text('One Million Whys\n32 Little Questions for Big Curious Minds\nNora Books · First edition, 2026',48,505,472,12,'Bold',leading=17)
text('Original text and illustrations developed with generative AI; edited and arranged by Nora Books. Illustrations are stylized and are not to scale. Facts are simplified for young readers. Sources for further reading appear on page 39.',48,569,472,11.5,leading=16)
text('© 2026 Nora Books. Rights reserved to the extent applicable.\nTypography: Nunito and Fredoka, licensed under the SIL Open Font License.',48,627,472,9.5,leading=13)
end()
start(3,'How to wonder together')
text('A million whys\nstart with one.',48,55,480,39,'Display',TEAL,leading=44)
text('You may have a million whys.\nHere are 32 places to start.',48,162,480,23,'Bold',CORAL,leading=30)
for n,(title,body) in enumerate([
    ('LOOK','Let the picture catch your eye. Name something you notice.'),
    ('WONDER','Read the big question. Say what you think before turning to the answer.'),
    ('DISCOVER','Read the answer and the “One more why” together. Try the noticing idea.')]):
    top=261+n*111
    rect(48,top,48,48,PALETTE[['blue','coral','teal'][n]][1],24)
    text(str(n+1),48,top+8,48,24,'Display',TEAL,align=1)
    text(title,117,top,400,14,'Bold',TEAL)
    text(body,117,top+25,400,17.5,leading=23,maxh=70)
text('There is always another wonderful thing to notice.',48,611,480,18,'Bold',CORAL,leading=24)
end()
for part in range(2):
    start(4+part,'Find a question '+str(part+1),'Contents')
    text('Find a question',48,51,480,33,'Display',TEAL)
    text('Start anywhere. Come back anytime.',48,98,480,16,'Body')
    for row,t in enumerate(TOPICS[part*8:part*8+8]):
        idx=part*8+row;top=150+row*62;accent,pale=PALETTE[t['color']]
        rect(48,top,480,54,pale,9)
        text(t['name'],62,top+7,386,16,'Bold',accent,leading=19)
        text(t['question'].removeprefix('Why '),62,top+29,386,11.5,leading=15)
        text(str(6+2*idx),456,top+14,56,21,'Display',accent,align=2,leading=26)
    end()

for i,t in enumerate(TOPICS):
    n=6+i*2;accent,pale=PALETTE[t['color']]
    search=f"{2*i+1}. {t['question']} {t['answer']}\n{2*i+2}. {t['bonus_question']} {t['bonus_answer']}"
    meta={'range':f'Questions {2*i+1}–{2*i+2}','searchText':search}
    start(n,t['question'],t['group'],**meta)
    rect(0,0,W,13,accent)
    text(t['group'].upper()+'  /  '+str(i+1).zfill(2),48,49,480,11,'Bold',accent)
    # Long questions use a slightly smaller size, never less than 31 points.
    size=34 if len(t['question'])<45 else 31
    text(t['question'],48,88,480,size,'Display',accent,leading=size*1.12,maxh=132)
    art(t['id'],(W-ARTSIZE)/2,238)
    text(t['caption'],64,561,448,20,'Bold',accent,leading=25,align=1,maxh=75)
    end()
    start(n+1,t['name']+' · Answers',t['group'],fill=pale,**meta)
    text('HERE’S WHY',48,48,480,11,'Bold',accent)
    y=text(t['answer'],48,82,480,21,'Body',INK,leading=28,maxh=196)
    y+=24
    C.setStrokeColor(accent);C.setLineWidth(1.4);C.line(48,H-y,105,H-y)
    y+=18
    text('ONE MORE WHY',48,y,480,11,'Bold',accent);y+=27
    y=text(t['bonus_question'],48,y,480,24,'Display',accent,leading=28,maxh=84)
    y=text(t['bonus_answer'],48,y+12,480,18.5,'Body',INK,leading=25,maxh=150)
    assert y<=498,(n+1,'answer collides with noticing',y)
    rect(48,520,480,96,WHITE,15)
    text('LET’S NOTICE',65,535,446,10.5,'Bold',accent)
    text(t['notice'],65,558,446,16,'Body',leading=21,maxh=50)
    text(t['word']+'  /  '+t['definition'],48,631,480,11.5,'Bold',accent,leading=15,maxh=30)
    end()

start(38,'Your wonder walk','Keep wondering')
text('Take a wonder walk',48,55,480,34,'Display',TEAL)
text('Choose a safe place with a grown-up.\nA window can be your starting place, too.',48,109,480,20,leading=27)
items=[('LOOK UP','Find a cloud, a patch of sky, or the Moon. Never look at the Sun.'),
       ('LOOK DOWN','Notice a shadow, a fallen leaf, or a shiny trail. Leave living things where they are.'),
       ('LISTEN','Be still for a moment. Name a sound that is near and one that is far away.'),
       ('LOOK AGAIN','Choose one thing. Describe its color, shape, size, and movement.')]
for i,(title,body) in enumerate(items):
    top=205+i*99;accent,pale=PALETTE[['blue','teal','gold','coral'][i]]
    rect(48,top,480,83,pale,14)
    text(title,65,top+12,445,11,'Bold',accent)
    text(body,65,top+35,445,16.5,leading=21,maxh=44)
text('Tell someone what surprised you.',48,628,480,19,'Bold',TEAL)
end()
start(39,'Keep exploring · Sources','For grown-ups')
text('Keep exploring',48,52,480,34,'Display',TEAL)
text('For grown-ups: science behind the whys',48,101,480,17,'Bold',CORAL)
text('These organizations offer useful starting points for learning more. The explanations in this book are original summaries. The organizations do not endorse this book.',48,135,480,14,leading=20)
refs=[('SKY, MOON & SHADOWS','NASA Space Place: “Why Is the Sky Blue?”\nNASA Science: “Moon Phases” and “Moonlight”\nspaceplace.nasa.gov · science.nasa.gov'),
      ('RAINBOWS & CHANGING WATER','NOAA NESDIS: “What Causes a Rainbow?”\nUSGS Water Science School: “Evaporation and the Water Cycle”\nnesdis.noaa.gov · usgs.gov/water-science-school'),
      ('PLANTS, INSECTS & ANIMALS','Kew: “Why do leaves change colour in autumn?”\nSmithsonian Gardens: “About Butterflies”\nCornell Lab: “How Feathers Are Built”\nkew.org · gardens.si.edu · academy.allaboutbirds.org'),
      ('SHELLS, BUBBLES & SOUND','San Diego Zoo: “Turtle and Tortoise”\nNatural History Museum: “For the love of snails and slugs”\nExploratorium: “Bubble Tray” and sound exhibits\nanimals.sandiegozoo.org · nhm.ac.uk · exploratorium.edu')]
for i,(title,body) in enumerate(refs):
    top=220+i*104
    text(title,48,top,480,10.5,'Bold',TEAL)
    text(body,48,top+22,480,12.5,leading=17,maxh=75)
text('Source pages checked December 2026. Full fact-check notes accompany the publisher’s production files.',48,639,480,9.5,leading=12,maxh=24)
end()
start(40,'Keep asking why','Keep wondering')
text('The world is full\nof wonderful whys.',48,57,480,37,'Display',TEAL,leading=43)
art('cover',(W-ARTSIZE)/2,188)
text('Notice something.\nShare an idea.\nKeep asking why.',48,523,480,28,'Display',CORAL,align=1,leading=37)
end()
C.save()
reader=PdfReader(TMP/'interior-unboxed.pdf');writer=PdfWriter()
for i,page in enumerate(reader.pages,1):
    x=0 if i%2 else BLEED
    page.trimbox=RectangleObject([x,BLEED,x+W,BLEED+H])
    page.bleedbox=RectangleObject([0,0,PW,PH])
    writer.add_page(page)
writer.add_metadata({'/Title':B['title'],'/Author':B['author'],'/Subject':B['subtitle']})
interior=OUT/'One_Million_Whys_Interior.pdf'
with interior.open('wb') as f:writer.write(f)

def back_art():
    text('Little questions.\nBig discoveries.',48,62,480,40,'Display',TEAL,leading=45)
    text('Why is the sky blue? Why are bubbles round? Why does the Moon seem to change shape?',48,181,480,22,'Bold',CORAL,leading=29)
    text('Open a bright world of 32 questions, friendly explanations, and things to notice together. From raindrops to butterfly wings, everyday wonders become the beginning of a conversation.',48,292,480,19,leading=27)
    badge('PICTURE-LED  ·  READ-ALOUD  ·  AGES 3–7',48,427,332)
    art('cover',48,476,172)
    text('NORA BOOKS',48,665,260,14,'Bold',TEAL)
    # KDP supplies the barcode. Keep this 2 x 1.2 inch area completely clear.
    rect(414,615.6,144,86.4,WHITE)

PAGE=0
cover=OUT/'One_Million_Whys_Cover.pdf'
C=new_canvas(cover,(2*W+SPINE+2*BLEED,PH))
C.setFillColor(CREAM);C.rect(0,0,2*W+SPINE+2*BLEED,PH,fill=1,stroke=0)
C.setFillColor(TEAL);C.rect(BLEED+W,0,SPINE,PH,fill=1,stroke=0)
C.saveState();C.translate(BLEED,BLEED);back_art();C.restoreState()
C.saveState();C.translate(BLEED+W+SPINE,BLEED);title_art(True);C.restoreState();C.save()

# Trimmed screen proof: front, the 40 single interior pages, then back.
idoc=fitz.open(interior);cdoc=fitz.open(cover);review=fitz.open()
frontclip=fitz.Rect(BLEED+W+SPINE,BLEED,BLEED+2*W+SPINE,BLEED+H)
backclip=fitz.Rect(BLEED,BLEED,BLEED+W,BLEED+H)
page=review.new_page(width=W,height=H);page.show_pdf_page(page.rect,cdoc,0,clip=frontclip)
for i in range(40):
    x=0 if (i+1)%2 else BLEED
    page=review.new_page(width=W,height=H);page.show_pdf_page(page.rect,idoc,i,clip=fitz.Rect(x,BLEED,x+W,BLEED+H))
page=review.new_page(width=W,height=H);page.show_pdf_page(page.rect,cdoc,0,clip=backclip)
review.set_metadata({'title':B['title']+' - Review copy','author':B['author'],'subject':'Screen review with covers. Use the separate interior and cover PDFs for KDP.'})
review.save(OUT/'One_Million_Whys_Review.pdf',garbage=4,deflate=True)
for i,page in enumerate(review):
    pix=page.get_pixmap(matrix=fitz.Matrix(2,2),colorspace=fitz.csRGB,alpha=False)
    im=Image.frombytes('RGB',[pix.width,pix.height],pix.samples)
    im.save(PREV/f'{i:03}.webp',quality=90,method=6)
    if i==0:
        pix=page.get_pixmap(matrix=fitz.Matrix(300/72,300/72),colorspace=fitz.csRGB,alpha=False)
        Image.frombytes('RGB',[pix.width,pix.height],pix.samples).save(OUT/'One_Million_Whys_Front_Cover.jpg',quality=95,dpi=(300,300))
for batch in range(3):
    indices=list(range(batch*16,min((batch+1)*16,42)))
    sheet=Image.new('RGB',(4*240,math.ceil(len(indices)/4)*320),'#d5d6d0');draw=ImageDraw.Draw(sheet)
    for j,i in enumerate(indices):
        im=Image.open(PREV/f'{i:03}.webp');im.thumbnail((224,280))
        x=(j%4)*240+8;y=(j//4)*320+7
        sheet.paste(im,(x,y));draw.text((x,y+286),('Front cover' if i==0 else 'Back cover' if i==41 else 'Page '+str(i)),fill='black')
    sheet.save(TMP/f'contact-{batch+1}.jpg',quality=90)

# Searchable catalog metadata uses the exact rendered page text.
for p in PAGES:
    p.setdefault('searchText',review[p['number']].get_text().strip())
digest=hashlib.sha256(interior.read_bytes()).hexdigest()
catalog={'id':'one-million-whys','title':B['title'],'subtitle':B['subtitle'],'author':B['author'],
 'size':'8 × 10 in','language':'English','ageRange':B['age_range'],'interiorCount':40,
 'design':{'status':'pending'},'production':{'status':'proof_review'},
 'printProof':{'portrait':True,'version':'million1','extension':'webp','sizes':['8x10'],'directory':'assets/million-r1','dpi':302,'assetVersion':digest[:12]},
 'reviewBrief':{'href':'production/004/review.html','label':'Pricing, production notes and download files'},
 'publication':{'editions':[{'format':'Paperback','status':'not_submitted','price':'$14.99 US proposed','trimSize':'8 × 10 in'}],
 'nextStep':'Review all 40 pages and both covers. Proposed: premium color on white paper, 8 × 10 inches, bleed. Estimated US royalty $4.79 per sale before ads and taxes. Complete KDP Previewer and a physical proof before publishing; disclose AI-generated text and illustrations.'},
 'pages':[{'type':'cover','id':'front-cover','label':'Front cover','chapter':'Front cover'}]+PAGES+[{'type':'back','id':'back-cover','label':'Back cover','chapter':'Back cover'}]}
(ROOT/'million.js').write_text('// Book 004 - complete original review proof; not submitted to KDP.\nBOOKS.push('+json.dumps(catalog,ensure_ascii=False,indent=2)+');\n')
(SRC/'layout-audit.json').write_text(json.dumps({'images':IMAGE_AUDIT,'text_blocks':BLOCKS,'interior_inches':[PW/72,PH/72],'cover_inches':[(2*W+SPINE+2*BLEED)/72,PH/72],'spine_inches':SPINE/72},ensure_ascii=False,indent=2)+'\n')
md=['# '+B['title'],'',B['subtitle'],'','By '+B['author'],'','Audience: '+B['age_range']+'; read aloud together.','']
for i,t in enumerate(TOPICS):
    md += ['## '+t['name'], '',f"### {2*i+1}. {t['question']}",'',t['answer'],'',f"### {2*i+2}. {t['bonus_question']}",'',t['bonus_answer'],'','**Notice:** '+t['notice'],'','**Word:** '+t['word']+' - '+t['definition'],'','Source keys: '+', '.join(t['sources']),'']
(SRC/'manuscript.md').write_text('\n'.join(md))
print(json.dumps({'interior':str(interior),'cover':str(cover),'pages':len(idoc),'preview_pages':len(review),'min_image_ppi':min(x['minimum_effective_ppi'] for x in IMAGE_AUDIT),'spine_inches':SPINE/72},indent=2))
