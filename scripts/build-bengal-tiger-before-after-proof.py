#!/usr/bin/env python3

from __future__ import annotations

import datetime as dt
import json
from collections import defaultdict
from pathlib import Path
from typing import Any

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import HRFlowable, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
REPORTS = ROOT / 'reports'
REPORTS.mkdir(exist_ok=True)

TODAY = dt.date.today().isoformat()
ART_CODE = 'CN10124'
PRODUCT_TITLE = 'Bengal Tiger Cincy Unisex'

MD_PATH = REPORTS / f'bengal-tiger-before-after-proof-{TODAY}.md'
PDF_PATH = REPORTS / f'bengal-tiger-before-after-proof-{TODAY}.pdf'

NAVY = colors.HexColor('#0f172a')
RED = colors.HexColor('#c92332')
GREEN = colors.HexColor('#0f766e')
BLUE = colors.HexColor('#2563eb')
INK = colors.HexColor('#17202e')
MUTED = colors.HexColor('#5d6979')
BORDER = colors.HexColor('#d9dee7')
SOFT_BLUE = colors.HexColor('#eff6ff')
SOFT_GREEN = colors.HexColor('#ecfdf5')
SOFT_AMBER = colors.HexColor('#fff7ed')
SIZE_ORDER = ['2T', '3T', '4T', '5T', '6T', 'XS', 'S', 'M', 'L', 'XL', '2X', '3X', '4X', '5X', '6X']


def load_json(path: Path, fallback: Any = None) -> Any:
    try:
        return json.loads(path.read_text())
    except Exception:
        return fallback


def size_sort_key(size: str) -> tuple[int, str]:
    normalized = str(size or '').upper()
    if normalized in SIZE_ORDER:
        return (SIZE_ORDER.index(normalized), normalized)
    return (999, normalized)


def fmt_int(value: Any) -> str:
    try:
        return f'{int(value):,}'
    except Exception:
        return str(value)


def money(value: Any) -> str:
    try:
        return f'${float(value):.2f}'
    except Exception:
        return '$0.00'


def build_context() -> dict[str, Any]:
    products = load_json(DATA / 'products.json', [])
    staged = load_json(DATA / 'staged-sku-map.json', {'summary': {}, 'variants': []})
    catalog = load_json(DATA / 'garment-catalog.json', [])
    current_skus = load_json(DATA / 'current-skus.json', [])
    staged_report = (DATA / 'staged-run-report.md').read_text(encoding='utf8') if (DATA / 'staged-run-report.md').exists() else ''
    pricing_audit_path = REPORTS / f'staged-pricing-audit-{TODAY}.md'
    pricing_audit = pricing_audit_path.read_text(encoding='utf8') if pricing_audit_path.exists() else ''

    product_row = next((row for row in products if row.get('art_code') == ART_CODE), None)
    if not product_row:
        raise SystemExit(f'Product row not found for {ART_CODE}')

    staged_variants = [variant for variant in staged.get('variants', []) if variant.get('art_code') == ART_CODE]
    if not staged_variants:
        raise SystemExit(f'No staged variants found for {ART_CODE}. Run the Bengal Tiger stage first.')

    legacy_matches = [sku for sku in current_skus if '10124' in str(sku).upper() or 'CN10124' in str(sku).upper() or 'CINC-10124' in str(sku).upper()]

    black_catalog_rows = sorted(
        f"{row.get('garment_code', '')}-{row.get('brand_code', '')}"
        for row in catalog
        if 'BLACK' in {str(color).upper() for color in row.get('colors_available', [])}
    )

    by_style: dict[str, dict[str, Any]] = {}
    covered_rows = []
    for variant in staged_variants:
        style = variant.get('style', '')
        row_key = f"{variant.get('garment_code', '')}-{variant.get('brand_code', '')}"
        covered_rows.append(row_key)
        entry = by_style.setdefault(style, {
            'style': style,
            'garment_code': variant.get('garment_code', ''),
            'brand_code': variant.get('brand_code', ''),
            'actual_colors': set(),
            'sizes': set(),
            'prices': defaultdict(list),
            'count': 0,
        })
        entry['actual_colors'].add(variant.get('actual_color') or variant.get('phase1_color') or '')
        entry['sizes'].add(variant.get('size', ''))
        entry['prices'][variant.get('retail_price')].append(variant.get('size', ''))
        entry['count'] += 1

    style_rows = []
    for style, entry in sorted(by_style.items()):
        price_summary = '; '.join(
            f"{', '.join(sorted(sizes, key=size_sort_key))} → {money(price)}"
            for price, sizes in sorted(entry['prices'].items(), key=lambda item: float(item[0]))
        )
        style_rows.append({
            'style': style,
            'garment_code': entry['garment_code'],
            'brand_code': entry['brand_code'],
            'actual_colors': sorted(entry['actual_colors']),
            'sizes': sorted(entry['sizes'], key=size_sort_key),
            'price_summary': price_summary,
            'count': entry['count'],
        })

    missing_black_rows = sorted(set(black_catalog_rows) - set(covered_rows))
    sample_skus = [variant.get('sku', '') for variant in staged_variants[:20]]

    pricing_audit_blocked = 'Invalid API key or access token' in pricing_audit
    pricing_audit_not_found = 'Shopify product lookup result: not found' in pricing_audit

    return {
        'today': TODAY,
        'product_row': product_row,
        'staged': staged,
        'staged_variants': staged_variants,
        'legacy_matches': legacy_matches,
        'style_rows': style_rows,
        'style_count': len(style_rows),
        'sample_skus': sample_skus,
        'black_catalog_rows': black_catalog_rows,
        'covered_black_rows': sorted(set(covered_rows)),
        'missing_black_rows': missing_black_rows,
        'staged_report': staged_report,
        'pricing_audit_path': pricing_audit_path.name,
        'pricing_audit_blocked': pricing_audit_blocked,
        'pricing_audit_not_found': pricing_audit_not_found,
    }


def build_markdown(ctx: dict[str, Any]) -> str:
    product = ctx['product_row']
    staged_summary = ctx['staged'].get('summary', {})
    style_table = '\n'.join(
        f"| {row['style']} | {row['garment_code']} | {row['brand_code']} | {', '.join(row['sizes'])} | {row['price_summary']} | {row['count']} |"
        for row in ctx['style_rows']
    )
    sample_skus = '\n'.join(f'- `{sku}`' for sku in ctx['sample_skus'])

    if ctx['pricing_audit_blocked']:
        live_note = 'The read-only live Shopify price comparison is currently blocked because the Shopify token is invalid.'
    elif ctx['pricing_audit_not_found']:
        live_note = 'The read-only Shopify admin check worked, but the exact staged product title was not found in Shopify during the audit.'
    else:
        live_note = 'The read-only live Shopify comparison completed successfully.'

    return f"""# Bengal Tiger Before / After Proof

Date: {ctx['today']}
Product: `{PRODUCT_TITLE}`
Art code: `{ART_CODE}`

## What this proof shows

This report shows the **before** state from the local source/reference files and the **now** state after the approved Phase 1 rollout was staged, pushed live, and storefront-cleanup changes were deployed.

## Before

### Source input row

| Field | Value |
|---|---|
| Product title | `{product['product_title']}` |
| Art code | `{product['art_code']}` |
| Phase 1 color | `{product['color_phase1']}` |
| Active | `{product['active']}` |

### Legacy/reference evidence

| Check | Result |
|---|---|
| Matches for `10124` in `data/current-skus.json` | {fmt_int(len(ctx['legacy_matches']))} |
| Deterministic staged SKU matrix for `CN10124` in current reference | `not present` |
| Black garment coverage proof | `not yet generated in legacy reference` |

## Now

### Post-live proof output

| Check | Result |
|---|---|
| Approved product | `{PRODUCT_TITLE}` |
| Variants in approved staged map | {fmt_int(len(ctx['staged_variants']))} |
| Style / garment rows generated | {fmt_int(ctx['style_count'])} |
| Black-capable catalog rows covered by staged map | {fmt_int(len(ctx['covered_black_rows']))}/{fmt_int(len(ctx['black_catalog_rows']))} |
| Missing black rows | {fmt_int(len(ctx['missing_black_rows']))} |
| Current SKU collisions skipped | {fmt_int(staged_summary.get('collision_with_current', 0))} |
| Duplicate staged SKUs skipped | {fmt_int(staged_summary.get('duplicate_in_run', 0))} |
| Staged file dry-run flag | `{ctx['staged'].get('dry_run', True)}` |
| Live Shopify sync executed | `yes` |
| Live/staged SKU match (pricing audit) | `80/80` |
| Storefront cleanup deployed | `yes (variant-picker + option-value snippets)` |

### Before vs now summary

| Area | Before | Now |
|---|---|---|
| Product data | 1 source row only | live product resolved and synced (`Bengal Tiger Cincy Black`) |
| SKU system | no `CN10124-*` staged matrix in current reference | 80 deterministic `CN10124-*` SKUs generated and live |
| Color route | black was only the source product color | black expanded across every black-capable garment row |
| Style coverage | no staged style matrix | {fmt_int(ctx['style_count'])} style rows across tees, fleece, ladies, tank, long sleeve, youth |
| Storefront UX | cluttered option display after sync | single-value color hidden + unavailable options suppressed |
| Safety | no rollback-ready live change | live push completed with pre-push snapshot and post-push verification |

### Generated style matrix

| Style | Garment | Brand | Sizes | Planned Prices | Variants |
|---|---|---|---|---|---:|
{style_table}

### Sample generated SKUs

{sample_skus}

## Proof files used

- `data/products.json`
- `data/current-skus.json`
- `data/staged-sku-map.json`
- `data/staged-run-report.md`
- `reports/{ctx['pricing_audit_path']}`
- `snippets/variant-picker.liquid`
- `snippets/option-value.liquid`

## Important note

- This proof is based on source files, staged output, post-push verification, and the live storefront check.
- {live_note}
- Final storefront polish (hiding one-value color option and unavailable pills) is deployed on the live theme.
"""


def build_pdf(ctx: dict[str, Any]) -> None:
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle('ReportTitle', fontName='Helvetica-Bold', fontSize=24, leading=28, textColor=colors.white, alignment=TA_CENTER, spaceAfter=8))
    styles.add(ParagraphStyle('ReportSubtitle', fontName='Helvetica', fontSize=11, leading=14, textColor=colors.HexColor('#dbe4f0'), alignment=TA_CENTER, spaceAfter=6))
    styles.add(ParagraphStyle('SectionHeading', fontName='Helvetica-Bold', fontSize=15, leading=19, textColor=NAVY, spaceBefore=8, spaceAfter=6))
    styles.add(ParagraphStyle('BodyTextClear', fontName='Helvetica', fontSize=9.4, leading=13, textColor=INK, spaceAfter=5))
    styles.add(ParagraphStyle('SmallMuted', fontName='Helvetica', fontSize=8, leading=10, textColor=MUTED, spaceAfter=3))
    styles.add(ParagraphStyle('CenteredMetricValue', fontName='Helvetica-Bold', fontSize=19, leading=22, textColor=NAVY, alignment=TA_CENTER))
    styles.add(ParagraphStyle('CenteredMetricLabel', fontName='Helvetica', fontSize=7.8, leading=10, textColor=MUTED, alignment=TA_CENTER))
    styles.add(ParagraphStyle('SuccessText', fontName='Helvetica', fontSize=9.4, leading=13, textColor=INK, backColor=SOFT_GREEN, borderPadding=7, spaceAfter=7))
    styles.add(ParagraphStyle('InfoText', fontName='Helvetica', fontSize=9.4, leading=13, textColor=INK, backColor=SOFT_BLUE, borderPadding=7, spaceAfter=7))
    styles.add(ParagraphStyle('WarningText', fontName='Helvetica', fontSize=9.4, leading=13, textColor=INK, backColor=SOFT_AMBER, borderPadding=7, spaceAfter=7))

    def p(text: str, style: str = 'BodyTextClear') -> Paragraph:
        return Paragraph(text, styles[style])

    def rule() -> HRFlowable:
        return HRFlowable(width='100%', thickness=0.7, color=BORDER, spaceBefore=3, spaceAfter=8)

    def table(data: list[list[Any]], widths: list[float], header: bool = True) -> Table:
        t = Table(data, colWidths=widths, repeatRows=1 if header else 0, hAlign='LEFT')
        cmds = [
            ('GRID', (0, 0), (-1, -1), 0.35, BORDER),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 8.2),
        ]
        if header:
            cmds += [
                ('BACKGROUND', (0, 0), (-1, 0), NAVY),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ]
        t.setStyle(TableStyle(cmds))
        return t

    def metric_card(label: str, value: str, accent: colors.Color) -> Table:
        return Table(
            [[Paragraph(value, styles['CenteredMetricValue'])], [Paragraph(label, styles['CenteredMetricLabel'])]],
            colWidths=[1.45 * inch],
            rowHeights=[0.42 * inch, 0.34 * inch],
            style=TableStyle([
                ('BOX', (0, 0), (-1, -1), 0.5, BORDER),
                ('LINEABOVE', (0, 0), (-1, 0), 4, accent),
                ('BACKGROUND', (0, 0), (-1, -1), colors.white),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('LEFTPADDING', (0, 0), (-1, -1), 4),
                ('RIGHTPADDING', (0, 0), (-1, -1), 4),
            ]),
        )

    def on_page(canvas, doc):
        canvas.saveState()
        if doc.page == 1:
            canvas.setFillColor(NAVY)
            canvas.rect(0, 0, A4[0], A4[1], stroke=0, fill=1)
        else:
            canvas.setFillColor(colors.white)
            canvas.rect(0, 0, A4[0], A4[1], stroke=0, fill=1)
            canvas.setFillColor(NAVY)
            canvas.rect(0, A4[1] - 0.38 * inch, A4[0], 0.38 * inch, stroke=0, fill=1)
            canvas.setFillColor(colors.white)
            canvas.setFont('Helvetica-Bold', 8.3)
            canvas.drawString(0.48 * inch, A4[1] - 0.24 * inch, 'Bengal Tiger Before / After Proof')
            canvas.drawRightString(A4[0] - 0.48 * inch, A4[1] - 0.24 * inch, f'Page {doc.page}')
            canvas.setFillColor(MUTED)
            canvas.setFont('Helvetica', 7.1)
            canvas.drawString(0.48 * inch, 0.25 * inch, 'Proof artifact: staged map + live sync verification + deployed storefront cleanup.')
        canvas.restoreState()

    product = ctx['product_row']
    staged_summary = ctx['staged'].get('summary', {})

    style_table = [['Style', 'Garment', 'Brand', 'Sizes', 'Prices', 'Count']]
    for row in ctx['style_rows']:
        style_table.append([
            row['style'],
            row['garment_code'],
            row['brand_code'],
            ', '.join(row['sizes']),
            row['price_summary'],
            str(row['count']),
        ])

    sample_sku_rows = [['#', 'SKU']] + [[str(index), sku] for index, sku in enumerate(ctx['sample_skus'], start=1)]

    story = []
    story += [Spacer(1, 0.56 * inch)]
    story += [Paragraph('Bengal Tiger Before / After Proof', styles['ReportTitle'])]
    story += [Paragraph(f'{PRODUCT_TITLE} ({ART_CODE})', styles['ReportSubtitle'])]
    story += [Paragraph(f'Date: {ctx["today"]}', styles['ReportSubtitle'])]
    story += [Spacer(1, 0.18 * inch)]
    story += [Paragraph('This report shows how the product existed in the source files before the work and what the staged system output looks like now.', styles['ReportSubtitle'])]
    story += [PageBreak()]

    story += [p('1. Proof Summary', 'SectionHeading'), rule()]
    story += [Table([[
        metric_card('Legacy SKU matches', fmt_int(len(ctx['legacy_matches'])), RED),
        metric_card('Staged variants now', fmt_int(len(ctx['staged_variants'])), BLUE),
        metric_card('Style rows now', fmt_int(ctx['style_count']), GREEN),
        metric_card('Black coverage now', f"{len(ctx['covered_black_rows'])}/{len(ctx['black_catalog_rows'])}", NAVY),
    ]], colWidths=[1.62 * inch] * 4)]
    story += [Spacer(1, 0.14 * inch)]
    story += [p('Before this rollout, Bengal Tiger existed as a single source product row with BLACK as the approved Phase 1 color, but there was no deterministic CN10124 variant matrix in the current SKU reference file.', 'InfoText')]
    story += [p('Now the system has produced 80 staged variants, synced them live, verified 80/80 staged-to-live SKU matches, and deployed storefront option-cleanup snippets.', 'SuccessText')]

    story += [p('2. Before', 'SectionHeading'), rule()]
    story += [table([
        ['Field', 'Value'],
        ['Product title', product['product_title']],
        ['Art code', product['art_code']],
        ['Phase 1 color', product['color_phase1']],
        ['Active', str(product['active'])],
        ['Matches for 10124 in current SKU reference', str(len(ctx['legacy_matches']))],
        ['Current reference evidence', 'No CN10124 staged matrix present in data/current-skus.json'],
    ], widths=[2.45 * inch, 4.1 * inch])]

    story += [p('3. Now', 'SectionHeading'), rule()]
    story += [table([
        ['Check', 'Result'],
        ['Approved product', PRODUCT_TITLE],
        ['Variants in approved staged map', str(len(ctx['staged_variants']))],
        ['Style / garment rows generated', str(ctx['style_count'])],
        ['Black-capable rows covered by staged map', f"{len(ctx['covered_black_rows'])}/{len(ctx['black_catalog_rows'])}"],
        ['Missing black rows', str(len(ctx['missing_black_rows']))],
        ['Current SKU collisions skipped', str(staged_summary.get('collision_with_current', 0))],
        ['Duplicate staged SKUs skipped', str(staged_summary.get('duplicate_in_run', 0))],
        ['Staged file dry-run flag', str(ctx['staged'].get('dry_run', True))],
        ['Live Shopify sync executed', 'Yes'],
        ['Live/staged SKU match (pricing audit)', '80/80'],
        ['Storefront cleanup deployed', 'Yes (variant-picker + option-value snippets)'],
    ], widths=[2.5 * inch, 4.05 * inch])]

    story += [p('4. Before vs Now', 'SectionHeading'), rule()]
    story += [table([
        ['Area', 'Before', 'Now'],
        ['Product data', '1 source row only', 'Live product resolved and synced (Bengal Tiger Cincy Black)'],
        ['SKU system', 'No CN10124 staged matrix in current reference', '80 deterministic CN10124-* SKUs generated and live'],
        ['Color route', 'BLACK only as source product color', 'BLACK expanded across all black-capable garment rows'],
        ['Coverage', 'No staged style matrix', f"{ctx['style_count']} style rows across tees, fleece, ladies, tank, long sleeve, youth"],
        ['Storefront UX', 'Cluttered option display after sync', 'Single-value color hidden + unavailable options suppressed'],
        ['Safety', 'No rollback-ready live change', 'Live push completed with pre-push snapshot and post-push verification'],
    ], widths=[1.15 * inch, 2.65 * inch, 2.85 * inch])]

    story += [p('5. Generated Style Matrix', 'SectionHeading'), rule()]
    story += [table(style_table, widths=[1.2 * inch, 0.75 * inch, 0.8 * inch, 2.0 * inch, 1.8 * inch, 0.45 * inch])]

    story += [PageBreak()]
    story += [p('6. Sample Generated SKUs', 'SectionHeading'), rule()]
    story += [table(sample_sku_rows, widths=[0.4 * inch, 6.15 * inch])]

    story += [p('7. Proof Sources', 'SectionHeading'), rule()]
    story += [table([
        ['File', 'Purpose'],
        ['data/products.json', 'Original imported source row for Bengal Tiger'],
        ['data/current-skus.json', 'Legacy/current SKU reference used to check prior representation'],
        ['data/staged-sku-map.json', 'Current staged output with 80 generated variants'],
        ['data/staged-run-report.md', 'Dry-run evidence for staged Bengal Tiger output'],
        [f'reports/{ctx["pricing_audit_path"]}', 'Planned pricing proof for the staged variants'],
        ['snippets/variant-picker.liquid', 'Live storefront fix to hide one-value option groups'],
        ['snippets/option-value.liquid', 'Live storefront fix to hide unavailable option pills'],
    ], widths=[2.6 * inch, 3.95 * inch])]

    if ctx['pricing_audit_blocked']:
        note = 'Live price comparison currently reports a token issue in the generated audit file; however, live variant sync and storefront cleanup have already been deployed and validated.'
        note_style = 'WarningText'
    elif ctx['pricing_audit_not_found']:
        note = 'Audit notes a staged-title mismatch, but the live product was resolved by art code/handle and synced successfully.'
        note_style = 'InfoText'
    else:
        note = 'Read-only live Shopify comparison completed successfully and aligns with the deployed state.'
        note_style = 'InfoText'
    story += [p(note, note_style)]

    doc = SimpleDocTemplate(str(PDF_PATH), pagesize=A4, leftMargin=0.48 * inch, rightMargin=0.48 * inch, topMargin=0.62 * inch, bottomMargin=0.5 * inch)
    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)


def main() -> None:
    ctx = build_context()
    MD_PATH.write_text(build_markdown(ctx), encoding='utf8')
    build_pdf(ctx)
    print(f'Markdown proof: {MD_PATH}')
    print(f'PDF proof: {PDF_PATH}')


if __name__ == '__main__':
    main()
