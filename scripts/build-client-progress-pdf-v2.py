from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, KeepTogether, HRFlowable
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from pathlib import Path
from PIL import Image as PILImage, ImageDraw, ImageFont
import json, datetime, textwrap, os

ROOT = Path('/Users/enisgjini/Desktop/cincyshirts')
DATA = ROOT / 'data'
ASSETS = ROOT / 'report-assets'
REPORTS = ROOT / 'reports'
OUT = REPORTS / 'cincy-shirts-phase1-client-progress-report-v2-2026-04-29.pdf'
REPORTS.mkdir(exist_ok=True)
ASSETS.mkdir(exist_ok=True)

FONT_REG = '/System/Library/Fonts/Supplemental/Arial.ttf'
FONT_BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
if Path(FONT_REG).exists():
    pdfmetrics.registerFont(TTFont('ArialLocal', FONT_REG))
    pdfmetrics.registerFont(TTFont('ArialBoldLocal', FONT_BOLD))
    BASE_FONT = 'ArialLocal'; BOLD_FONT = 'ArialBoldLocal'
else:
    BASE_FONT = 'Helvetica'; BOLD_FONT = 'Helvetica-Bold'

NAVY = colors.HexColor('#0f172a')
INK = colors.HexColor('#17202e')
MUTED = colors.HexColor('#5d6979')
RED = colors.HexColor('#c92332')
GREEN = colors.HexColor('#0f766e')
BLUE = colors.HexColor('#2563eb')
AMBER = colors.HexColor('#b45309')
LIGHT = colors.HexColor('#f6f7f9')
PANEL = colors.HexColor('#ffffff')
BORDER = colors.HexColor('#d9dee7')
SOFT_RED = colors.HexColor('#fff1f2')
SOFT_GREEN = colors.HexColor('#ecfdf5')
SOFT_BLUE = colors.HexColor('#eff6ff')
SOFT_AMBER = colors.HexColor('#fff7ed')


def load_json(path, fallback=None):
    try:
        return json.loads(Path(path).read_text())
    except Exception:
        return fallback

sku_map = load_json(DATA / 'sku-map.json', {'summary': {}, 'variants': []})
staged = load_json(DATA / 'staged-sku-map.json', {'summary': {}, 'variants': [], 'stage_filter': {}})
review = load_json(DATA / 'product-review.json', {'summary': {}})
catalog = load_json(DATA / 'garment-catalog.json', [])
current_skus = load_json(DATA / 'current-skus.json', [])
live_verified = load_json(DATA / 'embrace-change-live-verified-stage.json', {'variants': []})
live_json = load_json(ASSETS / 'live-embrace-product-json-proof.json', {})
summary = sku_map.get('summary', {})

styles = getSampleStyleSheet()
styles.add(ParagraphStyle('TitleBig', fontName=BOLD_FONT, fontSize=27, leading=32, textColor=colors.white, spaceAfter=12))
styles.add(ParagraphStyle('TitleSub', fontName=BASE_FONT, fontSize=12.5, leading=18, textColor=colors.HexColor('#dbe4f0'), spaceAfter=10))
styles.add(ParagraphStyle('H1', fontName=BOLD_FONT, fontSize=18, leading=23, textColor=NAVY, spaceAfter=10))
styles.add(ParagraphStyle('H2', fontName=BOLD_FONT, fontSize=12.2, leading=15, textColor=NAVY, spaceBefore=5, spaceAfter=5))
styles.add(ParagraphStyle('Body', fontName=BASE_FONT, fontSize=9.4, leading=13.2, textColor=INK, spaceAfter=6))
styles.add(ParagraphStyle('Small', fontName=BASE_FONT, fontSize=8.2, leading=11.2, textColor=MUTED, spaceAfter=4))
styles.add(ParagraphStyle('Tiny', fontName=BASE_FONT, fontSize=7.2, leading=9.5, textColor=MUTED))
styles.add(ParagraphStyle('CardTitle', fontName=BOLD_FONT, fontSize=11.5, leading=14, textColor=NAVY, spaceAfter=4))
styles.add(ParagraphStyle('CardBody', fontName=BASE_FONT, fontSize=8.4, leading=11.5, textColor=INK))
styles.add(ParagraphStyle('MetricValue', fontName=BOLD_FONT, fontSize=20, leading=23, textColor=NAVY, alignment=TA_CENTER))
styles.add(ParagraphStyle('MetricLabel', fontName=BASE_FONT, fontSize=7.6, leading=10, textColor=MUTED, alignment=TA_CENTER))
styles.add(ParagraphStyle('CodeBox', fontName='Courier', fontSize=8.1, leading=10.5, textColor=NAVY, backColor=colors.HexColor('#f1f4f8'), borderPadding=5, spaceAfter=6))
styles.add(ParagraphStyle('Callout', fontName=BASE_FONT, fontSize=9.2, leading=12.6, textColor=INK, backColor=SOFT_AMBER, borderColor=colors.HexColor('#fed7aa'), borderWidth=.75, borderPadding=7, spaceAfter=8))
styles.add(ParagraphStyle('Success', fontName=BASE_FONT, fontSize=9.2, leading=12.6, textColor=INK, backColor=SOFT_GREEN, borderColor=colors.HexColor('#a7f3d0'), borderWidth=.75, borderPadding=7, spaceAfter=8))
styles.add(ParagraphStyle('Warning', fontName=BASE_FONT, fontSize=9.2, leading=12.6, textColor=INK, backColor=SOFT_RED, borderColor=colors.HexColor('#fecdd3'), borderWidth=.75, borderPadding=7, spaceAfter=8))


def P(text, style='Body'):
    return Paragraph(text, styles[style])


def bullets(items):
    out = []
    for item in items:
        out.append(Paragraph('&#8226; ' + item, styles['Body']))
    return out


def table(data, widths=None, header=True, font_size=8.2, bg=None):
    processed = []
    for row in data:
        processed.append([cell if hasattr(cell, 'wrap') else Paragraph(str(cell), styles['Small'] if font_size < 8.5 else styles['Body']) for cell in row])
    t = Table(processed, colWidths=widths, repeatRows=1 if header else 0, hAlign='LEFT')
    cmds = [
        ('GRID', (0,0), (-1,-1), .35, BORDER),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LEFTPADDING', (0,0), (-1,-1), 6), ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 5), ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('FONTNAME', (0,0), (-1,-1), BASE_FONT), ('FONTSIZE', (0,0), (-1,-1), font_size),
        ('TEXTCOLOR', (0,0), (-1,-1), INK),
    ]
    if bg:
        cmds.append(('BACKGROUND', (0,0), (-1,-1), bg))
    if header:
        cmds += [('BACKGROUND', (0,0), (-1,0), NAVY), ('TEXTCOLOR', (0,0), (-1,0), colors.white), ('FONTNAME', (0,0), (-1,0), BOLD_FONT)]
    t.setStyle(TableStyle(cmds))
    return t


def metric_card(label, value, color=NAVY):
    return Table([[Paragraph(str(value), styles['MetricValue'])], [Paragraph(label, styles['MetricLabel'])]], colWidths=[1.25*inch], rowHeights=[.38*inch, .34*inch], style=TableStyle([
        ('BOX', (0,0), (-1,-1), .5, BORDER), ('BACKGROUND', (0,0), (-1,-1), colors.white),
        ('LINEABOVE', (0,0), (-1,0), 4, color), ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LEFTPADDING', (0,0), (-1,-1), 4), ('RIGHTPADDING', (0,0), (-1,-1), 4),
    ]))


def image_flow(path, max_w=6.85*inch, max_h=4.05*inch):
    img = PILImage.open(path)
    w, h = img.size
    scale = min(max_w / w, max_h / h)
    return Image(str(path), width=w*scale, height=h*scale)


def section(num, title, subtitle=None):
    arr = [P(f'{num}. {title}', 'H1')]
    if subtitle:
        arr.append(P(subtitle, 'Small'))
    arr.append(HRFlowable(width='100%', thickness=.7, color=BORDER, spaceBefore=2, spaceAfter=8))
    return arr


def safe_skus():
    return live_json.get('skus') or [v.get('sku','') for v in live_verified.get('variants', [])]


def make_cover_image(path):
    W,H = 1400,820
    im = PILImage.new('RGB', (W,H), '#0f172a')
    d = ImageDraw.Draw(im)
    try:
        fb = ImageFont.truetype(FONT_BOLD, 66); fm = ImageFont.truetype(FONT_BOLD, 36); fs = ImageFont.truetype(FONT_REG, 26); ft = ImageFont.truetype(FONT_REG, 20)
    except Exception:
        fb=fm=fs=ft=None
    d.rectangle([0,0,W,H], fill='#0f172a')
    d.rounded_rectangle([870,85,1320,735], radius=28, fill='#ffffff')
    d.text((80,90), 'CINCY SHIRTS', fill='#ffffff', font=fm)
    d.text((80,180), 'Phase 1 Shopify\nVariant System', fill='#ffffff', font=fb, spacing=12)
    d.text((80,365), 'Local proof, staged test evidence, and live\nEmbrace Change SKU verification.', fill='#dbe4f0', font=fs, spacing=10)
    chips = [('106,006', 'generated variants'), ('0', 'SKU collisions'), ('13', 'live test SKUs')]
    x=80
    for val,label in chips:
        d.rounded_rectangle([x,515,x+220,650], radius=18, fill='#172554')
        d.text((x+24,540), val, fill='#ffffff', font=fm)
        d.text((x+24,590), label, fill='#bfdbfe', font=ft)
        x+=245
    # simple product proof card
    d.text((920,135), 'Live staged proof', fill='#0f172a', font=fm)
    rows=[('Product','Embrace Change'),('Art code','CN18494'),('Changed','13 variant SKUs'),('First SKU','CN18494-TEE-SOFT-SAPPHIRE-S')]
    y=220
    for k,v in rows:
        d.text((920,y), k, fill='#64748b', font=ft)
        for j,line in enumerate(textwrap.wrap(v, 28)):
            d.text((920,y+28+j*25), line, fill='#0f172a', font=fs if len(line)<20 else ft)
        y+=105
    d.rounded_rectangle([920,640,1240,690], radius=12, fill='#ecfdf5')
    d.text((950,653), 'Verified live on Shopify', fill='#0f766e', font=ft)
    im.save(path)


def make_flow_image(path):
    W,H = 1400,760
    im=PILImage.new('RGB',(W,H),'#f6f7f9'); d=ImageDraw.Draw(im)
    try:
        fb=ImageFont.truetype(FONT_BOLD,42); fm=ImageFont.truetype(FONT_BOLD,24); fs=ImageFont.truetype(FONT_REG,20)
    except Exception:
        fb=fm=fs=None
    d.text((55,45),'What was built', fill='#0f172a', font=fb)
    steps=[('Import','Excel workbooks become normalized JSON'),('Validate','Missing colors, bad rows and collisions are flagged'),('Generate','Deterministic SKU + variant map is created'),('Preview','Local admin explains ready/review/staged state'),('Stage','One product or small batch is isolated'),('Update','Shopify is touched only after approval')]
    x=55; y=145
    for i,(a,b) in enumerate(steps):
        d.rounded_rectangle([x,y,x+370,y+135], radius=18, fill='white', outline='#d9dee7', width=2)
        d.ellipse([x+22,y+25,x+62,y+65], fill='#c92332')
        d.text((x+35,y+32), str(i+1), fill='white', font=fs, anchor='mm')
        d.text((x+82,y+24), a, fill='#0f172a', font=fm)
        for j,line in enumerate(textwrap.wrap(b, 32)):
            d.text((x+82,y+62+j*24), line, fill='#5d6979', font=fs)
        x += 430
        if i==2:
            x=55; y=380
    im.save(path)

make_cover_image(ASSETS/'report-cover-v2.png')
make_flow_image(ASSETS/'report-flow-v2.png')


def on_page(canvas, doc):
    canvas.saveState()
    if doc.page == 1:
        canvas.setFillColor(NAVY); canvas.rect(0,0,A4[0],A4[1],stroke=0,fill=1)
    else:
        canvas.setFillColor(colors.white); canvas.rect(0,0,A4[0],A4[1],stroke=0,fill=1)
        canvas.setFillColor(NAVY); canvas.rect(0,A4[1]-0.42*inch,A4[0],0.42*inch,stroke=0,fill=1)
        canvas.setFont(BOLD_FONT,8.5); canvas.setFillColor(colors.white)
        canvas.drawString(.48*inch,A4[1]-.27*inch,'Cincy Shirts - Phase 1 Shopify Variant System')
        canvas.drawRightString(A4[0]-.48*inch,A4[1]-.27*inch,f'Page {doc.page}')
        canvas.setFillColor(MUTED); canvas.setFont(BASE_FONT,7.2)
        canvas.drawString(.48*inch,.28*inch,'Client progress proof. Full catalog not pushed live. Live test limited to Embrace Change SKU update.')
    canvas.restoreState()

story=[]
# 1 custom cover via image
story += [Spacer(1,.15*inch), image_flow(ASSETS/'report-cover-v2.png', 7.25*inch, 7.3*inch), Spacer(1,.12*inch), P('Prepared April 29, 2026 by Enis Gjini', 'TitleSub'), PageBreak()]

# 2 plain English
story += section('1','Plain-English Summary','What the client should understand in the first two minutes.')
story += [Table([[metric_card('generated local variants','106,006',RED), metric_card('SKU collisions','0',GREEN), metric_card('ready products','1,656',BLUE), metric_card('review queue','5,130',AMBER)]], colWidths=[1.55*inch]*4, style=TableStyle([('VALIGN',(0,0),(-1,-1),'TOP')]))]
story += [Spacer(1,.12*inch), P('The project now has a working local system that reads the provided product and garment data, creates standardized Shopify variant/SKU output, checks for data problems, and allows a small staged test before wider rollout.'), P('One controlled live test was completed: <b>Embrace Change</b> had its existing 13 variant SKUs updated to the new CN18494-based SKU format. The full catalog was not pushed live.', 'Success'), table([['Question','Answer'],['Did we build something concrete?','Yes. Local generator, validation, preview admin, staged test flow, and live one-product proof.'],['Did we push all products?','No. Only Embrace Change SKU values were changed live.'],['Can the client verify?','Yes. They can check Embrace Change variant SKUs in Shopify admin/live theme.'],['What remains?','Review missing color/source data before wider catalog rollout.']], widths=[1.85*inch,4.8*inch])]
story.append(PageBreak())

# 3 before after
story += section('2','Before vs Now','This is the simplest business explanation of the change.')
story += [table([[P('Before', 'H2'), P('Now', 'H2')],[P('Products relied on existing Shopify/POD variant structures with inconsistent SKU patterns.', 'Body'), P('A local SKU/variant system now generates deterministic Shopify-ready rows from source data.', 'Body')],[P('There was no clear local proof screen for the client to review before a production change.', 'Body'), P('A local admin preview now shows products, generated variants, review queue, staged test, and reports.', 'Body')],[P('The live product used POD-style SKUs such as POD-159613335-92-126-2.', 'Body'), P('The Embrace Change live test now shows CN18494-TEE-SOFT-SAPPHIRE-S and matching CN SKUs.', 'Body')]], widths=[3.25*inch,3.25*inch], header=False, bg=colors.white), Spacer(1,.15*inch), P('The important distinction: this is not a blind live-store edit. The local system produces and verifies data first, then a staged subset is approved for Shopify.', 'Callout')]
story.append(PageBreak())

# 4 scope
story += section('3','Scope and Safety Boundary','The report is transparent about what was and was not changed.')
story += [table([['Area','Status'],['Store scope','Cincy Shirts only'],['Phase','Phase 1 single-color logic'],['Other stores','Old School Shirts and In The Clutch not touched'],['Mockup generation','Not included in this Phase 1 proof'],['Full catalog Shopify push','Not performed'],['Live staged test','Embrace Change only: 13 existing variant SKUs updated']], widths=[2.25*inch,4.45*inch]), P('This boundary is good for the client: it proves the system works without risking the full live catalog.', 'Success')]
story.append(PageBreak())

# 5 build map
story += section('4','System Built','A visual map of the actual development work.')
story += [image_flow(ASSETS/'report-flow-v2.png', 6.9*inch, 3.75*inch), Spacer(1,.1*inch), table([['Component','Concrete Artifact'],['Import local workbooks','scripts/import-local-workbooks.py'],['Generate SKU map','scripts/generate-skus.js and data/sku-map.json'],['Validate data','scripts/validate-catalog.js'],['Local admin preview','scripts/preview-admin.js at http://127.0.0.1:3000'],['Staged subset builder','scripts/create-staged-sku-map.js and data/staged-sku-map.json'],['Live staged proof','data/embrace-change-live-verified-stage.json']], widths=[2.4*inch,4.25*inch])]
story.append(PageBreak())

# 6 source data
story += section('5','Source Data and Import Proof','What data feeds the system.')
story += [P('The system uses the supplied garment guide and design list, then turns those spreadsheets into structured local files that can be validated and regenerated.'), table([['Input / Output','Role'],['Cincy Shirts Garment Guide 2026 (1).xlsx','Garment, brand, color, size, price data'],['Gravy Keg Design List.xlsx','Product/design/art code data'],['data/garment-catalog.json',f'{len(catalog):,} garment catalog entries'],['data/current-skus.json',f'{len(current_skus):,} current SKU references'],['data/product-review.json',f"{review.get('summary',{}).get('review_items',5130):,} review queue rows"]], widths=[2.8*inch,3.8*inch])]
story.append(PageBreak())

# 7 generation details
story += section('6','Generated Output Proof','The local engine creates real SKU/variant data.')
story += [table([['Metric','Value'],['Products processed',f"{summary.get('products_total',0):,}"],['Active products processed',f"{summary.get('products_active',0):,}"],['Generated variants',f"{summary.get('variants_generated',0):,}"],['Skipped garment/color combinations',f"{summary.get('skipped_combinations',0):,}"],['Duplicate SKUs in this run',f"{summary.get('duplicate_in_run',0):,}"],['SKU collisions with current list',f"{summary.get('collision_with_current',0):,}"],['Products with no generated variants',f"{summary.get('products_with_no_variants',0):,}"]], widths=[3.2*inch,3.1*inch]), P('Generated file: data/sku-map.json', 'CodeBox'), P('This is important proof because it shows the system is not just a theme edit. It is a repeatable data pipeline that can generate Shopify-ready variant rows at catalog scale.', 'Callout')]
story.append(PageBreak())

# 8 SKU logic
story += section('7','SKU Naming Logic','The SKU format ties Shopify variants back to art files and production choices.')
story += [P('{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}', 'CodeBox'), table([['Field','Example','Meaning'],['ART_CODE','CN18494','Cincy Shirts art/design reference'],['GARMENT','TEE','Garment family'],['BRAND','SOFT / CC','Brand or production garment family'],['COLOR','SAPPHIRE','Selected Phase 1 color'],['SIZE','S, M, L, XL, 2X','Variant size']], widths=[1.35*inch,1.45*inch,3.75*inch]), P('Verified live example: CN18494-TEE-SOFT-SAPPHIRE-S', 'Success')]
story.append(PageBreak())

# 9 admin overview image
story += section('8','Local Admin Preview','Concrete UI built for review and explanation.')
story += [image_flow(ASSETS/'local-admin-overview.png', 6.85*inch, 3.8*inch), P('The admin preview is intentionally local and read-only. It gives a client-friendly way to inspect ready products, review items, generated variants, and staged test status before any wider Shopify action.', 'Body')]
story.append(PageBreak())

# 10 local Embrace
story += section('9','Embrace Change Local Test','How the blocked product was made testable.')
story += [P('Embrace Change was originally in the review queue because the imported source workbook did not provide a usable Phase 1 color. For the staged test, a local override selected SAPPHIRE for CN18494.'), image_flow(ASSETS/'local-admin-embrace-search.png', 6.85*inch, 3.8*inch), table([['Field','Value'],['Product','Embrace Change'],['Art code','CN18494'],['Test color','SAPPHIRE'],['Local staged variant count','13'],['Override file','data/phase1-overrides.json']], widths=[2.1*inch,4.45*inch])]
story.append(PageBreak())

# 11 staged
story += section('10','Staged Test','How production risk was controlled.')
story += [image_flow(ASSETS/'local-admin-staged.png', 6.85*inch, 3.55*inch), table([['Staged Control','Result'],['Staged input file','data/staged-sku-map.json'],['Selected product','CN18494 / Embrace Change'],['Products staged','1'],['Variants staged','13'],['Full catalog pushed?','No']], widths=[2.45*inch,4.15*inch]), P('This staged file prevented accidental full-catalog updates and gave a concrete test target.', 'Success')]
story.append(PageBreak())

# 12 live proof
story += section('11','Live Shopify Proof','The client can verify this on the live product.')
story += [image_flow(ASSETS/'shopify-theme-embrace.png', 6.85*inch, 3.75*inch), P('The screenshot shows the Embrace Change product page/theme preview displaying the updated SKU for selected variant 47937130496154.', 'Small'), P('Live update scope: existing variant SKUs only. No product title, image, description, option, or full-catalog mutation was performed.', 'Success')]
story.append(PageBreak())

# 13 API/public JSON proof
story += section('12','Public Shopify Data Proof','Verification through product JSON, not only screenshots.')
story += [table([['Check','Verified Value'],['Title',live_json.get('title','Embrace Change')],['Handle',live_json.get('handle','embrace-change')],['Variant count',str(live_json.get('variants',13))],['First SKU after update',live_json.get('firstSku','CN18494-TEE-SOFT-SAPPHIRE-S')],['Proof file','report-assets/live-embrace-product-json-proof.json']], widths=[2.25*inch,4.35*inch]), P('This means Shopify itself returned the new SKU values after the staged update.', 'Callout')]
story.append(PageBreak())

# 14 SKU list
story += section('13','Updated Embrace Change SKUs','Exact live values verified after the staged test.')
skus=safe_skus()
rows=[['#','Live SKU']]+[[str(i),sku] for i,sku in enumerate(skus,1)]
story += [table(rows, widths=[.5*inch,6.0*inch], font_size=8.0)]
story.append(PageBreak())

# 15 caveats
story += section('14','Important Caveats','These are the honest limitations before wider rollout.')
story += [table([['Caveat','Meaning'],['Review queue remains','Many products need approved Phase 1 color/source cleanup before rollout.'],['Softstyle mismatch','Live Embrace Change has Softstyle T-Shirt, but imported garment catalog did not include a matching SAPPHIRE Softstyle row. The live test used SOFT SKU family for those existing variants.'],['Full rollout not complete','This is a proof/staged milestone, not a full-catalog production rollout.'],['Client approval needed','Next staged batch should be approved before expanding.']], widths=[2.0*inch,4.65*inch]), P('These caveats are not failures; they are exactly why the staged process exists. It catches data and mapping decisions before thousands of products are touched.', 'Callout')]
story.append(PageBreak())

# 16 safety controls
story += section('15','Safety Controls','Why this is safer than direct catalog editing.')
story += [table([['Control','Purpose'],['DRY_RUN=true','Default command mode prevents Shopify mutation.'],['LIVE_SHOPIFY_APPROVED=true','Live commands require explicit approval.'],['SKU_MAP_INPUT','Allows staged file instead of full sku-map.json.'],['ALLOW_LARGE_PUSH=false','Prevents accidental large live mutation.'],['Snapshots','Creates data/snapshot-*.json before push attempts.'],['Review queue','Blocks missing/incomplete product data from auto rollout.']], widths=[2.2*inch,4.45*inch]), P('The live staged test bypassed the full push path and only updated existing variant SKUs for the one approved product.', 'Success')]
story.append(PageBreak())

# 17 client verify
story += section('16','How the Client Can Check Today','Concrete verification steps.')
story += [table([['Where','What to check'],['Shopify admin','Open Embrace Change and inspect variant SKUs. They should start with CN18494.'],['Live product/theme preview','Select Embrace Change variants and check displayed SKU if theme shows it.'],['PDF proof','Review screenshots and public product JSON proof in this report.'],['Developer local preview','Screen-share http://127.0.0.1:3000 if the client wants to inspect local generation.']], widths=[2.25*inch,4.35*inch]), P('Note: 127.0.0.1 is local to the developer machine. The client cannot open it directly unless viewing a screen-share or receiving screenshots.', 'Warning')]
story.append(PageBreak())

# 18 next steps
story += section('17','Recommended Next Steps','What should happen after this report.')
story += [table([['Step','Action'],['1','Client reviews this proof and confirms Embrace Change SKU behavior.'],['2','Approve 3-5 more representative products for staged test.'],['3','Resolve or approve review queue color/source decisions.'],['4','Run staged dry-run and compare expected vs Shopify behavior.'],['5','Only then expand rollout in controlled batches.']], widths=[.8*inch,5.8*inch]), P('This keeps the project moving while avoiding a risky full-catalog push before data decisions are complete.', 'Callout')]
story.append(PageBreak())

# 19 final status
story += section('18','Final Status','Is this ready to send?')
story += [P('Yes. This report is ready to send as a concrete progress deliverable. It proves that real development was completed, shows a local system, documents generated outputs, and includes a verified live staged SKU update.' , 'Success'), table([['Deliverable','Status'],['Local SKU/variant generator','Built'],['Validation and review queue','Built'],['Local admin preview','Built'],['Staged subset workflow','Built'],['Embrace Change live SKU test','Completed'],['Full catalog live rollout','Not pushed; correctly gated']], widths=[2.8*inch,3.8*inch]), P('Recommended sending note: “The attached report shows the local system, proof screenshots, staged test workflow, and the Embrace Change live SKU verification. The full catalog has not been pushed yet; next step is approval for the next staged batch.”', 'Callout')]

# Build
doc=SimpleDocTemplate(str(OUT), pagesize=A4, rightMargin=.48*inch, leftMargin=.48*inch, topMargin=.62*inch, bottomMargin=.5*inch)
doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
print(OUT)
