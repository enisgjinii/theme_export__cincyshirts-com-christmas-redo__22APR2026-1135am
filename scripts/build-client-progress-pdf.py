from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image,
    PageBreak, KeepTogether
)
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.utils import ImageReader
from pathlib import Path
from PIL import Image as PILImage, ImageDraw, ImageFont
import json, datetime, os, textwrap

ROOT = Path('/Users/enisgjini/Desktop/cincyshirts')
DATA = ROOT / 'data'
ASSETS = ROOT / 'report-assets'
REPORTS = ROOT / 'reports'
OUT = REPORTS / 'cincy-shirts-phase1-progress-report-2026-04-29.pdf'
REPORTS.mkdir(exist_ok=True)
ASSETS.mkdir(exist_ok=True)

# Fonts
FONT_REG = '/System/Library/Fonts/Supplemental/Arial.ttf'
FONT_BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
if Path(FONT_REG).exists():
    pdfmetrics.registerFont(TTFont('ArialLocal', FONT_REG))
    pdfmetrics.registerFont(TTFont('ArialBoldLocal', FONT_BOLD))
    BASE_FONT = 'ArialLocal'
    BOLD_FONT = 'ArialBoldLocal'
else:
    BASE_FONT = 'Helvetica'
    BOLD_FONT = 'Helvetica-Bold'

with open(DATA / 'sku-map.json') as f:
    sku_map = json.load(f)
with open(DATA / 'staged-sku-map.json') as f:
    staged = json.load(f)
with open(DATA / 'product-review.json') as f:
    review = json.load(f)
with open(DATA / 'garment-catalog.json') as f:
    catalog = json.load(f)
with open(DATA / 'current-skus.json') as f:
    current_skus = json.load(f)
with open(DATA / 'embrace-change-live-verified-stage.json') as f:
    live_verified = json.load(f)
with open(ASSETS / 'live-embrace-product-json-proof.json') as f:
    live_json = json.load(f)

summary = sku_map.get('summary', {})
staged_summary = staged.get('summary', {})

ACCENT = colors.HexColor('#c92332')
NAVY = colors.HexColor('#111827')
TEXT = colors.HexColor('#17202e')
MUTED = colors.HexColor('#5d6979')
GREEN = colors.HexColor('#0f766e')
LIGHT = colors.HexColor('#f6f7f9')
BORDER = colors.HexColor('#d9dee7')
WARN = colors.HexColor('#b45309')

styles = getSampleStyleSheet()
styles.add(ParagraphStyle('CoverTitle', fontName=BOLD_FONT, fontSize=28, leading=34, textColor=NAVY, alignment=TA_LEFT, spaceAfter=14))
styles.add(ParagraphStyle('CoverSub', fontName=BASE_FONT, fontSize=13, leading=18, textColor=MUTED, spaceAfter=18))
styles.add(ParagraphStyle('H1x', fontName=BOLD_FONT, fontSize=20, leading=25, textColor=NAVY, spaceAfter=12))
styles.add(ParagraphStyle('H2x', fontName=BOLD_FONT, fontSize=13, leading=17, textColor=NAVY, spaceBefore=8, spaceAfter=6))
styles.add(ParagraphStyle('BodyX', fontName=BASE_FONT, fontSize=9.8, leading=14, textColor=TEXT, spaceAfter=7))
styles.add(ParagraphStyle('SmallX', fontName=BASE_FONT, fontSize=8.5, leading=12, textColor=MUTED, spaceAfter=5))
styles.add(ParagraphStyle('TinyX', fontName=BASE_FONT, fontSize=7.5, leading=10, textColor=MUTED))
styles.add(ParagraphStyle('CenterX', fontName=BASE_FONT, fontSize=9.5, leading=13, textColor=TEXT, alignment=TA_CENTER))
styles.add(ParagraphStyle('CodeX', fontName='Courier', fontSize=8.2, leading=11, textColor=colors.HexColor('#0f172a'), backColor=colors.HexColor('#f1f4f8'), borderPadding=5, spaceAfter=7))
styles.add(ParagraphStyle('Callout', fontName=BASE_FONT, fontSize=9.5, leading=13.5, textColor=TEXT, backColor=colors.HexColor('#fff7ed'), borderColor=colors.HexColor('#fed7aa'), borderWidth=0.8, borderPadding=8, spaceAfter=10))


def p(text, style='BodyX'):
    return Paragraph(text, styles[style])


def bullet(text):
    return Paragraph('&#8226; ' + text, styles['BodyX'])


def section(title):
    return [Paragraph(title, styles['H1x'])]


def table(data, widths=None, header=True, font_size=8.5):
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    cmds = [
        ('GRID', (0,0), (-1,-1), 0.35, BORDER),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('FONTNAME', (0,0), (-1,-1), BASE_FONT),
        ('FONTSIZE', (0,0), (-1,-1), font_size),
        ('TEXTCOLOR', (0,0), (-1,-1), TEXT),
    ]
    if header:
        cmds += [
            ('BACKGROUND', (0,0), (-1,0), NAVY),
            ('TEXTCOLOR', (0,0), (-1,0), colors.white),
            ('FONTNAME', (0,0), (-1,0), BOLD_FONT),
        ]
    t.setStyle(TableStyle(cmds))
    return t


def image_flow(path, max_w=6.8*inch, max_h=4.4*inch):
    img = PILImage.open(path)
    w, h = img.size
    scale = min(max_w / w, max_h / h)
    return Image(str(path), width=w*scale, height=h*scale)


def make_metrics_chart(path):
    W, H = 1300, 650
    im = PILImage.new('RGB', (W,H), 'white')
    d = ImageDraw.Draw(im)
    try:
        font_b = ImageFont.truetype(FONT_BOLD, 42)
        font_m = ImageFont.truetype(FONT_BOLD, 28)
        font_s = ImageFont.truetype(FONT_REG, 22)
    except Exception:
        font_b = font_m = font_s = None
    d.rectangle([0,0,W,90], fill=(17,24,39))
    d.text((40,26), 'Phase 1 Local Results', fill='white', font=font_b)
    items = [
        ('Products Found', 6619, '#334155'),
        ('Ready Products', 1656, '#0f766e'),
        ('Generated Variants', 106006, '#c92332'),
        ('Review Items', 5130, '#b45309'),
        ('Staged Test Variants', 13, '#2563eb'),
    ]
    max_val = max(v for _, v, _ in items)
    y = 140
    for label, val, col in items:
        d.text((55,y), label, fill=(23,32,46), font=font_m)
        d.text((980,y), f'{val:,}', fill=(23,32,46), font=font_m)
        bar_w = int((val / max_val) * 760)
        rgb = tuple(int(col.lstrip('#')[i:i+2],16) for i in (0,2,4))
        d.rounded_rectangle([55,y+42,55+bar_w,y+78], radius=12, fill=rgb)
        d.rounded_rectangle([55,y+42,815,y+78], radius=12, outline=(217,222,231), width=2)
        y += 95
    d.text((55,600), 'Source: local generated files and live verification artifacts, April 29, 2026.', fill=(93,105,121), font=font_s)
    im.save(path)


def make_pipeline_chart(path):
    W, H = 1300, 650
    im = PILImage.new('RGB', (W,H), '#f6f7f9')
    d = ImageDraw.Draw(im)
    try:
        font_b = ImageFont.truetype(FONT_BOLD, 36)
        font_m = ImageFont.truetype(FONT_BOLD, 24)
        font_s = ImageFont.truetype(FONT_REG, 20)
    except Exception:
        font_b = font_m = font_s = None
    d.text((45,35), 'Local-first Shopify Variant Pipeline', fill=(17,24,39), font=font_b)
    boxes = [
        ('1. Source Files', 'Garment guide + design list + current SKUs'),
        ('2. Normalize', 'Clean product, garment, color, size and price data'),
        ('3. Generate', 'Create deterministic SKUs and Shopify-ready variant rows'),
        ('4. Validate', 'Check collisions, missing color, invalid art codes, zero variants'),
        ('5. Stage', 'Select one safe product or small test group'),
        ('6. Push', 'Update Shopify only after explicit approval')
    ]
    x_positions = [45, 470, 895, 45, 470, 895]
    y_positions = [125, 125, 125, 370, 370, 370]
    for i, ((title, desc), x, y) in enumerate(zip(boxes, x_positions, y_positions)):
        fill = 'white' if i < 5 else '#fff1f2'
        d.rounded_rectangle([x,y,x+350,y+150], radius=18, fill=fill, outline=(217,222,231), width=2)
        d.text((x+22,y+22), title, fill=(17,24,39), font=font_m)
        for j, line in enumerate(textwrap.wrap(desc, width=34)):
            d.text((x+22,y+66+j*27), line, fill=(93,105,121), font=font_s)
    # arrows
    for x,y in [(398,197),(823,197),(398,442),(823,442)]:
        d.line([x,y,x+45,y], fill=(201,35,50), width=4)
        d.polygon([(x+45,y),(x+32,y-9),(x+32,y+9)], fill=(201,35,50))
    d.line([1070,275,1070,340], fill=(201,35,50), width=4)
    d.polygon([(1070,340),(1061,325),(1079,325)], fill=(201,35,50))
    im.save(path)

make_metrics_chart(ASSETS / 'metrics-chart.png')
make_pipeline_chart(ASSETS / 'pipeline-chart.png')


def header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, A4[1]-0.42*inch, A4[0], 0.42*inch, stroke=0, fill=1)
    canvas.setFillColor(colors.white)
    canvas.setFont(BOLD_FONT, 8.5)
    canvas.drawString(0.55*inch, A4[1]-0.27*inch, 'Cincy Shirts - Phase 1 Shopify Variant System Progress Report')
    canvas.setFont(BASE_FONT, 8)
    canvas.drawRightString(A4[0]-0.55*inch, A4[1]-0.27*inch, f'Page {doc.page}')
    canvas.setFillColor(MUTED)
    canvas.setFont(BASE_FONT, 7.5)
    canvas.drawString(0.55*inch, 0.32*inch, 'Prepared locally from project artifacts. Live test limited to Embrace Change variant SKUs only.')
    canvas.restoreState()

story = []

# 1 Cover
story += [Spacer(1, 0.55*inch), p('Cincy Shirts Phase 1 Shopify Variant System', 'CoverTitle'), p('Progress report, local proof, staged test evidence, and live Embrace Change verification', 'CoverSub')]
story.append(table([
    ['Prepared for', 'Cincy Shirts'],
    ['Prepared by', 'Enis Gjini'],
    ['Date', 'April 29, 2026'],
    ['Scope', 'Phase 1 - Cincy Shirts only, single-color design logic'],
    ['Live test completed', 'Embrace Change variant SKU update only'],
], widths=[1.8*inch, 4.6*inch], header=False, font_size=10))
story += [Spacer(1, 0.25*inch), p('This report is intended to give concrete proof of development progress before the deadline. It includes the local system built, validation results, screenshots, generated files, staged test output, and a verified live one-product SKU update.', 'Callout'), image_flow(ASSETS / 'metrics-chart.png', 6.9*inch, 3.4*inch), PageBreak()]

# 2 Executive summary
story += section('1. Executive Summary')
story += [p('Phase 1 has been built as a local-first automation system for Cincy Shirts. The work converts the provided garment/product source data into a structured Shopify variant/SKU pipeline, then validates the output before any live Shopify update is attempted.'), p('The full catalog was not pushed live. A controlled one-product staged test was completed for Embrace Change. The live test updated the existing 13 Shopify variant SKUs for that product only.'), table([
    ['Result Area', 'Current Proof'],
    ['Local product universe', '6,619 products visible in local admin preview'],
    ['Ready products', '1,656 products have generated variant output after Embrace Change override'],
    ['Generated local variants', '106,006 variant rows in data/sku-map.json'],
    ['SKU collision result', '0 collisions against imported current SKU reference list'],
    ['Review queue', '5,130 items need color/source review before wider rollout'],
    ['Live staged test', 'Embrace Change: 13 existing Shopify variants updated with CN18494 SKU format'],
], widths=[2.15*inch, 4.55*inch])]
story += [PageBreak()]

# 3 Client request and scope
story += section('2. Original Client Need')
story += [p('The client wanted a scalable way to offer a broader garment catalog across many products instead of manually maintaining inconsistent product variants. The requested direction included tees, hoodies, crewnecks, ladies, long sleeves, youth, Comfort Colors, brands at different price points, and a SKU system tied to art file names.'), p('The agreed Phase 1 scope is intentionally controlled: Cincy Shirts only, single-color per design, no full-catalog live push until the local output and staged tests are approved.'), table([
    ['Client Need', 'Phase 1 Response'],
    ['Standardize garment choices', 'Garment catalog imported and normalized locally'],
    ['Different brands and price points', 'Brand/garment rows include size, color, and retail price logic'],
    ['Art file included in SKU', 'SKU begins with CN art code such as CN18494'],
    ['Avoid live disruption', 'Dry-run, snapshots, staged subset, live approval gate'],
    ['Prove before rollout', 'Local admin preview plus one live staged SKU update'],
], widths=[2.35*inch, 4.35*inch])]
story += [PageBreak()]

# 4 Before vs now
story += section('3. Before vs Now')
story += [p('Before this work, products were controlled directly by existing Shopify/POD variant structures. Garment coverage and SKU naming were inconsistent, and there was no local batch pipeline to generate, inspect, stage, and validate new variants before touching Shopify.'), p('Now the project has a repeatable pipeline: source files import into normalized JSON, SKUs are generated deterministically, validation catches bad/missing data, staged subsets can be produced, and a local admin preview explains the output.'), table([
    ['Before', 'Now'],
    ['Old POD-style SKUs such as POD-159613335-92-126-2', 'CN art-code SKU format such as CN18494-TEE-SOFT-SAPPHIRE-S'],
    ['Manual product-by-product thinking', 'Bulk generation from structured source data'],
    ['No local proof UI', 'Local admin preview at http://127.0.0.1:3000'],
    ['No safe staged subset flow', 'data/staged-sku-map.json and staged dry-run workflow'],
    ['Live risk if pushed too early', 'Dry-run/snapshot/live-approval safety gates'],
], widths=[3.25*inch, 3.45*inch])]
story += [PageBreak()]

# 5 Architecture
story += section('4. System Architecture')
story += [p('The system is built as a local-first Shopify data pipeline. It does not require manual product edits to produce the data model. Shopify mutation is separated from generation so the output can be reviewed before any production action.'), image_flow(ASSETS / 'pipeline-chart.png', 6.9*inch, 3.6*inch), p('This separation is important because the catalog scale is large. The local pipeline gives repeatable output, while staged pushes keep production risk limited.')]
story += [PageBreak()]

# 6 Data sources
story += section('5. Source Data Imported')
story += [p('The current local proof uses the Excel workbooks supplied for the project. These were imported into structured JSON files used by validation, generation, preview, staging, and reporting.'), table([
    ['Source / Artifact', 'Purpose', 'Proof File'],
    ['Cincy Shirts Garment Guide 2026 (1).xlsx', 'Garment, brand, color, size, and price rules', 'data/garment-catalog.json'],
    ['Gravy Keg Design List.xlsx', 'Product/design/art-code source', 'data/products.json and data/product-review.json'],
    ['Current SKU reference', 'Collision/reference check', 'data/current-skus.json'],
    ['Phase 1 override', 'One-product test color for Embrace Change', 'data/phase1-overrides.json'],
], widths=[2.35*inch, 2.35*inch, 2.0*inch], font_size=8.1), p('The import report is stored at data/local-workbook-import-report.md. The source audit report is stored at data/source-audit-report.md.', 'SmallX')]
story += [PageBreak()]

# 7 Local generation proof
story += section('6. Local Generation Results')
story += [p('The generator creates Shopify-ready variant rows from product/design data and the garment catalog. The SKU format is deterministic and derived from art code, garment, brand, color, and size.'), table([
    ['Metric', 'Value'],
    ['Products processed locally', f"{summary.get('products_total', 0):,}"],
    ['Active products processed', f"{summary.get('products_active', 0):,}"],
    ['Generated variants', f"{summary.get('variants_generated', 0):,}"],
    ['Skipped garment/color combinations', f"{summary.get('skipped_combinations', 0):,}"],
    ['Duplicate SKUs in run', f"{summary.get('duplicate_in_run', 0):,}"],
    ['Collisions with current SKU list', f"{summary.get('collision_with_current', 0):,}"],
    ['Products with no generated variants', f"{summary.get('products_with_no_variants', 0):,}"],
], widths=[3.2*inch, 3.0*inch]), p('Generated output file: data/sku-map.json', 'CodeX')]
story += [PageBreak()]

# 8 SKU system
story += section('7. SKU System')
story += [p('The core SKU format is designed to be readable by production, support, and fulfillment teams. It includes the art code first so a design can be traced back to its art file quickly.'), p('{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}', 'CodeX'), table([
    ['Field', 'Example', 'Meaning'],
    ['ART_CODE', 'CN18494', 'Cincy Shirts art/design file reference'],
    ['GARMENT', 'TEE', 'Garment category'],
    ['BRAND', 'CC / SOFT', 'Brand or production garment family'],
    ['COLOR', 'SAPPHIRE', 'Phase 1 selected color'],
    ['SIZE', 'S / M / L / XL / 2X', 'Variant size'],
], widths=[1.45*inch, 1.8*inch, 3.45*inch]), p('Example verified live SKU: CN18494-TEE-SOFT-SAPPHIRE-S', 'Callout')]
story += [PageBreak()]

# 9 Local admin screenshot
story += section('8. Local Admin Preview Proof')
story += [p('A local admin preview was built so the generated product/variant system can be reviewed before Shopify is changed. This UI is read-only and explains the workflow, ready products, review queue, staged test, and reports.'), image_flow(ASSETS / 'local-admin-overview.png', 6.9*inch, 4.0*inch), p('Proof screenshot: local admin overview showing product counts, ready products, generated variants, staged variants, and workflow.', 'SmallX')]
story += [PageBreak()]

# 10 Embrace local proof
story += section('9. Embrace Change Local Proof')
story += [p('Embrace Change originally appeared in the review queue because the source workbook did not provide a usable Phase 1 color row. For the one-product staged test, a local override was added for CN18494 using SAPPHIRE.'), image_flow(ASSETS / 'local-admin-embrace-search.png', 6.9*inch, 4.0*inch), table([
    ['Field', 'Value'],
    ['Product', 'Embrace Change'],
    ['Art code', 'CN18494'],
    ['Test Phase 1 color', 'SAPPHIRE'],
    ['Local staged variants', '13'],
    ['Override file', 'data/phase1-overrides.json'],
], widths=[2.2*inch, 4.3*inch])]
story += [PageBreak()]

# 11 Staged proof
story += section('10. Staged Test Proof')
story += [p('The staged test file was created to isolate Embrace Change from the full catalog. This prevented accidental full-catalog mutation.'), image_flow(ASSETS / 'local-admin-staged.png', 6.9*inch, 4.0*inch), table([
    ['Staged Artifact', 'Value'],
    ['Staged file', 'data/staged-sku-map.json'],
    ['Selected art code', ', '.join(staged.get('stage_filter', {}).get('selected_art_codes', []))],
    ['Staged products', str(staged_summary.get('staged_products', 0))],
    ['Staged variants', str(staged_summary.get('variants_generated', 0))],
    ['Snapshot proof', 'data/snapshot-2026-04-29T14-08-34.676Z.json and later live verification artifacts'],
], widths=[2.1*inch, 4.5*inch])]
story += [PageBreak()]

# 12 Live proof
story += section('11. Live Shopify Verification')
story += [p('A live one-product staged test was completed after approval. The update was intentionally limited to existing Embrace Change variant SKUs. Product title, description, images, options, and full catalog data were not changed.'), image_flow(ASSETS / 'shopify-theme-embrace.png', 6.9*inch, 4.0*inch), p('Proof screenshot: Shopify product page/theme preview displaying the updated SKU for selected variant 47937130496154.', 'SmallX')]
story += [PageBreak()]

# 13 Live JSON proof table
story += section('12. Public Product JSON Proof')
story += [p('After the live update, the public product JSON endpoint was checked to verify Shopify now returns the new CN18494 SKU values. This verifies the change through Shopify data, not just through the local preview.'), table([
    ['Check', 'Value'],
    ['Public product title', live_json.get('title', '')],
    ['Handle', live_json.get('handle', 'embrace-change')],
    ['Variant count', str(live_json.get('variants', 0))],
    ['First live SKU after update', live_json.get('firstSku', '')],
    ['Checked at', live_json.get('checked_at', '')],
], widths=[2.4*inch, 4.3*inch]), p('Proof artifact: report-assets/live-embrace-product-json-proof.json', 'CodeX')]
story += [PageBreak()]

# 14 SKU table
story += section('13. Embrace Change Live SKU Table')
sku_rows = [['#', 'Updated Live SKU']]
for i, sku in enumerate(live_json.get('skus', []), 1):
    sku_rows.append([str(i), sku])
story += [p('These are the 13 live Shopify variant SKUs verified after the staged test.'), table(sku_rows, widths=[0.55*inch, 5.9*inch], font_size=8.1)]
story += [PageBreak()]

# 15 Safety and controls
story += section('14. Safety Controls Built')
story += [p('The project includes several safety controls to prevent accidental production-wide changes. These controls matter because the target catalog scale is thousands of products.'), table([
    ['Control', 'What It Does'],
    ['DRY_RUN=true', 'Default local execution simulates Shopify push and creates snapshots without mutation'],
    ['LIVE_SHOPIFY_APPROVED=true gate', 'Live push refuses to run unless explicit approval flag is set'],
    ['SKU_MAP_INPUT', 'Allows a staged file to be pushed instead of the full sku-map.json'],
    ['ALLOW_LARGE_PUSH=false', 'Prevents large live pushes unless deliberately overridden'],
    ['Snapshots', 'Creates data/snapshot-*.json before push attempts'],
    ['Review queue', 'Blocks products missing usable Phase 1 color from automatic rollout'],
], widths=[2.35*inch, 4.35*inch]), p('The successful live action was intentionally limited to a one-product SKU update for Embrace Change.', 'Callout')]
story += [PageBreak()]

# 16 Limitations and next steps
story += section('15. Current Limitations and Next Steps')
story += [p('The system is now demonstrable, but the full rollout should not be executed until source data gaps are reviewed. The review queue is expected because many Master List products do not yet have a usable Phase 1 color in the imported source workbook.'), table([
    ['Item', 'Status / Recommendation'],
    ['Review queue', '5,130 products need color/source cleanup or explicit acceptance before rollout'],
    ['Embrace Change source gap', 'Resolved for staged test via local override: CN18494 / SAPPHIRE'],
    ['Softstyle mapping', 'Live product has Softstyle T-Shirt; imported local catalog did not include a matching SAPPHIRE Softstyle row, so live test used SOFT SKU family'],
    ['Full catalog push', 'Not recommended until staged result is approved and review queue decisions are made'],
    ['Next safe step', 'Approve a second small staged batch of 3-5 products, then compare Shopify admin/storefront behavior'],
], widths=[2.2*inch, 4.5*inch])]
story += [PageBreak()]

# 17 How client can verify
story += section('16. How the Client Can Check Today')
story += [p('The client can verify the live staged test without accessing the local development environment. The live product now exposes CN18494 SKU values for Embrace Change variants.'), table([
    ['Check', 'How'],
    ['Live storefront/product page', 'Open https://cincyshirts.com/products/embrace-change and select variants; the theme preview screenshot shows SKU display'],
    ['Shopify admin', 'Open product Embrace Change, inspect variant SKUs, confirm CN18494 format'],
    ['Local proof', 'Developer can screen-share http://127.0.0.1:3000 or provide the screenshots in this report'],
    ['Generated files', 'Review data/sku-map.json, data/staged-sku-map.json, data/embrace-change-live-verified-stage.json'],
], widths=[2.2*inch, 4.5*inch]), p('Important: 127.0.0.1 URLs are local to the developer machine. The client cannot open them directly unless viewing the developer screen or receiving screenshots/PDF proof.', 'Callout')]
story += [PageBreak()]

# 18 Final summary
story += section('17. Delivery Summary')
story += [p('Concrete work delivered before the deadline:'), bullet('A local-first SKU and Shopify variant generation system.'), bullet('Normalized local data files from provided source workbooks.'), bullet('Validation and dry-run flow with collision checks and snapshots.'), bullet('A local admin preview with sidebar, tooltips, product search, review queue, staged test panel, and reports.'), bullet('A staged SKU map system for small approved Shopify tests.'), bullet('A live verified one-product staged SKU update for Embrace Change.'), Spacer(1, 0.15*inch), table([
    ['Final Statement', 'Status'],
    ['Local development proof', 'Complete'],
    ['One-product live staged proof', 'Complete'],
    ['Full catalog live rollout', 'Not pushed, intentionally gated'],
    ['Recommended next step', 'Client review and approval of next staged batch'],
], widths=[2.4*inch, 4.2*inch]), p('This gives the client something concrete to review now while keeping production risk controlled.', 'Callout')]


doc = SimpleDocTemplate(str(OUT), pagesize=A4, rightMargin=0.5*inch, leftMargin=0.5*inch, topMargin=0.65*inch, bottomMargin=0.55*inch)
doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
print(OUT)
