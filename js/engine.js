// =========================================================================
// 3. POLICY DIAGNOSTIC, BILLING CALCULATOR & CALIBRATION ENGINE
// =========================================================================
function calculateBilling(c) {
  const hd = c.helpDesk || {};
  const tier = SERVICE_TIERS[hd.serviceTier] || SERVICE_TIERS.tier2;
  const gross = tier.priceZar;
  const discPct = Math.max(0, Math.min(100, Number(hd.discountPct || 0)));
  const discountZar = Math.round((gross * discPct) / 100);
  const net = Math.max(0, gross - discountZar);
  return { tier, gross, discPct, discountZar, net };
}

function evaluatePreWrcBoeAudit(c) {
  const findings = [];
  const failedCourses = c.courses.filter(x => x.unitCode !== 'PASS' && x.unitCode !== 'PMP' && x.unitCode !== 'WSP3');

  const condonable = failedCourses.filter(x =>
    !x.isExit &&
    x.unitCode !== 'FSUB' &&
    x.unitCode !== 'FNQL' &&
    Number(x.mark) >= 47 &&
    Number(x.mark) <= 49
  );
  if (condonable.length > 0) {
    if (failedCourses.length <= 2 && Number(c.annualAverage) >= 50) {
      findings.push({
        type: 'opportunity',
        title: 'Pre-WRC BoE Condonation Check Triggered (47–49% Non-Exit Borderline)',
        detail: `Course(s) ${condonable.map(x => `${x.code} (${x.mark}%)`).join(', ')} fall in the 47–49% non-exit range with <=2 annual fails and annual average >=50% (${c.annualAverage}%). Under CLM BoE rules (General Rule G1.6 & G7.10, provided exam sub-minimum >=35% was met), verify with your Faculty Registrar whether a Condoned Pass (50%, PMP/PMNP) was considered.`
      });
    } else {
      findings.push({
        type: 'info',
        title: 'Why 47–49% Borderline Marks Were Not Condoned at BoE',
        detail: `Although ${condonable.map(x => `${x.code} (${x.mark}%)`).join(', ')} reached 47–49%, BoE condonation typically requires an overall annual average >=50% (yours: ${c.annualAverage}%) and no more than 2 failed courses (yours: ${failedCourses.length}).`
      });
    }
  }

  const exitBorderline = failedCourses.filter(x => x.isExit && Number(x.mark) >= 47 && Number(x.mark) <= 49);
  if (exitBorderline.length > 0) {
    findings.push({
      type: 'info',
      title: 'Exit-Level Condonation Bar (General Rule G1.6)',
      detail: `${exitBorderline.map(x => `${x.code} (${x.mark}%)`).join(', ')} is an exit-level course. Under General Rule G1.6, exit-level courses are ineligible for BoE borderline condonation.`
    });
  }

  if (Number(c.coursesOutForGrad) > 0 && Number(c.coursesOutForGrad) <= 2 && failedCourses.length > 0) {
    const allAtLeast40 = failedCourses.every(x => Number(x.mark) >= 40 && x.unitCode !== 'FNQL');
    if (allAtLeast40) {
      findings.push({
        type: 'opportunity',
        title: 'Finalist Special Supplementary Exam (WS3 / WSP3) Eligibility Alert',
        detail: `You have <=2 courses remaining for degree completion (${c.coursesOutForGrad}) and scored >=40% in each failed unit (${failedCourses.map(x => `${x.code}: ${x.mark}%`).join(', ')}). Query your Faculty Office immediately regarding Special Supplementary Exam (WS3/WSP3) eligibility while still submitting your WRC appeal before 24:00!`
      });
    }
  }

  failedCourses.forEach(x => {
    if (x.unitCode === 'FNQL' || x.unitCode === 'FABS' || x.unitCode === 'FDEF' || x.unitCode === 'FSUB' || x.unitCode === 'FMNR') {
      findings.push({
        type: 'warning',
        title: `${x.code}: ${UNIT_CODES[x.unitCode].label}`,
        detail: UNIT_CODES[x.unitCode].diagnostic
      });
    }
  });

  return findings;
}

function evaluateConsultantCalibration(c) {
  const totalWitsYears = Number(c.yearsInCurrentFaculty || 0) + Number(c.priorWitsFacultyYears || 0);
  const nextWitsYear = totalWitsYears + 1;
  const regN = Number(c.regulationYears || 3);
  const nPlus2 = regN + 2;
  const yos = Number(c.currentYos || 1);

  let tier = 'Moderate Viability – Evidence & Remediation Dependent';
  let badge = 'bg-amber-50 text-amber-950 border-amber-300';
  let notes = [];

  if (Number(c.priorWitsFacultyYears) > 0) {
    notes.push(`Cross-Faculty Year Rule Active: ${c.yearsInCurrentFaculty} yr(s) in ${c.faculty} + ${c.priorWitsFacultyYears} prior Wits yr(s) = ${totalWitsYears} completed Wits years (entering Wits Year ${nextWitsYear} against N+2=${nPlus2}).`);
  } else {
    notes.push(`Total Wits Duration: ${totalWitsYears} completed yr(s), entering Wits Year ${nextWitsYear} in 2027 (Regulation N=${regN}, N+2=${nPlus2}).`);
  }

  if (yos === 1 && nextWitsYear === 2) {
    tier = 'High Scrutiny First-Year Cohort (YOS 1 -> Wits Year 2)';
    badge = 'bg-amber-50 text-amber-950 border-amber-300';
    notes.push('First-year panels apply strict scrutiny: verifiable crisis evidence ALONE is insufficient unless paired with documented proof that the student sought help during the year (ADU, CCDU, Campus Health, lecturer, or Financial Aid).');
  } else if (yos === 1 && nextWitsYear >= 3) {
    tier = 'Critical N+2 Barrier (YOS 1 -> Wits Year 3+)';
    badge = 'bg-red-50 text-red-950 border-red-300';
    notes.push('Third year in YOS 1 cannot mathematically finish within N+2. Counsel student transparently to prepare a parallel Rule G4.14 / Section 4.15 degree conversion or Occasional Studies application.');
  } else if (yos === 2 && nextWitsYear === 3) {
    tier = 'Standard Readmission Track (YOS 2 -> Wits Year 3)';
    badge = 'bg-emerald-50 text-emerald-950 border-emerald-300';
    notes.push('Favourable cohort if extenuating evidence is independently verified and overall academic trajectory shows capability.');
  } else if (yos === 2 && nextWitsYear === 4) {
    tier = 'Strict Conditional Track (YOS 2 -> Wits Year 4)';
    badge = 'bg-orange-50 text-orange-950 border-orange-300';
    notes.push('Expect strict mid-year progress conditions: warn student that failing mid-year targets triggers automatic Registrar exclusion (MEXL/MFXL) with no return to WRC.');
  } else if (yos === 2 && nextWitsYear >= 5) {
    tier = 'Critical N+2 Barrier (YOS 2 -> Wits Year 5+)';
    badge = 'bg-red-50 text-red-950 border-red-300';
    notes.push('Cannot realistically finish within N+2 from YOS 2. Requires extraordinary time-specific evidence plus parallel Section 4.15 conversion backup.');
  } else if (yos >= 3 && nextWitsYear <= nPlus2) {
    tier = nextWitsYear === nPlus2
      ? 'N+2 Finalist Conditional Track (Strict Mid-Year Gate)'
      : 'Senior Readmission Track (Leniency Gradient Near Graduation)';
    badge = nextWitsYear === nPlus2
      ? 'bg-orange-50 text-orange-950 border-orange-300'
      : 'bg-emerald-50 text-emerald-950 border-emerald-300';
    notes.push('Panels apply greater leniency closer to graduation (Section 5.1(d)), provided verifiable evidence and explicit 2027 funding proof (if N+2) are attached. Prepare for mandatory mid-year satisfactory progress conditions.');
  } else if (yos >= 3 && nextWitsYear > nPlus2) {
    tier = c.priorMajorPassed && Number(c.coursesOutForGrad) <= 2
      ? 'Exceptional >N+2 Finalist (One Major Passed + <=2 Courses Left)'
      : 'High-Risk >N+2 Appeal (WRC-2 / VPC Threshold)';
    badge = c.priorMajorPassed && Number(c.coursesOutForGrad) <= 2
      ? 'bg-amber-50 text-amber-950 border-amber-300'
      : 'bg-red-50 text-red-950 border-red-300';
    notes.push(c.priorMajorPassed
      ? 'One major is already passed with small remaining credit balance: anchor WRC-2 / VPC motivation on immediate graduation feasibility, explicit 2027 funding proof, and mid-year progress sign-off.'
      : 'Exceeding N+2 without one completed major faces a high refusal risk; check exact credits remaining and prepare backup Occasional Studies / credit-completion plan.');
  }

  return { totalWitsYears, nextWitsYear, nPlus2, tier, badge, notes };
}

function computeReadinessMetrics(c) {
  const flags = [];
  let score = 100;
  const prog = PROGRESSION_CODES[c.overallCode] || PROGRESSION_CODES.MRNM;
  const totalWitsYears = Number(c.yearsInCurrentFaculty || 0) + Number(c.priorWitsFacultyYears || 0);

  const activeB = Object.entries(c.cohortBDomains || {}).filter(([, v]) => v && v.active && v.detail.trim());
  const hasCircumstances = c.cohortTrack === 'A'
    ? (c.cohortAEvents && c.cohortAEvents.length > 0 && c.cohortAEvents.some(e => e.description.trim()))
    : activeB.length > 0;
  if (!hasCircumstances) {
    score -= 30;
    flags.push('No time-specific extenuating circumstances documented yet (Step 2).');
  }

  if (c.healthGroundCited) {
    const passedChecks = (c.healthFormChecks || []).filter(Boolean).length;
    if (passedChecks < HEALTH_FORM_ITEMS.length) {
      score -= 25;
      const stampOk = c.healthFormChecks && c.healthFormChecks[8];
      flags.push(stampOk
        ? `Wits University Health Form incomplete (${passedChecks}/9 mandatory items verified).`
        : 'CRITICAL: Wits University Health Form is missing the official Medical Practice Stamp or practitioner items (without this form, WRC ignores all health grounds under Section 3.5).');
    }
  }

  if ((c.overallCode === 'MRNL' || totalWitsYears >= Number(c.regulationYears)) && !c.fundingConfirmed2027) {
    score -= 20;
    flags.push('Explicit 2027 Proof of Funding is missing (mandatory for N+2 / MRNL cases under WRC Section 4.10.3(m)).');
  }

  if ((!c.touchpoints || c.touchpoints.length === 0) && !c.whyNoHelpExplanation.trim()) {
    score -= 15;
    flags.push('No Wits support systems (ADU, CCDU, Campus Health, Deferred Portal) selected and no explanation provided for why help could not be sought.');
  }

  const hasFnql = c.courses.some(x => x.unitCode === 'FNQL');
  const hasFdef = c.courses.some(x => x.unitCode === 'FDEF' || x.unitCode === 'FABS');
  if (hasFnql && !c.evidenceChecks.ulwaziMarks && !c.evidenceChecks.housingProof && !c.healthGroundCited) {
    score -= 10;
    flags.push('Transcript contains FNQL (DP refusal), requiring proof of semester-long attendance barriers.');
  }
  if (hasFdef && !c.whyNoHelpExplanation.trim()) {
    score -= 10;
    flags.push('Transcript contains FABS/FDEF: explicitly explain why the 3-day deferred assessment window was missed or refused.');
  }

  if (!c.remediationPlan.courseLoadPlan.trim() || !c.remediationPlan.stabilityFix.trim()) {
    score -= 15;
    flags.push('2027 Remediation & Stabilisation Plan is incomplete (Step 3).');
  }

  return {
    score: Math.max(5, Math.min(100, score)),
    flags,
    appealable: prog.appealable
  };
}

function buildAnnexureList(c) {
  const list = [];
  let charCode = 65;
  const nextLabel = () => `Annexure ${String.fromCharCode(charCode++)}`;

  if (c.healthGroundCited) {
    const all9 = (c.healthFormChecks || []).filter(Boolean).length === 9;
    list.push({
      key: 'healthForm',
      code: nextLabel(),
      title: 'Duly Completed & Stamped 2026–2027 Wits University Health Form (WRC Section 3.5 & 5.4)',
      ready: all9
    });
  }
  if (c.evidenceChecks.ulwaziMarks) {
    list.push({
      key: 'ulwaziMarks',
      code: nextLabel(),
      title: 'Ulwazi / Canvas Continuous Assessment & Mid-Year Coursework Progress Record',
      ready: true
    });
  }
  if (c.evidenceChecks.aduCcduReport) {
    list.push({
      key: 'aduCcduReport',
      code: nextLabel(),
      title: 'ADU Tutorial Participation Log and/or CCDU Counselling Attendance Confirmation',
      ready: true
    });
  }
  if (c.fundingConfirmed2027 || c.evidenceChecks.financialProof) {
    list.push({
      key: 'financialProof',
      code: nextLabel(),
      title: 'Financial Hardship Documentation & Confirmed 2027 Proof of Funding (WRC Sec 4.10.3(m))',
      ready: Boolean(c.fundingConfirmed2027 || c.evidenceChecks.financialProof)
    });
  }
  if (c.evidenceChecks.housingProof) {
    list.push({
      key: 'housingProof',
      code: nextLabel(),
      title: 'Accommodation / Lease / Residence Verification & Confirmed 2027 Housing Plan',
      ready: true
    });
  }
  if (c.evidenceChecks.familyAffidavit) {
    list.push({
      key: 'familyAffidavit',
      code: nextLabel(),
      title: 'Certified Bereavement / Family Crisis Documentation & Commissioned SAPS Affidavit',
      ready: true
    });
  }
  if (c.evidenceChecks.sapsReport) {
    list.push({
      key: 'sapsReport',
      code: nextLabel(),
      title: 'Official SAPS CAS Number / Campus Protection Incident Statement',
      ready: true
    });
  }
  return list;
}

function generateMotivationalLetter(c) {
  const fac = FACULTIES[c.faculty] || FACULTIES.Science;
  const targetCommittee = (c.overallCode === 'MRNL' || c.overallCode === 'M1E')
    ? 'The Chairperson and Members of the Wits Readmissions Committee 2 (WRC-2)'
    : 'The Chairperson and Members of the Wits Readmissions Committee 1 (WRC-1)';
  const totalYears = Number(c.yearsInCurrentFaculty || 0) + Number(c.priorWitsFacultyYears || 0);
  const passed = c.courses.filter(x => x.unitCode === 'PASS' || x.unitCode === 'PMP');
  const failed = c.courses.filter(x => x.unitCode !== 'PASS' && x.unitCode !== 'PMP');
  const annexures = buildAnnexureList(c);

  let circumstanceLines = '';
  if (c.cohortTrack === 'A' && c.cohortAEvents.length > 0) {
    circumstanceLines = c.cohortAEvents.map((ev, idx) =>
      `${idx + 1}. [${ev.dateRange || '2026 Academic Year'}] ${ev.category}: ${ev.description} (Directly affected: ${ev.affectedCourses || 'registered modules'}).`
    ).join('\n');
  } else {
    const activeDomains = COHORT_B_DOMAINS
      .filter(d => c.cohortBDomains[d.id] && c.cohortBDomains[d.id].active && c.cohortBDomains[d.id].detail.trim())
      .map((d, idx) => `${idx + 1}. ${d.title} (${d.wrcRef}): ${c.cohortBDomains[d.id].detail.trim()}`);
    circumstanceLines = activeDomains.length > 0
      ? activeDomains.join('\n')
      : '1. [Complete Step 2 to populate your time-specific extenuating circumstances.]';
  }

  const specialUnitNotes = [];
  failed.forEach(x => {
    if (x.unitCode === 'FNQL') {
      specialUnitNotes.push(`- Regarding ${x.code} (coded FNQL under General Rule G6.5): my loss of Satisfactory Participation resulted directly from the sustained semester disruptions set out above rather than academic disengagement.`);
    } else if (x.unitCode === 'FDEF' || x.unitCode === 'FABS') {
      specialUnitNotes.push(`- Regarding ${x.code} (coded ${x.unitCode}): ${c.whyNoHelpExplanation || 'the acute nature of my circumstances prevented completion within the standard 3-day deferred assessment window, for which full substantiation is now attached.'}`);
    } else if (x.unitCode === 'FMNR') {
      specialUnitNotes.push(`- Regarding ${x.code} (coded FMNR): I note that this unit may not be repeated and have incorporated an aligned curriculum adjustment into my 2027 plan below.`);
    }
  });

  const touchpointLabels = (c.touchpoints || []).map(id => {
    const found = TOUCHPOINT_OPTIONS.find(t => t.id === id);
    return found ? found.label : id;
  });

  const annexureBlock = annexures.length > 0
    ? annexures.map(a => `- ${a.code}: ${a.title} [${a.ready ? 'VERIFIED FOR UPLOAD' : 'PENDING COMPLETION'}]`).join('\n')
    : '- [No supporting annexures ticked yet – complete Step 3 before submitting, as WRC Section 5.3 disregards unsubstantiated claims.]';

  const wrc1RebuttalSection = (c.overallCode === 'M1E' && c.wrc1RefusalReason.trim())
    ? `\nRESPONSE TO WRC-1 REFUSAL REASONS (WRC BOOKLET SECTION 3.8 & 4.10)\nIn response to the specific concerns noted by WRC-1 ("${c.wrc1RefusalReason.trim()}"), I have rectified the evidentiary record in full and attached complete, independently verifiable substantiation as indexed below.\n`
    : '';

  const todayLabel = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${todayLabel}

${targetCommittee}
${fac.name}
University of the Witwatersrand, Johannesburg

STUDENT REPRESENTATION FOR READMISSION (2026–2027 CYCLE)
Student Name: ${c.name || '[Enter Full Name]'} | Student Number: ${c.studentNumber || '[Enter Student Number]'}
Qualification: ${c.degreeName || '[Qualification]'} (Year of Study ${c.currentYos}, Regulation N=${c.regulationYears}; Total Wits Years Completed: ${totalYears})
Result Code: ${c.overallCode} | Courses Remaining to Complete Qualification: ${c.coursesOutForGrad}

1. ACADEMIC ACCOUNTABILITY AND PROGRESSION CONTEXT
I respectfully submit this representation applying for permission to renew my registration for the 2027 academic year in terms of the Wits Readmissions Committee Procedures (2026–2027) and General Rule G5.7.2. I take full accountability for my 2026 academic record, where my annual average was ${c.annualAverage}%, having passed ${passed.length > 0 ? passed.map(x => `${x.code} (${x.mark}%)`).join(', ') : '0 completed modules'} and failed to meet minimum progression requirements due to ${failed.length > 0 ? failed.map(x => `${x.code} (${x.mark}%, ${x.unitCode})`).join(', ') : 'the modules on my transcript'}.
${wrc1RebuttalSection}
2. TIME-SPECIFIC EXTENUATING CIRCUMSTANCES (WRC SECTION 4.10.3 & 5.2)
My academic performance during the 2026 assessment periods was adversely affected by the following substantiated extenuating circumstances:
${circumstanceLines}
${specialUnitNotes.length > 0 ? '\nCourse-Specific SIMS Code Clarification:\n' + specialUnitNotes.join('\n') : ''}

3. INSTITUTIONAL SUPPORT ENGAGEMENT AND INTRA-YEAR EFFORT (WRC SECTION 3.6.4)
During the 2026 academic year, I engaged with the following University structures: ${touchpointLabels.length > 0 ? touchpointLabels.join(', ') : 'limited formal support channels prior to exclusion'}. ${c.whyNoHelpExplanation.trim() ? c.whyNoHelpExplanation.trim() : ''}

4. CONCRETE 2027 REMEDIATION PLAN AND LIKELIHOOD OF SUCCESS (WRC SECTION 3.7 & 5.1(c))
To ensure that the circumstances of 2026 do not recur and that I succeed academically in 2027, I have put the following verifiable measures in place and willingly accept strict readmission conditions:
- Proposed 2027 Curriculum & Load: ${c.remediationPlan.courseLoadPlan || '[Specify repeat/reduced load]'}
- Academic & Psychosocial Support Schedule: ${c.remediationPlan.supportCommitment || '[Specify ADU/CCDU commitment]'}
- Stabilisation of Circumstances & 2027 Funding/Housing: ${c.remediationPlan.stabilityFix || '[Specify housing, health, and 2027 funding readiness]'}

5. INDEX OF SUBSTANTIATING ANNEXURES (WRC SECTION 3.5 & 5.3)
I declare that all attached documents are authentic and independently verifiable in compliance with WRC Section 3.6.3:
${annexureBlock}

Yours faithfully,
${c.name || '[Student Signature]'}
Student Number: ${c.studentNumber || '[Student Number]'}`;
}


