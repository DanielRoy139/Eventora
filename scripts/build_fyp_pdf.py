"""
Build a uniquely designed Eventora FYP PDF from the Word documentation.
Title page image first, burgundy/cream/gold heading theme throughout.
"""
from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from PIL import Image as PILImage
from reportlab.lib.colors import HexColor, Color, white, black
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch, mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
    PageBreak,
    ListFlowable,
    ListItem,
    Flowable,
    Image,
    HRFlowable,
)

# ── Eventora brand colors (from title poster) ─────────────────────────
BURGUNDY = HexColor("#6B1C2E")
BURGUNDY_DARK = HexColor("#4A1420")
GOLD = HexColor("#C4A574")
GOLD_LIGHT = HexColor("#E8D5B5")
CREAM = HexColor("#F7F2EA")
CREAM_PAGE = HexColor("#FBF7F1")
CHARCOAL = HexColor("#2C1810")
MUTED = HexColor("#6B5B54")
ROW_ALT = HexColor("#F3EDE4")

DOCX = Path(r"c:\Users\Danial Khan\Downloads\Eventora_FYP_Final.docx")
TITLE_IMG = Path(r"C:\Users\Danial Khan\Projects\eventora\Eventora-FYP-Poster-With-Roles.png")
OUT_PDF = Path(r"c:\Users\Danial Khan\Downloads\Eventora_FYP_Final_Designed.pdf")
OUT_PDF_PROJECT = Path(r"C:\Users\Danial Khan\Projects\eventora\Eventora_FYP_Final_Designed.pdf")

PAGE_W, PAGE_H = A4
MARGIN_L = 22 * mm
MARGIN_R = 22 * mm
MARGIN_T = 24 * mm
MARGIN_B = 22 * mm


def register_fonts():
    candidates = [
        (r"C:\Windows\Fonts\georgia.ttf", "BodySerif"),
        (r"C:\Windows\Fonts\georgiab.ttf", "BodySerifBold"),
        (r"C:\Windows\Fonts\arial.ttf", "BodySans"),
        (r"C:\Windows\Fonts\arialbd.ttf", "BodySansBold"),
        (r"C:\Windows\Fonts\GARA.TTF", "Display"),
        (r"C:\Windows\Fonts\GARABD.TTF", "DisplayBold"),
    ]
    registered = {}
    for path, name in candidates:
        if Path(path).exists():
            try:
                pdfmetrics.registerFont(TTFont(name, path))
                registered[name] = name
            except Exception:
                pass
    body = registered.get("BodySans", "Helvetica")
    body_b = registered.get("BodySansBold", "Helvetica-Bold")
    display = registered.get("DisplayBold") or registered.get("BodySerifBold") or body_b
    display_reg = registered.get("Display") or registered.get("BodySerif") or body
    return body, body_b, display, display_reg


BODY, BODY_B, DISPLAY, DISPLAY_REG = register_fonts()


def looks_heading(text: str) -> str | None:
    """Return heading level 'h1'|'h2'|'h3' or None."""
    t = text.strip()
    if not t or len(t) > 120:
        return None

    # All-caps section titles
    letters = re.sub(r"[^A-Za-z]", "", t)
    if letters and letters.isupper() and len(t.split()) <= 10:
        return "h1"

    # Numbered major sections: "1. Customer Module", "18. Booking..."
    if re.match(r"^\d{1,2}\.\s+[A-Z].{3,80}$", t) and not t.endswith("."):
        return "h2"

    # Title-case endings with colon used as headings in this doc
    colon_heads = {
        "introduction", "problem statement", "objectives", "project scope",
        "system modules", "conclusion", "event cost comparison",
        "methodology", "literature review", "requirements", "system architecture",
        "database design", "implementation", "testing", "future work",
        "references", "acknowledgement", "acknowledgment", "abstract",
    }
    key = t.rstrip(":").strip().lower()
    if key in colon_heads:
        return "h1"
    if t.endswith(":") and len(t.split()) <= 8 and t[0].isupper():
        # Avoid treating sentences as headings
        if not re.search(r"\band\b|\bthe\b|\bto\b|\bfor\b|\bof\b", t.lower()) or len(t.split()) <= 4:
            return "h2"

    # Module / subsection pattern ending with Module
    if re.match(r"^\d+\.\s+.+(Module|Dashboard|System|Panel|Policy)$", t):
        return "h2"

    return None


def is_list_item(text: str) -> bool:
    return bool(re.match(r"^(\d+\.|[-•●▪])\s+", text.strip())) or (
        text.strip() and not text.strip().endswith(".") and len(text.split()) <= 8
        and text[0].isupper() and looks_heading(text) is None
        and not text.endswith(":")
    )


def escape_xml(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


class AccentBar(Flowable):
    def __init__(self, width, color=GOLD, height=2.2):
        super().__init__()
        self.width = width
        self.color = color
        self.height = height

    def wrap(self, availWidth, availHeight):
        return self.width or availWidth, self.height + 4

    def draw(self):
        w = self.width or self._frameWidth if hasattr(self, "_frameWidth") else 80
        self.canv.setFillColor(self.color)
        self.canv.roundRect(0, 2, min(w, 70), self.height, 1, fill=1, stroke=0)
        self.canv.setFillColor(BURGUNDY)
        self.canv.roundRect(8, 2, min(w, 42), self.height, 1, fill=1, stroke=0)


class SectionBanner(Flowable):
    """Full-width burgundy heading banner for major chapters."""

    def __init__(self, text, width):
        super().__init__()
        self.text = text
        self.box_width = width
        self._h = 28

    def wrap(self, availWidth, availHeight):
        self.box_width = availWidth
        return availWidth, self._h + 10

    def draw(self):
        c = self.canv
        c.setFillColor(BURGUNDY)
        c.roundRect(0, 4, self.box_width, self._h, 6, fill=1, stroke=0)
        c.setFillColor(GOLD)
        c.rect(0, 4, 5, self._h, fill=1, stroke=0)
        c.setFillColor(white)
        c.setFont(DISPLAY if DISPLAY != "Helvetica-Bold" else "Helvetica-Bold", 12)
        label = self.text.upper() if len(self.text) < 40 else self.text
        c.drawString(16, 13, label)


def make_styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name="CoverKicker",
        fontName=BODY_B,
        fontSize=9,
        textColor=GOLD,
        alignment=TA_CENTER,
        spaceAfter=6,
        tracking=2,
    ))
    styles.add(ParagraphStyle(
        name="H1",
        fontName=DISPLAY if DISPLAY != "Helvetica-Bold" else BODY_B,
        fontSize=16,
        textColor=BURGUNDY,
        spaceBefore=18,
        spaceAfter=8,
        leading=20,
    ))
    styles.add(ParagraphStyle(
        name="H2",
        fontName=BODY_B,
        fontSize=12.5,
        textColor=BURGUNDY_DARK,
        spaceBefore=14,
        spaceAfter=6,
        leading=16,
    ))
    styles.add(ParagraphStyle(
        name="H3",
        fontName=BODY_B,
        fontSize=11,
        textColor=HexColor("#8B3A4A"),
        spaceBefore=10,
        spaceAfter=4,
        leading=14,
    ))
    styles.add(ParagraphStyle(
        name="BodyTextJust",
        fontName=BODY,
        fontSize=10,
        textColor=CHARCOAL,
        alignment=TA_JUSTIFY,
        spaceBefore=2,
        spaceAfter=7,
        leading=15,
        firstLineIndent=0,
    ))
    styles.add(ParagraphStyle(
        name="BulletItem",
        fontName=BODY,
        fontSize=10,
        textColor=CHARCOAL,
        leftIndent=14,
        spaceBefore=1,
        spaceAfter=3,
        leading=14,
        bulletIndent=0,
    ))
    styles.add(ParagraphStyle(
        name="TOCEntry",
        fontName=BODY,
        fontSize=10,
        textColor=CHARCOAL,
        spaceBefore=3,
        spaceAfter=3,
        leading=14,
    ))
    styles.add(ParagraphStyle(
        name="FooterNote",
        fontName=BODY,
        fontSize=8,
        textColor=MUTED,
        alignment=TA_CENTER,
    ))
    styles.add(ParagraphStyle(
        name="TableCell",
        fontName=BODY,
        fontSize=9,
        textColor=CHARCOAL,
        leading=12,
    ))
    styles.add(ParagraphStyle(
        name="TableHeader",
        fontName=BODY_B,
        fontSize=9,
        textColor=white,
        leading=12,
    ))
    return styles


def draw_page_chrome(canvas, doc):
    canvas.saveState()
    # cream page wash
    canvas.setFillColor(CREAM_PAGE)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)

    # top gold line
    canvas.setStrokeColor(GOLD)
    canvas.setLineWidth(1.2)
    canvas.line(MARGIN_L, PAGE_H - 14 * mm, PAGE_W - MARGIN_R, PAGE_H - 14 * mm)
    canvas.setStrokeColor(BURGUNDY)
    canvas.setLineWidth(0.6)
    canvas.line(MARGIN_L, PAGE_H - 14.8 * mm, PAGE_W - MARGIN_R, PAGE_H - 14.8 * mm)

    # header brand
    canvas.setFillColor(BURGUNDY)
    canvas.setFont(BODY_B, 8)
    canvas.drawString(MARGIN_L, PAGE_H - 12 * mm, "EVENTORA")
    canvas.setFillColor(MUTED)
    canvas.setFont(BODY, 7.5)
    canvas.drawRightString(PAGE_W - MARGIN_R, PAGE_H - 12 * mm, "FYP Documentation  ·  Session 2023–2026")

    # footer bar
    canvas.setFillColor(BURGUNDY)
    canvas.rect(0, 0, PAGE_W, 12 * mm, fill=1, stroke=0)
    canvas.setFillColor(GOLD)
    canvas.rect(0, 12 * mm, PAGE_W, 1.2, fill=1, stroke=0)
    canvas.setFillColor(white)
    canvas.setFont(BODY, 8)
    canvas.drawString(MARGIN_L, 4.5 * mm, "Federal Urdu University  ·  Department of Computer Science")
    canvas.drawRightString(PAGE_W - MARGIN_R, 4.5 * mm, f"Page {doc.page}")

    # side accent
    canvas.setFillColor(GOLD_LIGHT)
    canvas.rect(0, 12 * mm, 3, PAGE_H - 26 * mm, fill=1, stroke=0)
    canvas.setFillColor(BURGUNDY)
    canvas.rect(0, PAGE_H * 0.55, 3, 40 * mm, fill=1, stroke=0)

    canvas.restoreState()


def draw_blank_page(canvas, doc):
    """Title image page — minimal chrome."""
    canvas.saveState()
    canvas.setFillColor(CREAM_PAGE)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    canvas.restoreState()


def extract_blocks(doc: Document):
    blocks = []
    # Skip first few title-ish paras (we replace with image)
    skip_until = 0
    texts = [(i, (p.text or "").strip()) for i, p in enumerate(doc.paragraphs)]
    # detect end of embedded title
    for i, t in texts[:15]:
        if t.lower().startswith("introduction"):
            skip_until = i
            break

    for i, p in enumerate(doc.paragraphs):
        if i < skip_until:
            continue
        t = (p.text or "").strip()
        if not t:
            continue
        # Fix encoding glitches
        t = t.replace("\uFFFD", "-").replace("�", "-")
        level = looks_heading(t)
        if level:
            blocks.append(("heading", level, t.rstrip(":")))
        else:
            blocks.append(("para", None, t))

    # tables after content positions — append at end of related sections via sequential insert
    # For simplicity include tables at the end in order they appear, tagged
    for table in doc.tables:
        rows = []
        for row in table.rows:
            rows.append([c.text.strip().replace("\n", " ") for c in row.cells])
        # skip membership table (on title page)
        if rows and "Group Member" in (rows[0][0] if rows[0] else ""):
            continue
        blocks.append(("table", None, rows))
    return blocks


def refine_list_grouping(blocks):
    """Mark short consecutive caps-like lines under an intro as bullets when appropriate."""
    refined = []
    for idx, (kind, meta, data) in enumerate(blocks):
        if kind != "para":
            refined.append((kind, meta, data))
            continue
        # numbered list lines from original: "1. Limited venue..."
        if re.match(r"^\d+\.\s+", data) and "\n" in data:
            # multi line numbered in one para
            for line in data.split("\n"):
                line = line.strip()
                if line:
                    refined.append(("bullet", None, re.sub(r"^\d+\.\s*", "", line)))
            continue
        if re.match(r"^\d+\.\s+", data) and looks_heading(data) is None:
            refined.append(("bullet", None, re.sub(r"^\d+\.\s*", "", data)))
            continue

        # Detect feature-list style short lines (no period, short)
        prev = refined[-1] if refined else None
        nxt = blocks[idx + 1] if idx + 1 < len(blocks) else None
        short = (
            len(data.split()) <= 8
            and not data.endswith(".")
            and not data.endswith(":")
            and data[0].isupper()
            and looks_heading(data) is None
        )
        neighbors_short = False
        if prev and prev[0] == "bullet":
            neighbors_short = True
        if nxt and nxt[0] == "para":
            nt = nxt[2]
            if len(nt.split()) <= 8 and not nt.endswith(".") and looks_heading(nt) is None:
                neighbors_short = neighbors_short or short
        if short and neighbors_short:
            refined.append(("bullet", None, data))
        else:
            refined.append(("para", None, data))
    return refined


def build_table(rows, styles, col_width):
    if not rows:
        return Spacer(1, 1)
    ncol = max(len(r) for r in rows)
    data = []
    for ri, row in enumerate(rows):
        cells = []
        for ci in range(ncol):
            raw = row[ci] if ci < len(row) else ""
            style = styles["TableHeader"] if ri == 0 else styles["TableCell"]
            cells.append(Paragraph(escape_xml(raw), style))
        data.append(cells)

    widths = [col_width / ncol] * ncol
    # heuristic wider first col
    if ncol == 3:
        widths = [col_width * 0.22, col_width * 0.53, col_width * 0.25]
    elif ncol == 2:
        widths = [col_width * 0.55, col_width * 0.45]

    t = Table(data, colWidths=widths, repeatRows=1)
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), BURGUNDY),
        ("TEXTCOLOR", (0, 0), (-1, 0), white),
        ("FONTNAME", (0, 0), (-1, 0), BODY_B),
        ("ALIGN", (0, 0), (-1, 0), "LEFT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("GRID", (0, 0), (-1, -1), 0.4, GOLD_LIGHT),
        ("BOX", (0, 0), (-1, -1), 1, BURGUNDY),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, ROW_ALT]),
    ]
    t.setStyle(TableStyle(style_cmds))
    return t


def build_pdf():
    docx = Document(str(DOCX))
    styles = make_styles()
    content_width = PAGE_W - MARGIN_L - MARGIN_R

    blocks = refine_list_grouping(extract_blocks(docx))

    story = []

    # ── Title page (full bleed image) ──
    if TITLE_IMG.exists():
        img = PILImage.open(TITLE_IMG)
        iw, ih = img.size
        max_w = PAGE_W - 12 * mm
        max_h = PAGE_H - 12 * mm
        scale = min(max_w / iw, max_h / ih) * 0.98
        tw, th = iw * scale, ih * scale
        # Center vertically with a small top spacer inside the title frame
        top_pad = max(0, (PAGE_H - 10 * mm - th) / 2)
        story.append(Spacer(1, min(top_pad, 8 * mm)))
        story.append(Image(str(TITLE_IMG), width=tw, height=th, kind="proportional"))
        story.append(PageBreak())

    # ── Designed inner cover / TOC-ish intro band ──
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("FINAL YEAR PROJECT DOCUMENTATION", styles["CoverKicker"]))
    story.append(Paragraph(
        escape_xml("Eventora — Smart Event Venue Booking &amp; Management System"),
        ParagraphStyle(
            "InnerTitle",
            fontName=DISPLAY if DISPLAY != "Helvetica-Bold" else BODY_B,
            fontSize=18,
            textColor=BURGUNDY,
            alignment=TA_CENTER,
            leading=22,
            spaceAfter=6,
        ),
    ))
    story.append(AccentBar(content_width))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph(
        escape_xml(
            "BSCS Section B  ·  Session 2023–2026  ·  Department of Computer Science<br/>"
            "Federal Urdu University of Arts, Science &amp; Technology<br/>"
            "Supervised by Maam Salwa"
        ),
        ParagraphStyle(
            "Meta",
            fontName=BODY,
            fontSize=9,
            textColor=MUTED,
            alignment=TA_CENTER,
            leading=13,
            spaceAfter=10,
        ),
    ))

    # Team strip
    team = [
        [Paragraph("<b>Member</b>", styles["TableHeader"]),
         Paragraph("<b>Role</b>", styles["TableHeader"]),
         Paragraph("<b>Seat No</b>", styles["TableHeader"])],
        [Paragraph("Huraina", styles["TableCell"]),
         Paragraph("Group Leader", styles["TableCell"]),
         Paragraph("21122227", styles["TableCell"])],
        [Paragraph("Danial Khan", styles["TableCell"]),
         Paragraph("Lead Full-Stack Developer", styles["TableCell"]),
         Paragraph("21122121", styles["TableCell"])],
        [Paragraph("Syed Shahmeer", styles["TableCell"]),
         Paragraph("UI/UX Designer", styles["TableCell"]),
         Paragraph("21122189", styles["TableCell"])],
        [Paragraph("Muhammad Areeb", styles["TableCell"]),
         Paragraph("Database Expert", styles["TableCell"]),
         Paragraph("21122122", styles["TableCell"])],
    ]
    team_t = Table(team, colWidths=[content_width * 0.32, content_width * 0.43, content_width * 0.25])
    team_t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BURGUNDY),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, ROW_ALT]),
        ("BOX", (0, 0), (-1, -1), 1, BURGUNDY),
        ("GRID", (0, 0), (-1, -1), 0.4, GOLD_LIGHT),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(team_t)
    story.append(PageBreak())

    # ── Body content ──
    h1_count = 0
    for kind, meta, data in blocks:
        if kind == "heading":
            title = data.strip()
            if meta == "h1":
                h1_count += 1
                if h1_count > 1:
                    story.append(Spacer(1, 4 * mm))
                story.append(KeepTogether([
                    SectionBanner(title, content_width),
                    Spacer(1, 3 * mm),
                ]))
            elif meta == "h2":
                story.append(KeepTogether([
                    Paragraph(escape_xml(title), styles["H2"]),
                    AccentBar(40),
                    Spacer(1, 2 * mm),
                ]))
            else:
                story.append(Paragraph(escape_xml(title), styles["H3"]))
        elif kind == "bullet":
            story.append(Paragraph(f"<font color='#6B1C2E'>◆</font>  {escape_xml(data)}", styles["BulletItem"]))
        elif kind == "table":
            story.append(Spacer(1, 3 * mm))
            story.append(build_table(data, styles, content_width))
            story.append(Spacer(1, 4 * mm))
        else:
            # Split multi-sentence dense paras ok
            story.append(Paragraph(escape_xml(data), styles["BodyTextJust"]))

    # Closing page
    story.append(Spacer(1, 10 * mm))
    story.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceBefore=4, spaceAfter=8))
    story.append(Paragraph(
        escape_xml("— End of Eventora FYP Documentation —"),
        ParagraphStyle(
            "End",
            fontName=BODY_B,
            fontSize=10,
            textColor=BURGUNDY,
            alignment=TA_CENTER,
            spaceBefore=6,
        ),
    ))
    story.append(Paragraph(
        escape_xml("Designed for Final Year Project presentation · Eventora brand theme"),
        styles["FooterNote"],
    ))

    # Document templates
    frame_title = Frame(5 * mm, 5 * mm, PAGE_W - 10 * mm, PAGE_H - 10 * mm, id="title")
    frame_body = Frame(MARGIN_L, MARGIN_B + 4 * mm, content_width, PAGE_H - MARGIN_T - MARGIN_B - 2 * mm, id="body")

    def first_page(canvas, doc):
        draw_blank_page(canvas, doc)

    def later_pages(canvas, doc):
        draw_page_chrome(canvas, doc)

    pdf = BaseDocTemplate(
        str(OUT_PDF),
        pagesize=A4,
        title="Eventora — Smart Event Venue Booking & Management System",
        author="Eventora FYP Group — Huraina, Danial Khan, Syed Shahmeer, Muhammad Areeb",
        subject="Final Year Project Documentation",
    )
    pdf.addPageTemplates([
        PageTemplate(id="TitlePage", frames=[frame_title], onPage=first_page),
        PageTemplate(id="Body", frames=[frame_body], onPage=later_pages),
    ])

    from reportlab.platypus.doctemplate import NextPageTemplate

    rebuilt = []
    first_break_handled = False
    for item in story:
        if isinstance(item, PageBreak) and not first_break_handled:
            rebuilt.append(NextPageTemplate("Body"))
            rebuilt.append(item)
            first_break_handled = True
        else:
            rebuilt.append(item)

    pdf.build(rebuilt)

    OUT_PDF_PROJECT.write_bytes(OUT_PDF.read_bytes())
    print(f"PDF written: {OUT_PDF}")
    print(f"Copy: {OUT_PDF_PROJECT}")
    print(f"Blocks: {len(blocks)}")


if __name__ == "__main__":
    build_pdf()
