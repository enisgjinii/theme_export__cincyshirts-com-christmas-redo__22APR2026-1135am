#!/usr/bin/env python3

import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
GARMENT_WORKBOOK = ROOT / "Cincy Shirts Garment Guide 2026 (1).xlsx"
DESIGN_WORKBOOK = ROOT / "Gravy Keg Design List.xlsx"
PRODUCT_REVIEW_OUTPUT = DATA_DIR / "product-review.json"

ART_RE = re.compile(r"^CN\d{4,5}$", re.I)
SIZE_RE = re.compile(r"^(XS|S|M|L|XL|[2-9]X|[2-9]XL|[2-6]T)$", re.I)


def fail(message):
    print(f"[import:local] ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)


def clean_token(value):
    return re.sub(r"[^A-Z0-9/]", "", str(value or "").upper())


def map_garment_brand(garment_name, brand_name):
    garment = str(garment_name or "").upper()
    brand = str(brand_name or "").upper()
    garment_code = "UNKNOWN"
    brand_code = "UNKNOWN"

    if "YOUTH" in garment or "TODDLER" in garment:
        garment_code = "YTEE" if "T SHIRT" in garment or "TEE" in garment else "UNKNOWN"
    elif "CROPPED" in garment:
        garment_code = "UNKNOWN"
    elif "HOODED SWEATSHIRT" in garment or "HOODIE" in garment:
        garment_code = "HOOD"
    elif "CREWNECK SWEATSHIRT" in garment or "CREWNECK" in garment:
        garment_code = "CREW"
    elif "LONG SLEEVE" in garment:
        garment_code = "LSL"
    elif "WOMEN" in garment or "LADIES" in garment:
        garment_code = "LTEE"
    elif "TANK" in garment:
        garment_code = "TANK"
    elif "T SHIRT" in garment or "TEE" in garment or "COMFORT COLORS" in garment:
        garment_code = "TEE"

    if "GILDAN" in brand or brand.startswith("GL"):
        brand_code = "GILDAN"
    elif "NEXT LEVEL" in brand:
        brand_code = "NEXT"
    elif "BELLA" in brand or brand.startswith("BC"):
        brand_code = "BELLA"
    elif "COMFORT COLORS" in brand:
        brand_code = "CC"
    elif "INDEPENDENT" in brand:
        brand_code = "IND"
    elif "RABBIT SKINS" in brand:
        brand_code = "RS"

    return garment_code, brand_code


def size_sort_key(size):
    order = {"XS": 0, "S": 1, "M": 2, "L": 3, "XL": 4, "2X": 5, "3X": 6, "4X": 7, "5X": 8}
    return (order.get(size, 100), size)


def import_garment_catalog():
    if not GARMENT_WORKBOOK.exists():
        fail(f"Missing garment workbook: {GARMENT_WORKBOOK}")

    wb = load_workbook(GARMENT_WORKBOOK, read_only=True, data_only=True)
    catalog = {}
    skipped = []

    for sheet_name in ("T SHIRTS", "FLEECE"):
        if sheet_name not in wb.sheetnames:
            skipped.append({"sheet": sheet_name, "reason": "missing_sheet"})
            continue
        ws = wb[sheet_name]
        for row_number, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
            garment_name, brand_name, raw_color, color_variant, size, price = (list(row) + [None] * 6)[:6]
            garment_code, brand_code = map_garment_brand(garment_name, brand_name)
            color = clean_token(color_variant) or clean_token(raw_color)
            size_token = clean_token(size)
            try:
                retail_price = float(price)
            except (TypeError, ValueError):
                retail_price = None

            if garment_code == "UNKNOWN" or brand_code == "UNKNOWN" or not color or not size_token or not SIZE_RE.match(size_token) or retail_price is None:
                skipped.append({"sheet": sheet_name, "row": row_number, "garment": garment_name, "brand": brand_name, "reason": "unmapped_or_incomplete"})
                continue

            key = (garment_code, brand_code)
            entry = catalog.setdefault(key, {
                "garment_code": garment_code,
                "brand_code": brand_code,
                "colors_available": set(),
                "sizes_available": set(),
                "price_by_size": {},
                "base_price": 15,
                "retail_price": retail_price,
            })
            entry["colors_available"].add(color)
            entry["sizes_available"].add(size_token)
            entry["price_by_size"][size_token] = retail_price
            entry["retail_price"] = min(entry["retail_price"], retail_price)

    result = []
    for entry in catalog.values():
        result.append({
            "garment_code": entry["garment_code"],
            "brand_code": entry["brand_code"],
            "colors_available": sorted(entry["colors_available"]),
            "sizes_available": sorted(entry["sizes_available"], key=size_sort_key),
            "price_by_size": dict(sorted(entry["price_by_size"].items(), key=lambda item: size_sort_key(item[0]))),
            "base_price": entry["base_price"],
            "retail_price": entry["retail_price"],
        })
    result.sort(key=lambda item: (item["garment_code"], item["brand_code"]))
    (DATA_DIR / "garment-catalog.json").write_text(json.dumps(result, indent=2) + "\n")
    return len(result), skipped


def import_products_and_current_skus():
    if not DESIGN_WORKBOOK.exists():
        fail(f"Missing design workbook: {DESIGN_WORKBOOK}")

    wb = load_workbook(DESIGN_WORKBOOK, read_only=True, data_only=True)
    if "CS HIT DETAIL" not in wb.sheetnames:
        fail("Missing CS HIT DETAIL sheet in design workbook")

    rows_by_art = defaultdict(list)
    current_skus = set()
    skipped_rows = []
    master_products = {}

    ws = wb["CS HIT DETAIL"]
    for row_number, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        row = list(row)
        art_file = str(row[0] or "").strip().upper()
        current_sku = str(row[1] or "").strip().upper()
        color = clean_token(row[3] if len(row) > 3 else None)
        name = str(row[4] or "").strip() if len(row) > 4 else ""

        if current_sku:
            current_skus.add(current_sku)
        if not art_file and not name:
            continue
        if not ART_RE.match(art_file):
            skipped_rows.append({"row": row_number, "art_file": art_file, "reason": "not_phase1_cn_art_code"})
            continue
        if not color:
            skipped_rows.append({"row": row_number, "art_file": art_file, "reason": "missing_color"})
            continue

        rows_by_art[art_file].append({"row": row_number, "product_title": name or art_file, "color": color, "current_sku": current_sku})

    if "Master List" in wb.sheetnames:
        master_ws = wb["Master List"]
        for row_number, row in enumerate(master_ws.iter_rows(values_only=True), start=1):
            row = list(row)
            if not row:
                continue
            art_file = str(row[0] or "").strip().upper()
            title = str(row[1] or "").strip() if len(row) > 1 else ""
            if ART_RE.match(art_file):
                master_products[art_file] = {
                    "art_code": art_file,
                    "product_title": title or art_file,
                    "source": "Master List",
                    "row": row_number,
                }

    products = []
    ambiguous = []
    for art_code, rows in sorted(rows_by_art.items()):
        color_counts = Counter(row["color"] for row in rows)
        title_counts = Counter(row["product_title"] for row in rows if row["product_title"])
        selected_color = color_counts.most_common(1)[0][0]
        selected_title = title_counts.most_common(1)[0][0] if title_counts else art_code
        if len(color_counts) > 1:
            ambiguous.append({"art_code": art_code, "selected_color": selected_color, "colors_found": dict(color_counts)})
        products.append({"product_title": selected_title, "art_code": art_code, "color_phase1": selected_color, "active": True})

    product_art_codes = {product["art_code"] for product in products}
    review_items = []

    for art_code, item in sorted(master_products.items()):
        if art_code not in product_art_codes:
            review_items.append({
                **item,
                "status": "missing_phase1_color",
                "reason": "Found in Master List but not in CS HIT DETAIL with a usable Phase 1 color.",
            })

    for item in ambiguous:
        master_item = master_products.get(item["art_code"], {})
        review_items.append({
            "art_code": item["art_code"],
            "product_title": master_item.get("product_title") or item["art_code"],
            "source": "CS HIT DETAIL",
            "status": "multiple_source_colors",
            "reason": "Multiple colors found for this art code; importer selected the most common color.",
            "selected_color": item["selected_color"],
            "colors_found": item["colors_found"],
        })

    (DATA_DIR / "products.json").write_text(json.dumps(products, indent=2) + "\n")
    (DATA_DIR / "current-skus.json").write_text(json.dumps(sorted(current_skus), indent=2) + "\n")
    PRODUCT_REVIEW_OUTPUT.write_text(json.dumps({
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "master_cn_products": len(master_products),
            "phase1_products_imported": len(products),
            "review_items": len(review_items),
            "missing_phase1_color": sum(1 for item in review_items if item["status"] == "missing_phase1_color"),
            "multiple_source_colors": sum(1 for item in review_items if item["status"] == "multiple_source_colors"),
        },
        "items": review_items,
        "skipped_rows": skipped_rows,
    }, indent=2) + "\n")
    return len(products), len(current_skus), skipped_rows, ambiguous, len(master_products), len(review_items)


def write_report(garment_count, garment_skipped, product_count, current_sku_count, product_skipped, ambiguous, master_count, review_count):
    lines = [
        "# Local Workbook Import Report",
        "",
        f"Generated: {datetime.now(timezone.utc).isoformat()}",
        "",
        "## Inputs",
        "",
        f"- Garment workbook: {GARMENT_WORKBOOK.name}",
        f"- Design workbook: {DESIGN_WORKBOOK.name}",
        "",
        "## Outputs",
        "",
        f"- Garment catalog entries: {garment_count}",
        f"- Products imported: {product_count}",
        f"- Master List CN products found: {master_count}",
        f"- Current SKUs imported: {current_sku_count}",
        f"- Garment rows skipped: {len(garment_skipped)}",
        f"- Product rows skipped: {len(product_skipped)}",
        f"- Products with multiple source colors: {len(ambiguous)}",
        f"- Product review queue items: {review_count}",
        "",
        "## Notes",
        "",
        "- Products are imported from CS HIT DETAIL because it includes art file, product name, and source color.",
        "- If an art code has multiple colors, the most common color is selected for color_phase1 and listed for review.",
        "- Current SKUs may be legacy Shopify/POD SKUs; they are kept as collision reference data.",
        "- Products present in Master List but missing usable Phase 1 color are written to data/product-review.json.",
        "",
    ]
    if ambiguous:
        lines += ["## First Products With Multiple Colors", "", "```json", json.dumps(ambiguous[:25], indent=2), "```", ""]
    if product_skipped:
        lines += ["## First Skipped Product Rows", "", "```json", json.dumps(product_skipped[:25], indent=2), "```", ""]
    if garment_skipped:
        lines += ["## First Skipped Garment Rows", "", "```json", json.dumps(garment_skipped[:25], indent=2), "```", ""]
    (DATA_DIR / "local-workbook-import-report.md").write_text("\n".join(lines) + "\n")


def main():
    DATA_DIR.mkdir(exist_ok=True)
    garment_count, garment_skipped = import_garment_catalog()
    product_count, current_sku_count, product_skipped, ambiguous, master_count, review_count = import_products_and_current_skus()
    write_report(garment_count, garment_skipped, product_count, current_sku_count, product_skipped, ambiguous, master_count, review_count)
    print("[import:local] Wrote data/garment-catalog.json")
    print("[import:local] Wrote data/products.json")
    print("[import:local] Wrote data/current-skus.json")
    print("[import:local] Wrote data/product-review.json")
    print("[import:local] Wrote data/local-workbook-import-report.md")
    print(f"[import:local] Products={product_count}; master_cn={master_count}; review_items={review_count}; current_skus={current_sku_count}; garment_entries={garment_count}")


if __name__ == "__main__":
    main()
