import secrets
from typing import Any

STAGES = [
    {"key": "account_created", "order": 1, "label": "Account Ready", "desc": "Account verified."},
    {"key": "application_submitted", "order": 2, "label": "Form Submitted", "desc": "Appeal details reviewed."},
    {"key": "plan_selected", "order": 3, "label": "Plan Chosen", "desc": "Waiting for payment or waiver."},
    {"key": "payment_confirmed", "order": 4, "label": "Agent Assigned", "desc": "Paid and matched to your Faculty specialist."},
    {"key": "agent_gathering", "order": 5, "label": "Forms Sent", "desc": "Agent sent your forms and questions."},
    {"key": "client_submitted_docs", "order": 6, "label": "Docs Uploaded", "desc": "You sent your answers and proof."},
    {"key": "drafting_appeal", "order": 7, "label": "Writing Letter", "desc": "Agent is writing your final appeal pack."},
    {"key": "final_ready", "order": 8, "label": "Final PDF Ready", "desc": "Download and upload to Wits Self-Service."},
]

STAGE_BY_KEY = {s["key"]: s for s in STAGES}

DEFAULT_FACULTIES = {
    "Science": {
        "name": "Faculty of Science",
        "short_code": "SCI",
        "desk_name": "Science Progression Advisory Desk",
        "lead_agent": "Dr. Sipho Dlamini",
        "agent_email": "science@appealdesk.co.za",
        "normal_cutoff": "06 January 2027 (24:00)",
        "normal_cutoff_iso": "2027-01-06T23:59:59+02:00",
        "deferred_cutoff": "29 January 2027 (24:00)",
        "deferred_cutoff_iso": "2027-01-29T23:59:59+02:00",
        "campus": "Oppenheimer Life Sciences / Braamfontein East",
        "handbook_url": "https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Sci_eBook.pdf",
    },
    "CLM": {
        "name": "Commerce, Law & Management",
        "short_code": "CLM",
        "desk_name": "CLM Readmissions & BoE Desk",
        "lead_agent": "Adv. Naledi Khumalo",
        "agent_email": "clm@appealdesk.co.za",
        "normal_cutoff": "06 January 2027 (24:00)",
        "normal_cutoff_iso": "2027-01-06T23:59:59+02:00",
        "deferred_cutoff": "27 January 2027 (24:00)",
        "deferred_cutoff_iso": "2027-01-27T23:59:59+02:00",
        "campus": "FNB Building / Braamfontein West",
        "handbook_url": "https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/CLM_eBook.pdf",
    },
    "EBE": {
        "name": "Engineering & the Built Environment",
        "short_code": "EBE",
        "desk_name": "EBE Progression & ECSA Desk",
        "lead_agent": "Eng. Kagiso Mokoena",
        "agent_email": "ebe@appealdesk.co.za",
        "normal_cutoff": "03 January 2027 (24:00)",
        "normal_cutoff_iso": "2027-01-03T23:59:59+02:00",
        "deferred_cutoff": "26 January 2027 (24:00)",
        "deferred_cutoff_iso": "2027-01-26T23:59:59+02:00",
        "campus": "Chamber of Mines / Braamfontein East",
        "handbook_url": "https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/EBE_eBook.pdf",
    },
    "Humanities": {
        "name": "Faculty of Humanities (incl. Education)",
        "short_code": "HUM",
        "desk_name": "Humanities & Education Advisory Desk",
        "lead_agent": "Ms. Zanele Sithole",
        "agent_email": "humanities@appealdesk.co.za",
        "normal_cutoff": "04 January 2027 (24:00)",
        "normal_cutoff_iso": "2027-01-04T23:59:59+02:00",
        "deferred_cutoff": "28 January 2027 (24:00)",
        "deferred_cutoff_iso": "2027-01-28T23:59:59+02:00",
        "campus": "Southwest Engineering / Education Campus Parktown",
        "handbook_url": "https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/Hum_eBook.pdf",
    },
    "HealthSciences": {
        "name": "Faculty of Health Sciences",
        "short_code": "HSCI",
        "desk_name": "Health Sciences & Clinical Desk",
        "lead_agent": "Dr. Ayesha Patel",
        "agent_email": "health@appealdesk.co.za",
        "normal_cutoff": "02 January 2027 (24:00)",
        "normal_cutoff_iso": "2027-01-02T23:59:59+02:00",
        "deferred_cutoff": "02 January 2027 (24:00)",
        "deferred_cutoff_iso": "2027-01-02T23:59:59+02:00",
        "campus": "Phillip V. Tobias Building, Parktown",
        "handbook_url": "https://www.wits.ac.za/media/wits-university/students/academic-matters/documents/HSCi_eBook.pdf",
    },
}

PLANS = {
    "tier1": {
        "id": "tier1",
        "name": "Basic Check & Forms List",
        "price_zar": 250,
        "sla": "12-hour reply",
        "features": [
            "Faculty specialist checks your marks & codes",
            "Exact list of forms and proof you need",
            "Wits Health Form & 47–49% pass check",
            "Case Summary PDF & upload checklist",
        ],
    },
    "tier2": {
        "id": "tier2",
        "name": "Full Appeal Letter & PDF Pack",
        "price_zar": 450,
        "sla": "8–12 hour reply",
        "recommended": True,
        "features": [
            "Everything in Basic + 1-on-1 agent Q&A",
            "Custom Appeal Letter written for you",
            "Complete compiled PDF pack with annexure list",
            "Step-by-step Self-Service upload guide",
        ],
    },
    "tier3": {
        "id": "tier3",
        "name": "Priority + WRC-2 Hearing Prep",
        "price_zar": 650,
        "sla": "4–8 hour priority",
        "features": [
            "Everything in Full Pack with fast priority reply",
            "N+2 (MRNL) 2027 Proof of Funding check",
            "3-minute WRC-2 hearing speech & Q&A prep",
            "Fellow-student hearing guide & Final PDF Pack",
        ],
    },
}

VOUCHERS = {
    "WITS-CARE-100": {"discount_pct": 100, "label": "100% Hardship Fee Waiver"},
    "SRC-WAIVER": {"discount_pct": 100, "label": "100% SRC Hardship Waiver"},
    "WITS-50": {"discount_pct": 50, "label": "50% Student Subsidy"},
}

PROGRESSION_META = {
    "MRNM": {"title": "Minimum Requirements Not Met (Eligible for WRC-1)", "committee": "WRC-1 Written Appeal", "appealable": True},
    "MRNL": {"title": "Maximum Duration Reached: N+2 (Automatic WRC-2)", "committee": "WRC-2 In-Person Hearing", "appealable": True},
    "M1E": {"title": "WRC-1 Refused: Escalate to WRC-2 Oral Hearing", "committee": "WRC-2 In-Person Hearing", "appealable": True},
    "MRNK": {"title": "Waived by Faculty Board of Examiners (Conditional)", "committee": "No WRC Required", "appealable": False},
    "MRNX": {"title": "Final Exclusion: Non-Appealable (Rule G4.14 Options)", "committee": "Rule G4.14 / Conversion", "appealable": False},
    "MEXL": {"title": "Mid-Year Condition Breached (Non-Appealable)", "committee": "Rule G4.14 / Occasional", "appealable": False},
    "MFXL": {"title": "Final Condition Breached (Non-Appealable)", "committee": "Rule G4.14 / Conversion", "appealable": False},
}


def generate_ticket_ref(faculty_key: str) -> str:
    fac = DEFAULT_FACULTIES.get(faculty_key, DEFAULT_FACULTIES["Science"])
    suffix = 1000 + secrets.randbelow(9000)
    return f"AAD-2026-{fac['short_code']}-{suffix}"


def calculate_plan_pricing(tier_id: str, voucher_code: str = "") -> dict:
    plan = PLANS.get(tier_id, PLANS["tier2"])
    gross = int(plan["price_zar"])
    clean_voucher = (voucher_code or "").strip().upper()
    v_meta = VOUCHERS.get(clean_voucher)
    disc_pct = int(v_meta["discount_pct"]) if v_meta else 0
    discount_zar = round(gross * disc_pct / 100)
    net = max(0, gross - discount_zar)
    return {
        "tier": plan,
        "gross_zar": gross,
        "voucher_code": clean_voucher if v_meta else "",
        "voucher_label": v_meta["label"] if v_meta else "",
        "discount_pct": disc_pct,
        "discount_zar": discount_zar,
        "net_zar": net,
    }


def build_case_diagnostic(client_name: str, app: dict, uploaded_categories: set[str] | None = None) -> dict:
    """Analyze the client's comprehensive application, uploaded documents, and Wits verification checklist."""
    fac_key = app.get("faculty") or "Science"
    fac = DEFAULT_FACULTIES.get(fac_key, DEFAULT_FACULTIES["Science"])
    code = (app.get("overallCode") or "MRNM").upper()
    code_meta = PROGRESSION_META.get(code, PROGRESSION_META["MRNM"])
    exam_cycle = app.get("examCycle") or "Normal"
    is_deferred = exam_cycle.lower().startswith("supp") or exam_cycle.lower().startswith("def")
    cutoff = fac["deferred_cutoff"] if is_deferred else fac["normal_cutoff"]
    cutoff_iso = fac["deferred_cutoff_iso"] if is_deferred else fac["normal_cutoff_iso"]

    years_reg = int(app.get("yearsRegistered") or 1)
    min_n = int(app.get("minDurationN") or 3)
    is_n_plus_2 = (code == "MRNL") or (years_reg >= min_n + 2)
    is_wrc2 = is_n_plus_2 or (code in ("MRNL", "M1E"))

    uploaded_cats = set(uploaded_categories or set())
    checklist = app.get("witsChecklist") if isinstance(app.get("witsChecklist"), dict) else {}

    circumstance = (app.get("circumstanceCategory") or "Academic / Personal Hardship").strip()
    needs_health_form = any(k in circumstance.lower() for k in ("medical", "health", "mental", "illness", "psycho", "anxiety", "depress"))
    has_health_form = bool(app.get("hasHealthForm")) or ("wits_health_form" in uploaded_cats) or bool(checklist.get("health_form_9fields"))
    has_funding = bool(app.get("hasFunding2027")) or ("funding_2027" in uploaded_cats) or bool(checklist.get("nplus2_funding_2027"))
    borderline = bool(app.get("borderlineMark47to49"))
    finalist_ws3 = bool(app.get("finalYearTwoCourses40"))
    unit_codes = app.get("unitCodes") or []
    if isinstance(unit_codes, str):
        unit_codes = [u.strip() for u in unit_codes.split(",") if u.strip()]

    findings = []
    gaps = []
    recommended_tier = "tier2"

    if borderline:
        findings.append("47–49% Mark Check: Ask your Faculty to check if your 47–49% mark qualifies for a condoned pass (PMP).")
    if finalist_ws3:
        findings.append("Final-Year Option: Check if you qualify for a Special Supp Exam (WS3) with <=2 subjects left at >=40%.")
    if is_wrc2:
        recommended_tier = "tier3"
        findings.append(f"In-Person WRC-2 Hearing ({code}): You will need a short 3-minute speech for the 6-member panel.")
    if is_n_plus_2 and not has_funding:
        gaps.append("Compulsory N+2 Funding: You must attach written 2027 Proof of Funding (NSFAS, bursary, or sponsor letter).")
    if needs_health_form and not has_health_form:
        gaps.append("Compulsory Wits Health Form: Normal doctor sick notes are rejected. Get the official 2026–2027 Wits Health Form stamped.")
    if "FNQL" in unit_codes:
        gaps.append("Lost DP (FNQL): Explain why you missed classes/tests and attach Ulwazi or tutor proof.")
    if "FDEF" in unit_codes:
        gaps.append("Refused Deferred Exam (FDEF): Explain why your deferred exam could not be completed.")
    if "FSUB" in unit_codes:
        gaps.append("Sub-Minimum Fail (FSUB): Explain what affected your exam mark despite your year work.")
    if not (app.get("remediationPlan") or "").strip():
        gaps.append("2027 Study Plan Needed: List which subjects you will repeat and what tutoring/support you will use.")

    checked_count = sum(1 for v in checklist.values() if bool(v))
    doc_bonus = min(12, len(uploaded_cats - {"client_upload"}) * 3 + (2 if "client_upload" in uploaded_cats else 0))
    checklist_bonus = min(10, checked_count * 2)

    readiness = 78 - (len(gaps) * 13) + doc_bonus + checklist_bonus
    if needs_health_form and not has_health_form:
        readiness -= 8
    readiness = max(25, min(98, readiness))

    summary_lines = [
        f"Applicant: {client_name} (Student No: {app.get('studentNumber') or 'Pending'})",
        f"Faculty & Qualification: {fac['name']} - {app.get('degreeName') or 'Undergraduate Degree'} ({app.get('yearOfStudy') or 'N/A'})",
        f"SIMS Progression Status: {code} ({code_meta['title']}) | Committee: {code_meta['committee']}",
        f"Critical Submission Cutoff ({exam_cycle} Cycle): {cutoff}",
        f"Matched Specialist Desk: {fac['desk_name']} ({fac['lead_agent']})",
        f"Primary Extenuating Ground: {circumstance}",
        f"Initial Evidentiary Readiness Score: {readiness}%",
    ]
    if findings:
        summary_lines.append("")
        summary_lines.append("Key Regulatory Observations:")
        for f in findings:
            summary_lines.append(f"  - {f}")
    if gaps:
        summary_lines.append("")
        summary_lines.append("Priority Gaps Our Agent Will Resolve With You:")
        for g in gaps:
            summary_lines.append(f"  - {g}")
    else:
        summary_lines.append("")
        summary_lines.append("Initial documentary posture is strong. Your specialist agent will verify every annexure and draft your submission letter.")

    return {
        "faculty_key": fac_key,
        "faculty_name": fac["name"],
        "desk_name": fac["desk_name"],
        "lead_agent": fac["lead_agent"],
        "agent_email": fac["agent_email"],
        "code": code,
        "code_title": code_meta["title"],
        "committee": code_meta["committee"],
        "cutoff": cutoff,
        "cutoff_iso": cutoff_iso,
        "is_n_plus_2": is_n_plus_2,
        "is_wrc2": is_wrc2,
        "needs_health_form": needs_health_form,
        "has_health_form": has_health_form,
        "has_funding": has_funding,
        "uploaded_categories": sorted(list(uploaded_cats)),
        "readiness_score": readiness,
        "findings": findings,
        "gaps": gaps,
        "recommended_tier": recommended_tier,
        "summary_text": "\n".join(summary_lines),
    }


def default_agent_forms(app: dict) -> list[dict]:
    diag = build_case_diagnostic("Applicant", app)
    forms = [
        {
            "id": "form_transcript",
            "title": "Complete Unofficial 2026 Academic Transcript (Student Self-Service PDF)",
            "required": True,
            "url": "",
            "note": "Download directly from Student Self-Service showing all 2026 marks, credits, and SIMS progression code.",
        },
        {
            "id": "form_wrc1",
            "title": "Wits 2026/2027 WRC-1 Online Representation Declaration",
            "required": True,
            "url": "",
            "note": "Review Section 3 & Section 5 requirements before merging your final PDF.",
        },
    ]
    if diag["needs_health_form"]:
        forms.insert(
            0,
            {
                "id": "form_health",
                "title": "Prescribed 2026–2027 Wits University Health Form (9 Compulsory Fields)",
                "required": True,
                "url": "",
                "note": "Must be completed, signed, and stamped by an HPCSA/SAPC/SANC practitioner or CCDU. Diagnosis disclosure is optional under POPIA.",
            },
        )
    if diag["is_n_plus_2"]:
        forms.append(
            {
                "id": "form_funding",
                "title": "Explicit 2027 Proof of Funding / Sponsor Undertaking (WRC Sec 4.10.3(m))",
                "required": True,
                "url": "",
                "note": "Compulsory for all N+2 (MRNL) cases: NSFAS confirmation, bursary award letter, or signed sponsor undertaking.",
            }
        )
    forms.append(
        {
            "id": "form_corroboration",
            "title": "Corroborating Independent Evidence (CCDU/ADU Letter, Affidavits, or Death/SAPS Certificates)",
            "required": True,
            "url": "",
            "note": "Every circumstance cited in your letter must match an independent dated document.",
        }
    )
    return forms


def default_agent_questions(app: dict) -> list[dict]:
    diag = build_case_diagnostic("Applicant", app)
    qs = [
        {
            "id": "q1",
            "question": "Please list the exact 2026 months and assessments/exams affected by your extenuating circumstances.",
            "answer": "",
        },
        {
            "id": "q2",
            "question": "What concrete steps will prevent these challenges from recurring in 2027 (courses to repeat, credit load, tutoring, or counselling)?",
            "answer": "",
        },
    ]
    if diag["needs_health_form"]:
        qs.append(
            {
                "id": "q_health",
                "question": "Have you booked an appointment with your doctor, psychologist, or CCDU to complete and stamp the official 2026–2027 Wits University Health Form?",
                "answer": "",
            }
        )
    if diag["is_n_plus_2"]:
        qs.append(
            {
                "id": "q_nplus2",
                "question": "How many modules/credits remain to complete your degree, and who is funding your 2027 tuition and living expenses?",
                "answer": "",
            }
        )
    return qs


def draft_appeal_letter(
    client_name: str,
    client_email: str,
    ticket_ref: str,
    app: dict,
    questions: list[dict] | None = None,
) -> str:
    diag = build_case_diagnostic(client_name, app)
    student_no = app.get("studentNumber") or "[INSERT WITS STUDENT NUMBER]"
    degree = app.get("degreeName") or "Undergraduate Degree"
    year_study = app.get("yearOfStudy") or "Current Year of Study"
    narrative = (app.get("circumstanceNarrative") or "").strip() or (
        "During the 2026 academic year I encountered acute, unforeseen extenuating circumstances beyond my control that directly disrupted my academic performance."
    )
    support = app.get("intraYearSupport") or []
    if isinstance(support, list):
        support_text = ", ".join(support) if support else "Faculty academic advising and university student support structures"
    else:
        support_text = str(support)
    remediation = (app.get("remediationPlan") or "").strip() or (
        "In 2027 I commit to a focused, manageable credit load repeating only the outstanding core prerequisites, supported by weekly ADU tutoring, structured timetable tracking, and scheduled check-ins with my Faculty Student Advisor."
    )

    qa_notes = []
    for q in (questions or []):
        ans = (q.get("answer") or "").strip()
        if ans:
            qa_notes.append(f"- {q.get('question', 'Clarification')}\n  Response: {ans}")
    qa_block = (
        "\n\n4. SPECIFIC CLARIFICATIONS & EVIDENCE CONTEXT\n" + "\n".join(qa_notes)
        if qa_notes
        else ""
    )

    unit_codes = app.get("unitCodes") or []
    unit_line = f"Relevant SIMS Unit Codes Addressed: {', '.join(unit_codes)}." if unit_codes else ""
    nplus2_line = (
        "\n5. EXPLICIT 2027 FUNDING & COMPLETION UNDERTAKING (WRC SECTION 4.10.3(m))\n"
        "In full compliance with Section 4.10.3(m) governing N+2 progression, verifiable written proof of 2027 tuition funding "
        "and fee stability is enclosed as an indexed annexure to demonstrate uninterrupted capacity to complete the qualification."
        if diag["is_n_plus_2"]
        else ""
    )

    return f"""TO: THE CHAIRPERSON & MEMBERS OF THE {diag['committee'].upper()}
{diag['faculty_name'].upper()} - UNIVERSITY OF THE WITWATERSRAND, JOHANNESBURG

FROM: {client_name} (Student Number: {student_no})
EMAIL: {client_email} | HELP-DESK REF: {ticket_ref}
QUALIFICATION: {degree} ({year_study})
SIMS PROGRESSION STATUS: {diag['code']} ({diag['code_title']})

SUBJECT: FORMAL MOTIVATIONAL REPRESENTATION FOR CONDITIONAL READMISSION IN 2027

Dear Chairperson and Members of the Readmissions Committee,

1. PURPOSE OF REPRESENTATION & ACKNOWLEDGEMENT OF STANDING RULES
I respectfully submit this formal representation requesting conditional readmission into the {diag['faculty_name']} ({degree}) for the 2027 academic year. I fully acknowledge my 2026 academic deficit reflected under SIMS status {diag['code']} and accept the seriousness of Senate General Rule G and the 2026 Faculty Rules and Syllabuses. {unit_line}

2. SUBSTANTIATED EXTENUATING CIRCUMSTANCES IN 2026 ({(app.get('circumstanceCategory') or 'EXTENUATING FACTORS').upper()})
{narrative}

These events were unforeseeable, time-specific to the 2026 academic calendar, and directly impaired my assessment performance rather than reflecting a lack of academic commitment. Independent supporting documentation verifying each stated fact is attached and indexed in my compiled submission pack.

3. INTRA-YEAR SUPPORT ENGAGED & MITIGATION EFFORTS
During the year I actively engaged support through: {support_text}. These steps have stabilised the underlying disruption so that I enter 2027 in a significantly stronger, well-supported position.{qa_block}

{ '6.' if nplus2_line else '4.' } STRUCTURED 2027 ACADEMIC RECOVERY & REMEDIATION PLAN (WRC SECTION 3.7(2))
{remediation}

I willingly accept any Faculty-prescribed credit cap, mid-year academic progression benchmark, or mandatory academic mentoring conditions attached to conditional readmission (M1C / M2C).{nplus2_line}

CONCLUSION
I respectfully ask the Committee to consider the independent documentary proof enclosed alongside my concrete 2027 recovery plan and grant me conditional readmission to complete my degree at Wits.

Yours respectfully,

{client_name}
Student Number: {student_no}
Prepared with Independent Advisory Review ({diag['desk_name']}, {diag['lead_agent']})
"""


def default_submission_instructions(client_name: str, ticket_ref: str, app: dict) -> str:
    diag = build_case_diagnostic(client_name, app)
    student_no = app.get("studentNumber") or "StudentNo"
    return f"""FINAL SUBMISSION INSTRUCTIONS FOR {client_name.upper()} ({ticket_ref})

Your Specialist Agent ({diag['lead_agent']}, {diag['desk_name']}) has finalised your tailored Appeal Letter and Compiled Application Pack. Please complete these exact submission steps BEFORE your strict midnight deadline:

DEADLINE: {diag['cutoff']} (Strict 24:00 cutoff. Section 3.1.2 allows zero late uploads).

STEP 1: DOWNLOAD YOUR FINAL PDF DOCUMENTS
Download both your "Tailored WRC Appeal Letter PDF" and "Final Compiled Application Pack PDF" from your Academic Appeal Desk profile.

STEP 2: MERGE WITH YOUR SIGNED SUPPORTING ANNEXURES
Combine into ONE clean, legible PDF file in this exact order:
  1. Your Tailored WRC Motivational Appeal Letter PDF
  2. Official Unofficial 2026 Academic Transcript (from Student Self-Service)
  3. Stamped 2026–2027 Prescribed Wits University Health Form (if medical/mental health applies)
  4. All Verified Supporting Proof (CCDU/ADU letters, affidavits, death certificates, 2027 Proof of Funding)

Recommended Filename: {student_no}_WRC1_Appeal_2026_2027.pdf

STEP 3: SUBMIT ON WITS STUDENT SELF-SERVICE
  1. Log into Wits Student Self-Service (https://self-service.wits.ac.za).
  2. Navigate to: Self Service >> Academic Information >> Application for WRC.
  3. Complete all mandatory online fields, paste/attach your motivational representation, and upload your single merged PDF.
  4. Click Submit and IMMEDIATELY save a screenshot + confirmation email of your submission timestamp.

STEP 4: MONITOR YOUR WITS STUDENT EMAIL DAILY
Check your @students.wits.ac.za inbox every morning for your WRC-1 outcome ({diag['committee']}) and any 24-hour WRC-2 oral hearing slot notice (if applicable).

Wits Crisis Support: 0800 111 331 (24h toll-free) | CCDU: 011 717 9140.
"""
