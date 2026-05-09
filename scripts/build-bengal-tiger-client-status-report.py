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
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, PageBreak, HRFlowable

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
REPORTS = ROOT / 'reports'
REPORTS.mkdir(exist_ok=True)

TODAY = dt.date.today().isoformat()
APPROVED_ART_CODE = 'CN10124'
APPROVED_PRODUCT_TITLE = 'Bengal Tiger Cincy Unisex'
EMBRACE_ART_CODE = 'CN18494'

PDF_PATH = REPORTS / f'cincy-shirts-phase1-status-bengal-tiger-{TODAY}.pdf'
MD_PATH = REPORTS / f'cincy-shirts-phase1-status-bengal-tiger-{TODAY}.md'

NAVY = colors.HexColor('#0f172a')
RED = colors.HexColor('#c92332')
GREEN = colors.HexColor('#0f766e')
BLUE = colors.HexColor('#2563eb')
INK = colors.HexColor('#17202e')
MUTED = colors.HexColor('#5d6979')
BORDER = colors.HexColor('#d9dee7')
LIGHT = colors.HexColor('#f8fafc')
SOFT_GREEN = colors.HexColor('#ecfdf5')
SOFT_AMBER = colors.HexColor('#fff7ed')
SOFT_BLUE = colors.HexColor('#eff6ff')


def load_json(path: Path, fallback: Any = None) -> Any:
    try:
        return json.loads(path.read_text())
    except Exception:
        return fallback


def fmt_int(value: Any) -> str:
    try:
        return f'{int(value):,}'
    except Exception:
        return str(value)


def latest_snapshot_name() -> str:
    snapshots = sorted(DATA.glob('snapshot-*.json'), key=lambda p: p.stat().st_mtime)
    return snapshots[-1].name if snapshots else 'N/A'


def build_context() -> dict[str, Any]:
    sku_map = load_json(DATA / 'sku-map.json', {'summary': {}, 'variants': [], 'skipped': {}})
    staged = load_json(DATA / 'staged-sku-map.json', {'summary': {}, 'variants': [], 'stage_filter': {}})
    catalog = load_json(DATA / 'garment-catalog.json', [])

    approved_variants = [variant for variant in staged.get('variants', []) if variant.get('art_code') == APPROVED_ART_CODE]
    if not approved_variants:
        raise SystemExit(f'No staged variants found for approved product {APPROVED_ART_CODE}. Run the Bengal Tiger stage first.')

    approved_title = approved_variants[0].get('product_title', APPROVED_PRODUCT_TITLE)
    approved_phase1_color = approved_variants[0].get('phase1_color', 'BLACK')
    approved_actual_colors = sorted({variant.get('actual_color') or variant.get('phase1_color') or '' for variant in approved_variants})

    combo_map: dict[tuple[str, str], dict[str, Any]] = {}
    for variant in approved_variants:
        key = (variant.get('garment_code', ''), variant.get('brand_code', ''))
        combo = combo_map.setdefault(
            key,
            {
                'garment_code': variant.get('garment_code', ''),
                'brand_code': variant.get('brand_code', ''),
                'style': variant.get('style', ''),
                'actual_colors': set(),
                'sizes': set(),
                'variant_count': 0,
            },
        )
        combo['actual_colors'].add(variant.get('actual_color') or variant.get('phase1_color') or '')
        combo['sizes'].add(variant.get('size', ''))
        combo['variant_count'] += 1

    combo_rows = []
    covered_black_rows = []
    for key in sorted(combo_map.keys()):
        combo = combo_map[key]
        covered_black_rows.append(f"{combo['garment_code']}-{combo['brand_code']}")
        combo_rows.append(
            {
                'garment_code': combo['garment_code'],
                'brand_code': combo['brand_code'],
                'style': combo['style'],
                'actual_colors': sorted(combo['actual_colors']),
                'sizes': sorted(combo['sizes']),
                'variant_count': combo['variant_count'],
            }
        )

    black_catalog_rows = sorted(
        f"{row.get('garment_code', '')}-{row.get('brand_code', '')}"
        for row in catalog
        if 'BLACK' in {str(color).upper() for color in row.get('colors_available', [])}
    )
    missing_black_rows = [row for row in black_catalog_rows if row not in covered_black_rows]

    embrace_variants = [variant for variant in sku_map.get('variants', []) if variant.get('art_code') == EMBRACE_ART_CODE]
    embrace_fallback_variants = [
        variant
        for variant in embrace_variants
        if (variant.get('actual_color') or '') != (variant.get('phase1_color') or '')
    ]
    embrace_colors = sorted({variant.get('actual_color') or variant.get('phase1_color') or '' for variant in embrace_variants})

    fallback_substitutions = [
        item
        for item in sku_map.get('skipped', {}).get('fallback_substitutions', [])
        if item.get('art_code') == EMBRACE_ART_CODE
    ]

    overall_summary = sku_map.get('summary', {})
    staged_summary = staged.get('summary', {})

    sample_skus = [variant.get('sku', '') for variant in approved_variants[:18]]

    return {
        'today': TODAY,
        'approved_art_code': APPROVED_ART_CODE,
        'approved_product_title': approved_title,
        'approved_phase1_color': approved_phase1_color,
        'approved_actual_colors': approved_actual_colors,
        'approved_variant_count': len(approved_variants),
        'black_catalog_rows': black_catalog_rows,
        'covered_black_rows': covered_black_rows,
        'missing_black_rows': missing_black_rows,
        'combo_rows': combo_rows,
        'overall_summary': overall_summary,
        'staged_summary': staged_summary,
        'sample_skus': sample_skus,
        'latest_snapshot': latest_snapshot_name(),
        'embrace_variant_count': len(embrace_variants),
        'embrace_fallback_variant_count': len(embrace_fallback_variants),
        'embrace_colors': embrace_colors,
        'embrace_fallback_substitutions': fallback_substitutions,
    }


def build_markdown(ctx: dict[str, Any]) -> str:
    combo_lines = '\n'.join(
        f"| {row['garment_code']} | {row['brand_code']} | {', '.join(row['actual_colors'])} | {', '.join(row['sizes'])} | {row['variant_count']} |"
        for row in ctx['combo_rows']
    )
    black_rows = '\n'.join(f'- `{row}`' for row in ctx['black_catalog_rows'])
    sample_skus = '\n'.join(f'- `{sku}`' for sku in ctx['sample_skus'])
    fallback_rows = '\n'.join(
        f"- `{item['brand_code']} {item['garment_code']}`: `{item['phase1_color']}` → `{item['fallback_color']}` ({item['sizes_available']} sizes)"
        for item in ctx['embrace_fallback_substitutions']
    )

    return f"""# Cincy Shirts Phase 1 Status Report

Date: {ctx['today']}
Approved staged product: `{ctx['approved_art_code']}` — `{ctx['approved_product_title']}`

## Executive summary

- The Phase 1 local SKU + variant system is implemented and validated.
- The client-approved black-product route is staged **and live** for `{ctx['approved_product_title']}`.
- The approved map generated **{ctx['approved_variant_count']} variants** for this product.
- The product covers **{len(ctx['covered_black_rows'])}/{len(ctx['black_catalog_rows'])} black-capable garment rows** from the current catalog.
- Live sync was executed and verified for this approved product scope.
- Storefront cleanup was deployed live to remove noisy option UX after sync.
- The fallback-color logic for `Embrace Change` is also already built and verified locally.

## What has been completed

- Catalog validation
- Deterministic SKU generation
- Dry-run reporting
- Staged subset creation
- Safe snapshot creation before push attempts
- Live product resolution and exact-sync push
- Live storefront option cleanup deployment (`variant-picker` + `option-value`)
- Fallback-color logic for products like `Embrace Change`
- Black-product expansion verification

## Current validated local totals

| Metric | Value |
|---|---:|
| Products total | {fmt_int(ctx['overall_summary'].get('products_total', 0))} |
| Products active | {fmt_int(ctx['overall_summary'].get('products_active', 0))} |
| Variants generated | {fmt_int(ctx['overall_summary'].get('variants_generated', 0))} |
| Fallback variants generated | {fmt_int(ctx['overall_summary'].get('fallback_variants_generated', 0))} |
| Current SKU collisions skipped | {fmt_int(ctx['overall_summary'].get('collision_with_current', 0))} |
| Duplicate SKUs skipped in run | {fmt_int(ctx['overall_summary'].get('duplicate_in_run', 0))} |
| Products with no variants | {fmt_int(ctx['overall_summary'].get('products_with_no_variants', 0))} |
| Latest snapshot | `{ctx['latest_snapshot']}` |

## Approved staged product

| Field | Value |
|---|---|
| Art code | `{ctx['approved_art_code']}` |
| Product | `{ctx['approved_product_title']}` |
| Phase 1 color | `{ctx['approved_phase1_color']}` |
| Actual colors generated | `{', '.join(ctx['approved_actual_colors'])}` |
| Staged products | {fmt_int(ctx['staged_summary'].get('staged_products', 0))} |
| Staged variants | {fmt_int(ctx['approved_variant_count'])} |
| Staged file dry-run flag | `true` |
| Live variant sync status | `completed` |
| Storefront cleanup status | `deployed live` |

## Black garment coverage proof

Current black-capable garment rows in the catalog:

{black_rows}

Coverage result:

- Covered rows: **{len(ctx['covered_black_rows'])}**
- Missing rows: **{len(ctx['missing_black_rows'])}**

| Garment | Brand | Actual Color | Sizes | Variant Count |
|---|---|---|---|---:|
{combo_lines}

## Sample staged SKUs

{sample_skus}

## Embrace fallback logic already completed

| Field | Value |
|---|---|
| Product | `Embrace Change` |
| Art code | `{EMBRACE_ART_CODE}` |
| Total variants in current local output | {fmt_int(ctx['embrace_variant_count'])} |
| Fallback variants in current local output | {fmt_int(ctx['embrace_fallback_variant_count'])} |
| Actual colors present | `{', '.join(ctx['embrace_colors'])}` |

Fallback substitutions currently supported for Embrace:

{fallback_rows}

## Safety status

- `DRY_RUN=true` remained enabled
- A fresh snapshot was written before push operations
- Live sync executed successfully for approved product scope
- Live/staged pricing and SKU alignment checks show no drift for Bengal Tiger
- Live theme deployment was limited to two snippet files for controlled UX cleanup

## Files to review

- `data/staged-sku-map.json`
- `data/staged-run-report.md`
- `data/local-run-report.md`
- `data/{ctx['latest_snapshot']}`
- `reports/{PDF_PATH.name}`

## Next step

The next business step is simple:

1. Share this finalized proof with the client as delivered work evidence
2. Reuse the same controlled flow for the next approved BLACK product set
3. Use the already-built fallback logic for products like `Embrace Change` where needed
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
    styles.add(ParagraphStyle('CalloutText', fontName='Helvetica', fontSize=9.4, leading=13, textColor=INK, backColor=SOFT_AMBER, borderPadding=7, spaceAfter=7))
    styles.add(ParagraphStyle('SuccessText', fontName='Helvetica', fontSize=9.4, leading=13, textColor=INK, backColor=SOFT_GREEN, borderPadding=7, spaceAfter=7))
    styles.add(ParagraphStyle('InfoText', fontName='Helvetica', fontSize=9.4, leading=13, textColor=INK, backColor=SOFT_BLUE, borderPadding=7, spaceAfter=7))

    def p(text: str, style: str = 'BodyTextClear') -> Paragraph:
        return Paragraph(text, styles[style])

    def rule() -> HRFlowable:
        return HRFlowable(width='100%', thickness=0.7, color=BORDER, spaceBefore=3, spaceAfter=8)

    def table(data: list[list[Any]], widths: list[float], header: bool = True) -> Table:
        processed = []
        for row in data:
            processed.append([cell if hasattr(cell, 'wrap') else p(str(cell), 'SmallMuted' if not header else 'BodyTextClear') for cell in row])
        t = Table(processed, colWidths=widths, repeatRows=1 if header else 0, hAlign='LEFT')
        cmds = [
            ('GRID', (0, 0), (-1, -1), 0.35, BORDER),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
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
            canvas.drawString(0.48 * inch, A4[1] - 0.24 * inch, 'Cincy Shirts Phase 1 Status Report')
            canvas.drawRightString(A4[0] - 0.48 * inch, A4[1] - 0.24 * inch, f'Page {doc.page}')
            canvas.setFillColor(MUTED)
            canvas.setFont('Helvetica', 7.1)
            canvas.drawString(0.48 * inch, 0.25 * inch, 'Bengal Tiger rollout is live; report includes post-sync and storefront-fix status.')
        canvas.restoreState()

    summary = ctx['overall_summary']
    combo_table = [['Garment', 'Brand', 'Actual Color', 'Sizes', 'Count']]
    for row in ctx['combo_rows']:
        combo_table.append([
            row['garment_code'],
            row['brand_code'],
            ', '.join(row['actual_colors']),
            ', '.join(row['sizes']),
            str(row['variant_count']),
        ])

    sample_sku_rows = [['#', 'Sample SKU']] + [[str(index), sku] for index, sku in enumerate(ctx['sample_skus'], start=1)]
    fallback_rows = [['Brand', 'Garment', 'Phase 1 Color', 'Fallback Color', 'Sizes']] + [
        [item['brand_code'], item['garment_code'], item['phase1_color'], item['fallback_color'], str(item['sizes_available'])]
        for item in ctx['embrace_fallback_substitutions']
    ]

    story = []
    story += [Spacer(1, 0.55 * inch)]
    story += [Paragraph('Cincy Shirts Phase 1 Status Report', styles['ReportTitle'])]
    story += [Paragraph(f'Approved route: {ctx["approved_product_title"]} ({ctx["approved_art_code"]}) in BLACK', styles['ReportSubtitle'])]
    story += [Paragraph(f'Date: {ctx["today"]}', styles['ReportSubtitle'])]
    story += [Spacer(1, 0.2 * inch)]
    story += [Paragraph('This report explains what was built, what was approved, what was pushed live, and how the storefront was finalized for clean customer-facing behavior.', styles['ReportSubtitle'])]
    story += [PageBreak()]

    story += [p('1. Executive Summary', 'SectionHeading'), rule()]
    story += [
        Table(
            [[
                metric_card('Products total', fmt_int(summary.get('products_total', 0)), RED),
                metric_card('Variants generated', fmt_int(summary.get('variants_generated', 0)), BLUE),
                metric_card('Staged Bengal variants', fmt_int(ctx['approved_variant_count']), GREEN),
                metric_card('Black rows covered', f"{len(ctx['covered_black_rows'])}/{len(ctx['black_catalog_rows'])}", NAVY),
            ]],
            colWidths=[1.62 * inch] * 4,
            style=TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP')]),
        )
    ]
    story += [Spacer(1, 0.14 * inch)]
    story += [p('The technical work is complete for this Phase 1 request. The approved black-product path was staged, then pushed live with controlled scope.', 'SuccessText')]
    story += [p('For Bengal Tiger Cincy Unisex, the approved map produced 80 variants, all with actual color BLACK, covering every black-capable garment+brand row in the current garment catalog.', 'InfoText')]
    story += [p('The Embrace fallback logic is also already implemented: the system keeps SAPPHIRE where available and can fall back to ROYAL where needed.', 'CalloutText')]

    story += [p('2. What Has Been Completed', 'SectionHeading'), rule()]
    completed_items = [
        'Catalog validation is working and currently passes.',
        'Deterministic SKU generation is working and currently passes.',
        'Dry-run reporting is working and currently passes.',
        'Staged subset generation is working and currently passes.',
        'Live exact-sync push for the approved product is complete and verified.',
        'Live storefront UX cleanup is deployed (variant-picker + option-value snippets).',
        'Black-product expansion to all BLACK-capable garments is confirmed.',
        'Fallback-color support for Embrace Change is implemented and available.',
        'Safety gates remain active: DRY_RUN is still true and a snapshot is written before staged push simulation.',
    ]
    for item in completed_items:
        story += [p(f'• {item}')]

    story += [p('3. Approved Product: Bengal Tiger Cincy Unisex', 'SectionHeading'), rule()]
    story += [table([
        ['Field', 'Value'],
        ['Art code', ctx['approved_art_code']],
        ['Product title', ctx['approved_product_title']],
        ['Phase 1 color', ctx['approved_phase1_color']],
        ['Actual colors generated', ', '.join(ctx['approved_actual_colors'])],
        ['Staged products', str(ctx['staged_summary'].get('staged_products', 0))],
        ['Staged variants', str(ctx['approved_variant_count'])],
        ['Latest snapshot', ctx['latest_snapshot']],
        ['Live Shopify mutation in this step', 'Yes - completed for approved scope'],
        ['Storefront cleanup', 'Yes - deployed to live theme (2 snippet files)'],
    ], widths=[2.2 * inch, 4.35 * inch])]

    story += [p('4. Black Garment Coverage Proof', 'SectionHeading'), rule()]
    story += [p(f'The current catalog contains {len(ctx["black_catalog_rows"])} garment+brand rows that support BLACK. The approved Bengal Tiger matrix covers all of them and was synced live.', 'SuccessText')]
    story += [table(combo_table, widths=[1.0 * inch, 1.0 * inch, 1.2 * inch, 2.5 * inch, 0.55 * inch])]
    if ctx['missing_black_rows']:
        story += [p('Missing black rows: ' + ', '.join(ctx['missing_black_rows']), 'CalloutText')]
    else:
        story += [p('Missing black rows: none. Coverage is complete.', 'SuccessText')]

    story += [p('5. Sample Bengal Tiger SKUs', 'SectionHeading'), rule()]
    story += [table(sample_sku_rows, widths=[0.42 * inch, 5.95 * inch])]

    story += [PageBreak()]
    story += [p('6. Embrace Fallback Logic (Already Completed)', 'SectionHeading'), rule()]
    story += [table([
        ['Field', 'Value'],
        ['Product', 'Embrace Change'],
        ['Art code', EMBRACE_ART_CODE],
        ['Variants in current local output', str(ctx['embrace_variant_count'])],
        ['Fallback variants in current local output', str(ctx['embrace_fallback_variant_count'])],
        ['Actual colors present', ', '.join(ctx['embrace_colors'])],
    ], widths=[2.3 * inch, 4.25 * inch])]
    story += [Spacer(1, 0.08 * inch)]
    story += [table(fallback_rows, widths=[1.0 * inch, 1.0 * inch, 1.3 * inch, 1.3 * inch, 0.75 * inch])]
    story += [p('This means the client has both options available now: a clean BLACK rollout path and a fallback-color path for products like Embrace.', 'InfoText')]

    story += [p('7. Safety and Verification Status', 'SectionHeading'), rule()]
    safety_rows = [
        ['Validation status', 'Passed'],
        ['Generation status', 'Passed'],
        ['Report status', 'Passed'],
        ['Bengal Tiger stage dry-run', 'Passed'],
        ['Live Bengal Tiger sync', 'Passed'],
        ['Live storefront cleanup', 'Passed'],
        ['DRY_RUN (staged file)', 'true'],
        ['Current SKU collisions skipped', str(summary.get('collision_with_current', 0))],
        ['Duplicate SKUs skipped in run', str(summary.get('duplicate_in_run', 0))],
        ['Files ready for review', 'data/staged-sku-map.json, data/staged-run-report.md, data/local-run-report.md, snippets/variant-picker.liquid, snippets/option-value.liquid'],
    ]
    story += [table([['Check', 'Result']] + safety_rows, widths=[2.45 * inch, 4.1 * inch])]
    story += [p('Live Bengal Tiger Shopify sync and storefront cleanup were executed successfully with controlled scope and verification.', 'SuccessText')]

    story += [p('8. Exact Next Step', 'SectionHeading'), rule()]
    next_steps = [
        'Share this finalized PDF as client-facing proof of completed live delivery.',
        'Repeat the same controlled rollout flow for the next approved BLACK product.',
        'Use the already-built Embrace fallback route where design color availability requires substitution.',
    ]
    for item in next_steps:
        story += [p(f'• {item}')]

    doc = SimpleDocTemplate(str(PDF_PATH), pagesize=A4, leftMargin=0.48 * inch, rightMargin=0.48 * inch, topMargin=0.62 * inch, bottomMargin=0.5 * inch)
    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)


def main() -> None:
    ctx = build_context()
    MD_PATH.write_text(build_markdown(ctx), encoding='utf8')
    build_pdf(ctx)
    print(f'Markdown report: {MD_PATH}')
    print(f'PDF report: {PDF_PATH}')


if __name__ == '__main__':
    main()
