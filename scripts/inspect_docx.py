from docx import Document
from collections import Counter

doc = Document(r"c:\Users\Danial Khan\Downloads\Eventora_FYP_Final.docx")
styles = Counter()
print("paragraphs:", len(doc.paragraphs))
print("tables:", len(doc.tables))
print("sections:", len(doc.sections))

out = []
for i, p in enumerate(doc.paragraphs):
    t = (p.text or "").strip()
    if not t:
        continue
    style = p.style.name if p.style else ""
    styles[style] += 1
    out.append(f"[{i}] ({style}) {t[:160]}")

print("--- styles ---")
for k, v in styles.most_common(25):
    print(f"{v:4d} {k}")
print("--- first content ---")
print("\n".join(out[:80]))
print("--- last content ---")
print("\n".join(out[-40:]))
print("--- tables sample ---")
for ti, table in enumerate(doc.tables[:5]):
    print(f"TABLE {ti}: {len(table.rows)}x{len(table.columns)}")
    for r, row in enumerate(table.rows[:4]):
        cells = [c.text.strip().replace("\n", " ")[:40] for c in row.cells]
        print(" | ".join(cells))
