"""Enumerate QBPOS report definitions embedded in *.storage files.

Format discovered: records are prefixed by a 16-byte header followed by payloads.
XML payloads starting with `<?xml ... <RPRO_REPORT>` are ReportPro print templates.
The script scans for XML boundaries, parses SchemaName and field captions, and
writes raw XML plus an index. It also classifies the other storage files.

Usage: python scripts/qbpos-reports-probe.py [install_path] [out_dir]
"""

import json
import os
import re
import sys
import xml.etree.ElementTree as ET

sys.stdout.reconfigure(encoding="utf-8")

DEFAULT_INSTALL = r"C:\Program Files (x86)\Intuit\QuickBooks Point of Sale 11.0"
install = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_INSTALL
out_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.environ.get("TEMP", "."), "opencode", "qbpos-reports")
os.makedirs(out_dir, exist_ok=True)

results: list[dict] = []
for filename in ("design.storage", "reports.storage", "office.storage", "layouts.storage"):
    path = os.path.join(install, filename)
    if not os.path.exists(path):
        continue
    data = open(path, "rb").read()
    starts = [m.start() for m in re.finditer(rb'<\?xml version="1\.0"\?><RPRO_REPORT>', data)]
    if not starts:
        print(f"{filename}: no RPRO_REPORT XML; size={len(data)} bytes (compressed/encrypted storage)")
    else:
        print(f"{filename}: {len(starts)} RPRO_REPORT XML payloads; size={len(data)} bytes")

    for index, start in enumerate(starts):
        end_marker = data.find(b"</RPRO_REPORT>", start)
        if end_marker < 0:
            continue
        end = end_marker + len(b"</RPRO_REPORT>")
        text = data[start:end].decode("utf-8", errors="replace")
        try:
            root = ET.fromstring(text)
        except ET.ParseError as exc:
            print(f"  [{index}] parse error at offset {start}: {exc}")
            continue
        engine_header = root.find("EngineHeader")
        schema = engine_header.get("SchemaName") if engine_header is not None else "?"
        fields: dict[str, dict] = {}
        for element in root.iter():
            field_name = element.get("FieldName")
            if field_name:
                caption = element.get("Caption") or element.get("FldTitle") or ""
                fields.setdefault(field_name, {"caption": caption.strip(), "kind": element.tag.split(".")[-1]})
        results.append(
            {
                "source_file": filename,
                "offset": start,
                "schema": schema,
                "field_count": len(fields),
                "fields": fields,
            }
        )
        safe = re.sub(r"[^A-Za-z0-9_-]", "_", schema or f"unknown{index}")
        with open(os.path.join(out_dir, f"{filename}.{index:03d}.{safe}.xml"), "w", encoding="utf-8") as handle:
            handle.write(text)

with open(os.path.join(out_dir, "report-index.json"), "w", encoding="utf-8") as handle:
    json.dump(results, handle, ensure_ascii=False, indent=1)

schemas: dict[str, list[dict]] = {}
for entry in results:
    schemas.setdefault(entry["schema"], []).append(entry)
print(f"TOTAL reports: {len(results)}, distinct schemas: {len(schemas)}")
for schema, entries in sorted(schemas.items()):
    print(f"  {schema}: {len(entries)} template(s), fields={entries[0]['field_count']}")
