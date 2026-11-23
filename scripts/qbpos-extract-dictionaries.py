"""Extract the embedded qdbapi data dictionaries from QBPOS native resource DLLs.

QBPOSRepo.dll / QBPOSDDRepo.dll contain an embedded `<?xml ... <qdbapi>` document
with one <record> per field. This script recovers it byte-exact and writes JSON.

Usage: python scripts/qbpos-extract-dictionaries.py [install_path] [out_dir]
"""

import json
import os
import sys
import xml.etree.ElementTree as ET

sys.stdout.reconfigure(encoding="utf-8")

DEFAULT_INSTALL = r"C:\Program Files (x86)\Intuit\QuickBooks Point of Sale 11.0"
install = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_INSTALL
out_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.environ.get("TEMP", "."), "opencode", "qbpos-dd")
os.makedirs(out_dir, exist_ok=True)


def extract(dll_name: str) -> list[dict]:
    data = open(os.path.join(install, dll_name), "rb").read()
    start = data.find(b"<?xml")
    end = data.find(b"</qdbapi>", start)
    if start < 0 or end < 0:
        raise RuntimeError(f"No embedded qdbapi document in {dll_name}")
    text = data[start : end + len(b"</qdbapi>")].decode("utf-8", errors="replace")
    with open(os.path.join(out_dir, f"{dll_name}.dd.xml"), "w", encoding="utf-8") as handle:
        handle.write(text)
    root = ET.fromstring(text)
    records: list[dict] = []
    for record in root.findall(".//record"):
        item: dict = {}
        for child in record:
            value = (child.text or "").strip()
            if child.tag in item:
                if not isinstance(item[child.tag], list):
                    item[child.tag] = [item[child.tag]]
                item[child.tag].append(value)
            else:
                item[child.tag] = value
        records.append(item)
    with open(os.path.join(out_dir, f"{dll_name}.dd.json"), "w", encoding="utf-8") as handle:
        json.dump(records, handle, ensure_ascii=False, indent=1)
    print(f"{dll_name}: {len(records)} records -> {out_dir}")
    return records


for name in ("QBPOSRepo.dll", "QBPOSDDRepo.dll"):
    extract(name)
