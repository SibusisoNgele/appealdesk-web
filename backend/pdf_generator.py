"""
Pure-Python Multi-Page Branded A4 PDF 1.4 Generator.
Zero external binaries or native extensions, working identically on Windows Python 3.15
and Vercel Python Serverless Functions.
"""

import textwrap
from datetime import datetime, timezone

from backend.case_engine import DEFAULT_FACULTIES, PLANS, STAGES, build_case_diagnostic

PAGE_W = 595.28  # A4 width in pt
PAGE_H = 841.89  # A4 height in pt
MARGIN_X = 48.0


def _pdf_escape(text: str) -> str:
    # Transliterate common Unicode typography to clean WinAnsi/Latin-1 PDF characters
    replacements = {
        "\u2014": " - ",
        "\u2013": "-",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2022": "*",
        "\u00b7": "|",
        "\u2192": "->",
        "\u2264": "<=",
        "\u2265": ">=",
        "\u00a0": " ",
    }
    for k, v in replacements.items():
        text = text.replace(k, v)
    safe = text.encode("latin-1", errors="replace").decode("latin-1")
    return safe.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class BrandedA4PdfBuilder:
    def __init__(self, doc_title: str, doc_subtitle: str, badge_text: str) -> None:
        self.doc_title = doc_title
        self.doc_subtitle = doc_subtitle
        self.badge_text = badge_text
        self.pages: list[list[str]] = []
        self.y = 0.0
        self._start_new_page(is_first=True)

    def _start_new_page(self, is_first: bool = False) -> None:
        cmds: list[str] = []
        if is_first:
            # Top Wits-Navy Institutional Header Band
            cmds.append("0.000 0.157 0.333 rg")
            cmds.append(f"0 {PAGE_H - 96:.2f} {PAGE_W:.2f} 96 re f")
            cmds.append("0.051 0.278 0.522 rg")
            cmds.append(f"0 {PAGE_H - 101:.2f} {PAGE_W:.2f} 5 re f")

            # Header Title & Subtitle
            cmds.append("0.74 0.87 0.99 rg")
            cmds.append(f"BT /F2 9 Tf {MARGIN_X:.2f} {PAGE_H - 28:.2f} Td ({_pdf_escape(self.badge_text.upper())}) Tj ET")
            cmds.append("1 1 1 rg")
            cmds.append(f"BT /F2 17 Tf {MARGIN_X:.2f} {PAGE_H - 54:.2f} Td ({_pdf_escape(self.doc_title)}) Tj ET")
            cmds.append("0.88 0.93 0.98 rg")
            cmds.append(f"BT /F1 9.5 Tf {MARGIN_X:.2f} {PAGE_H - 74:.2f} Td ({_pdf_escape(self.doc_subtitle)}) Tj ET")
            self.y = PAGE_H - 126.0
        else:
            # Slim continuation header bar
            cmds.append("0.000 0.157 0.333 rg")
            cmds.append(f"0 {PAGE_H - 36:.2f} {PAGE_W:.2f} 36 re f")
            cmds.append("1 1 1 rg")
            cmds.append(f"BT /F2 9.5 Tf {MARGIN_X:.2f} {PAGE_H - 22:.2f} Td ({_pdf_escape(self.doc_title)}) Tj ET")
            self.y = PAGE_H - 64.0
        self.pages.append(cmds)

    def _ensure_space(self, needed_pt: float) -> None:
        if self.y - needed_pt < 58.0:
            self._start_new_page(is_first=False)

    def add_meta_box(self, pairs: list[tuple[str, str]]) -> None:
        row_h = 16.0
        box_h = 18.0 + len(pairs) * row_h
        self._ensure_space(box_h + 14.0)
        top_y = self.y
        bottom_y = top_y - box_h
        cmds = self.pages[-1]
        cmds.append("0.945 0.969 0.996 rg")
        cmds.append(f"{MARGIN_X:.2f} {bottom_y:.2f} {PAGE_W - 2 * MARGIN_X:.2f} {box_h:.2f} re f")
        cmds.append("0.000 0.157 0.333 rg")
        cmds.append(f"{MARGIN_X:.2f} {bottom_y:.2f} 4 {box_h:.2f} re f")

        cur_y = top_y - 18.0
        for label, value in pairs:
            cmds.append("0.000 0.157 0.333 rg")
            cmds.append(f"BT /F2 9.5 Tf {MARGIN_X + 14:.2f} {cur_y:.2f} Td ({_pdf_escape(label + ':')}) Tj ET")
            cmds.append("0.12 0.16 0.23 rg")
            cmds.append(f"BT /F1 9.5 Tf {MARGIN_X + 150:.2f} {cur_y:.2f} Td ({_pdf_escape(value[:78])}) Tj ET")
            cur_y -= row_h
        self.y = bottom_y - 16.0

    def add_section_heading(self, text: str) -> None:
        self._ensure_space(34.0)
        cmds = self.pages[-1]
        cmds.append("0.000 0.157 0.333 rg")
        cmds.append(f"BT /F2 12 Tf {MARGIN_X:.2f} {self.y:.2f} Td ({_pdf_escape(text)}) Tj ET")
        cmds.append("0.80 0.86 0.93 RG 0.8 w")
        cmds.append(f"{MARGIN_X:.2f} {self.y - 5:.2f} m {PAGE_W - MARGIN_X:.2f} {self.y - 5:.2f} l S")
        self.y -= 22.0

    def add_paragraph(self, text: str, font_size: float = 10.0, bold: bool = False, indent: float = 0.0) -> None:
        if not text:
            return
        max_chars = max(40, int((PAGE_W - 2 * MARGIN_X - indent) / (font_size * 0.53)))
        font_ref = "/F2" if bold else "/F1"
        line_h = font_size * 1.45

        for raw_para in text.splitlines():
            stripped = raw_para.rstrip()
            if not stripped:
                self.y -= line_h * 0.55
                continue
            wrapped = textwrap.wrap(stripped, width=max_chars, break_long_words=True, replace_whitespace=False) or [""]
            for line in wrapped:
                self._ensure_space(line_h + 6.0)
                cmds = self.pages[-1]
                cmds.append("0.14 0.18 0.25 rg")
                cmds.append(f"BT {font_ref} {font_size:.1f} Tf {MARGIN_X + indent:.2f} {self.y:.2f} Td ({_pdf_escape(line)}) Tj ET")
                self.y -= line_h
        self.y -= 6.0

    def add_bullet(self, text: str, font_size: float = 9.8) -> None:
        max_chars = max(40, int((PAGE_W - 2 * MARGIN_X - 16.0) / (font_size * 0.53)))
        line_h = font_size * 1.42
        lines = textwrap.wrap(text.strip(), width=max_chars, break_long_words=True) or [""]
        for idx, line in enumerate(lines):
            self._ensure_space(line_h + 4.0)
            cmds = self.pages[-1]
            if idx == 0:
                cmds.append("0.051 0.278 0.522 rg")
                cmds.append(f"BT /F2 {font_size:.1f} Tf {MARGIN_X + 4:.2f} {self.y:.2f} Td (*) Tj ET")
            cmds.append("0.14 0.18 0.25 rg")
            cmds.append(f"BT /F1 {font_size:.1f} Tf {MARGIN_X + 16:.2f} {self.y:.2f} Td ({_pdf_escape(line)}) Tj ET")
            self.y -= line_h
        self.y -= 3.0

    def build_bytes(self) -> bytes:
        total_pages = len(self.pages)
        generated_stamp = datetime.now(timezone.utc).strftime("%d %b %Y %H:%M UTC")
        for idx, cmds in enumerate(self.pages, start=1):
            cmds.append("0.84 0.88 0.93 RG 0.6 w")
            cmds.append(f"{MARGIN_X:.2f} 42 m {PAGE_W - MARGIN_X:.2f} 42 l S")
            cmds.append("0.42 0.48 0.56 rg")
            footer_left = f"Academic Appeal Desk | Confidential Student Readmissions Document | Generated {generated_stamp}"
            footer_right = f"Page {idx} of {total_pages}"
            cmds.append(f"BT /F1 8 Tf {MARGIN_X:.2f} 28 Td ({_pdf_escape(footer_left)}) Tj ET")
            cmds.append(f"BT /F2 8 Tf {PAGE_W - MARGIN_X - 54:.2f} 28 Td ({_pdf_escape(footer_right)}) Tj ET")

        objects: list[bytes] = []

        def add_obj(data: bytes) -> int:
            objects.append(data)
            return len(objects)

        font_reg = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
        font_bold = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
        pages_obj_num = add_obj(b"")  # placeholder

        page_obj_nums = []
        for cmds in self.pages:
            stream_bytes = ("\n".join(cmds) + "\n").encode("latin-1", errors="replace")
            content_obj = add_obj(
                f"<< /Length {len(stream_bytes)} >>\nstream\n".encode("ascii")
                + stream_bytes
                + b"endstream"
            )
            page_dict = (
                f"<< /Type /Page /Parent {pages_obj_num} 0 R "
                f"/MediaBox [0 0 {PAGE_W:.2f} {PAGE_H:.2f}] "
                f"/Resources << /Font << /F1 {font_reg} 0 R /F2 {font_bold} 0 R >> >> "
                f"/Contents {content_obj} 0 R >>"
            ).encode("ascii")
            page_obj_nums.append(add_obj(page_dict))

        kids = " ".join(f"{n} 0 R" for n in page_obj_nums)
        objects[pages_obj_num - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_obj_nums)} >>".encode("ascii")
        catalog_obj = add_obj(f"<< /Type /Catalog /Pages {pages_obj_num} 0 R >>".encode("ascii"))

        out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets = [0]
        for num, obj_bytes in enumerate(objects, start=1):
            offsets.append(len(out))
            out.extend(f"{num} 0 obj\n".encode("ascii"))
            out.extend(obj_bytes)
            out.extend(b"\nendobj\n")

        xref_pos = len(out)
        out.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
        out.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
        out.extend(
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_obj} 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
        )
        return bytes(out)


def generate_case_pdf(doc_type: str, user: dict, case_row: dict, app: dict, forms: list[dict], questions: list[dict], files: list[dict]) -> tuple[str, bytes]:
    """Generate a real tailored A4 PDF document for the client's specific case."""
    full_name = user.get("full_name") or "Student Applicant"
    email = user.get("email") or ""
    ticket = case_row.get("ticket_ref") or "AAD-2026"
    diag = build_case_diagnostic(full_name, app)
    stage_meta = next((s for s in STAGES if s["key"] == case_row.get("stage")), STAGES[0])
    plan = PLANS.get(case_row.get("plan_tier") or "tier2", PLANS["tier2"])
    safe_ticket = ticket.replace(" ", "_")

    if doc_type == "case-summary":
        pdf = BrandedA4PdfBuilder(
            "Client Case Diagnostic & Executive Summary",
            f"Prepared for {full_name} | Ref: {ticket} | {diag['faculty_name']}",
            "Academic Appeal Desk - Confidential Case Profile",
        )
        pdf.add_meta_box([
            ("Applicant Name", full_name),
            ("Email / Student No", f"{email}  |  Student No: {app.get('studentNumber') or 'Pending'}"),
            ("Faculty & Desk", f"{diag['faculty_name']} ({diag['desk_name']})"),
            ("Assigned Agent", case_row.get("assigned_agent_name") or diag["lead_agent"]),
            ("Current Stage", f"Stage {stage_meta['order']} of 8 - {stage_meta['label']}"),
            ("SIMS Status", f"{diag['code']} ({diag['committee']})"),
            ("Strict 24:00 Cutoff", diag["cutoff"]),
            ("Readiness Score", f"{diag['readiness_score']}% | Payment: {case_row.get('payment_status')}"),
        ])
        pdf.add_section_heading("1. Regulatory & Evidentiary Diagnostic")
        pdf.add_paragraph(diag["summary_text"])
        if app.get("circumstanceNarrative"):
            pdf.add_section_heading("2. Client Extenuating Circumstances Narrative")
            pdf.add_paragraph(str(app.get("circumstanceNarrative")))
        if app.get("remediationPlan"):
            pdf.add_section_heading("3. Proposed 2027 Academic Remediation Plan")
            pdf.add_paragraph(str(app.get("remediationPlan")))
        if forms:
            pdf.add_section_heading("4. Agent Forms & Document Checklist")
            for f in forms:
                pdf.add_bullet(f"{f.get('title', '')} - {f.get('note', '')}")
        return f"{safe_ticket}_Case_Summary.pdf", pdf.build_bytes()

    if doc_type == "appeal-letter":
        pdf = BrandedA4PdfBuilder(
            "Tailored WRC Motivational Appeal Letter",
            f"{full_name} (Student No: {app.get('studentNumber') or 'Pending'}) | {diag['faculty_name']}",
            f"Formal Representation - {diag['committee']} ({ticket})",
        )
        pdf.add_meta_box([
            ("Case Reference", ticket),
            ("Applicant", f"{full_name} ({app.get('studentNumber') or 'Pending'})"),
            ("Qualification", f"{app.get('degreeName') or 'Undergraduate Degree'} ({app.get('yearOfStudy') or 'N/A'})"),
            ("SIMS Code & Cutoff", f"{diag['code']}  |  Deadline: {diag['cutoff']}"),
            ("Reviewing Specialist", case_row.get("assigned_agent_name") or diag["lead_agent"]),
        ])
        letter_text = (case_row.get("appeal_letter_text") or "").strip()
        if not letter_text:
            from backend.case_engine import draft_appeal_letter
            letter_text = draft_appeal_letter(full_name, email, ticket, app, questions)
        pdf.add_section_heading("Motivational Representation")
        pdf.add_paragraph(letter_text, font_size=10.0)
        return f"{safe_ticket}_Appeal_Letter.pdf", pdf.build_bytes()

    if doc_type == "receipt":
        pdf = BrandedA4PdfBuilder(
            "Advisory Fee Statement & Payment Receipt",
            f"Issued to {full_name} ({email}) | Ref: {ticket}",
            "Academic Appeal Desk - Student Billing Statement",
        )
        gross = int(case_row.get("plan_amount_zar") or plan["price_zar"])
        disc = int(case_row.get("discount_pct") or 0)
        net = int(case_row.get("net_amount_zar") or 0)
        pdf.add_meta_box([
            ("Receipt / Matter Ref", ticket),
            ("Client Name", full_name),
            ("Advisory Plan", plan["name"]),
            ("Payment Status", case_row.get("payment_status") or "Unpaid"),
            ("Transaction Reference", case_row.get("payment_ref") or "Pending Settlement"),
            ("Standard Fee (ZAR)", f"R {gross}.00"),
            ("Voucher / Subsidy", f"{disc}% ({case_row.get('voucher_code') or 'None'})"),
            ("Net Amount Payable / Paid", f"R {net}.00"),
        ])
        pdf.add_section_heading("Included Advisory Deliverables")
        for feat in plan["features"]:
            pdf.add_bullet(feat)
        pdf.add_paragraph(
            "Note: Academic Appeal Desk is an independent student advisory service. All personal and medical records are processed in strict compliance with POPIA Act 4 of 2013."
        )
        return f"{safe_ticket}_Payment_Receipt.pdf", pdf.build_bytes()

    # Default / "compiled-pack": Final Compiled Appeal Application & Submission Instructions PDF
    pdf = BrandedA4PdfBuilder(
        "Final Compiled Appeal Pack & Submission Guide",
        f"Ready for Wits Student Self-Service Upload | {full_name} | Ref: {ticket}",
        f"FINAL SUBMISSION PACKAGE - DEADLINE: {diag['cutoff']}",
    )
    pdf.add_meta_box([
        ("Case Reference", ticket),
        ("Applicant & Student No", f"{full_name}  |  {app.get('studentNumber') or 'Pending'}"),
        ("Faculty & Committee", f"{diag['faculty_name']}  |  {diag['committee']}"),
        ("SIMS Code", f"{diag['code']} - {diag['code_title']}"),
        ("Strict 24:00 Cutoff", diag["cutoff"]),
        ("Assigned Specialist", case_row.get("assigned_agent_name") or diag["lead_agent"]),
    ])

    pdf.add_section_heading("PART A: HOW TO SEND & SUBMIT YOUR DOCUMENTS NOW")
    instructions = (case_row.get("compiled_instructions_text") or "").strip()
    if not instructions:
        from backend.case_engine import default_submission_instructions
        instructions = default_submission_instructions(full_name, ticket, app)
    pdf.add_paragraph(instructions, font_size=9.8)

    pdf.add_section_heading("PART B: INDEXED ANNEXURE & UPLOADED DOCUMENTS SCHEDULE")
    if forms:
        for i, f in enumerate(forms, start=1):
            pdf.add_bullet(f"Annexure {chr(64 + i)}: {f.get('title', '')} ({f.get('note', '')})")
    if files:
        pdf.add_paragraph("Files Uploaded to Your Case Profile:", bold=True)
        for fl in files:
            pdf.add_bullet(f"{fl.get('filename')} ({fl.get('category')}, {round((fl.get('size_bytes') or 0)/1024, 1)} KB)")
    if not forms and not files:
        pdf.add_bullet("Attach your official Unofficial Transcript, stamped Wits University Health Form (if medical), and supporting affidavits.")

    pdf.add_section_heading("PART C: AGENT-APPROVED MOTIVATIONAL APPEAL LETTER")
    letter_text = (case_row.get("appeal_letter_text") or "").strip()
    if not letter_text:
        from backend.case_engine import draft_appeal_letter
        letter_text = draft_appeal_letter(full_name, email, ticket, app, questions)
    pdf.add_paragraph(letter_text, font_size=9.8)

    answered = [q for q in (questions or []) if (q.get("answer") or "").strip()]
    if answered:
        pdf.add_section_heading("PART D: VERIFIED CLIENT CLARIFICATIONS & Q&A RECORD")
        for idx, q in enumerate(answered, start=1):
            pdf.add_paragraph(f"Q{idx}: {q.get('question', '')}", bold=True, font_size=9.6)
            pdf.add_paragraph(f"Answer: {q.get('answer', '')}", font_size=9.6, indent=10.0)

    return f"{safe_ticket}_Final_Compiled_Application_Pack.pdf", pdf.build_bytes()
