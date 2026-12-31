import { NARANJO_QUESTIONS } from '../data/curriculum';
import type {
  CaseGradeResult,
  CaseWorkRecord,
  GradeFeedbackItem,
  IcsrPayload,
  SyntheticCase,
} from '../types/pv';

export const REQUIRED_CASES_PER_WEEK = 2;
export const MIN_PASS_ACCURACY_TO_UNLOCK = 60;
export const INACTIVITY_THRESHOLD_DAYS = 3;

export function computeDaysInactive(lastActiveIso?: string, fallbackIso?: string): number {
  const refIso = lastActiveIso || fallbackIso;
  if (!refIso) return 0;
  const ts = Date.parse(refIso);
  if (Number.isNaN(ts)) return 0;
  const diffMs = Math.max(0, Date.now() - ts);
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export interface WeekUnlockProgress {
  week: number;
  total: number;
  graded: number;
  passed: number;
  required: number;
  unlocked: boolean;
  satisfied: boolean;
  completedAll: boolean;
}

export function computeWeekUnlockStatus(
  caseWorks: Record<string, CaseWorkRecord>,
  cases: Array<{ id: string; weekNumber: number }>,
  unlockAll: boolean,
  overrideMaxWeek?: number
): {
  unlockedWeek: number;
  weekProgress: Record<number, WeekUnlockProgress>;
} {
  // Determine highest sequentially unlocked week (Week 1 is always unlocked).
  // A week unlocks ONLY after the previous week has min(REQUIRED_CASES_PER_WEEK, total)
  // graded cases with accuracyScore >= MIN_PASS_ACCURACY_TO_UNLOCK.
  // An Org Admin unlockedWeekOverride (1-12) lifts the floor cleanly.
  let sequentialUnlocked = 1;
  const weekProgress: Record<number, WeekUnlockProgress> = {};
  const overrideCap =
    typeof overrideMaxWeek === 'number' && overrideMaxWeek >= 1 && overrideMaxWeek <= 12
      ? Math.floor(overrideMaxWeek)
      : 0;

  for (let wk = 1; wk <= 12; wk++) {
    const wkCases = cases.filter((c) => c.weekNumber === wk);
    const total = wkCases.length;
    const graded = wkCases.filter((c) => caseWorks[c.id]?.status === 'graded').length;
    const passed = wkCases.filter(
      (c) =>
        caseWorks[c.id]?.status === 'graded' &&
        (caseWorks[c.id]?.accuracyScore ?? 0) >= MIN_PASS_ACCURACY_TO_UNLOCK
    ).length;
    const required = Math.min(REQUIRED_CASES_PER_WEEK, total);
    const satisfied = total > 0 && passed >= required;
    const completedAll = total > 0 && passed === total;
    const unlocked = unlockAll || wk <= Math.max(sequentialUnlocked, overrideCap);

    weekProgress[wk] = {
      week: wk,
      total,
      graded,
      passed,
      required,
      unlocked,
      satisfied,
      completedAll,
    };

    if (wk === sequentialUnlocked && satisfied && wk < 12) {
      sequentialUnlocked = wk + 1;
    }
  }

  return {
    unlockedWeek: unlockAll ? 12 : Math.max(sequentialUnlocked, overrideCap || 1),
    weekProgress,
  };
}

export function computeUnlockedWeek(
  _createdAtIso: string | undefined,
  caseWorks: Record<string, CaseWorkRecord>,
  cases: Array<{ id: string; weekNumber: number }>,
  isTrainer: boolean
): number {
  return computeWeekUnlockStatus(caseWorks, cases, isTrainer).unlockedWeek;
}

export function createBlankIcsrPayload(c: SyntheticCase): IcsrPayload {
  return {
    hasPatient: false,
    hasReporter: false,
    hasProduct: false,
    hasEvent: false,
    isValidIcsr: '',
    dayZero: '',
    validityNote: '',
    duplicateReviewed: false,
    isDuplicate: '',
    duplicateOfId: '',
    duplicateRationale: '',
    adminSenderType: 'Pharmaceutical Company (Simulated)',
    adminCountry: c.country,
    adminReportType: c.channel.includes('Trial') ? 'Report from study' : 'Spontaneous report',
    patientInitials: '',
    patientAge: '',
    patientAgeUnit: 'Years',
    patientSex: '',
    patientWeightKg: '',
    medicalHistory: '',
    reporterName: '',
    reporterQualification: 'Physician',
    suspectDrugName: '',
    suspectActiveIngredient: '',
    suspectAtcCode: '',
    suspectDose: '',
    suspectRoute: 'Oral',
    suspectIndication: '',
    drugStartDate: '',
    drugStopDate: '',
    actionTaken: '',
    concomitantMeds: '',
    eventVerbatim: '',
    eventOnsetDate: '',
    eventResolutionDate: '',
    eventOutcome: '',
    labTestsSummary: '',
    meddraLlt: '',
    meddraPt: '',
    meddraPtCode: '',
    meddraSoc: '',
    whoDrugCode: '',
    isSerious: '',
    seriousnessCriteria: [],
    severity: '',
    expectedness: '',
    dechallenge: '',
    rechallenge: '',
    whoUmc: '',
    naranjoAnswers: {},
    naranjoTotal: 0,
    reportingTimelineDays: '',
    chronology: [
      { id: 'chr-1', date: '', event: '' },
    ],
    narrative: '',
    followUpNeeded: '',
    followUpQuestions: '',
    qcChecklist: [
      { id: 'qc-1', label: 'Source dates match structured Drug Start & Event Onset dates', checked: false, correctionNote: '' },
      { id: 'qc-2', label: 'Day Zero matches earliest receipt of all 4 minimum valid criteria', checked: false, correctionNote: '' },
      { id: 'qc-3', label: 'Duplicate search checked against existing safety database index', checked: false, correctionNote: '' },
      { id: 'qc-4', label: 'Seriousness criteria match ICH E2A (distinguished from Severity)', checked: false, correctionNote: '' },
      { id: 'qc-5', label: 'Expectedness verified strictly against provided SmPC / IB excerpt', checked: false, correctionNote: '' },
      { id: 'qc-6', label: 'Narrative lab units, doses, and outcome match source document verbatim', checked: false, correctionNote: '' },
    ],
    trackerStatus: 'Open',
  };
}

export function computeNaranjoScore(answers: Record<string, 'yes' | 'no' | 'dk'>): {
  total: number;
  category: string;
} {
  let total = 0;
  for (const q of NARANJO_QUESTIONS) {
    const a = answers[q.id];
    if (a === 'yes') total += q.yes;
    else if (a === 'no') total += q.no;
    else if (a === 'dk') total += q.dk;
  }
  const category =
    total >= 9 ? 'Definite' : total >= 5 ? 'Probable' : total >= 1 ? 'Possible' : 'Doubtful';
  return { total, category };
}

function norm(s: string | undefined): string {
  return (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function gradeIcsrSubmission(c: SyntheticCase, p: IcsrPayload): CaseGradeResult {
  const g = c.gold;
  const items: GradeFeedbackItem[] = [];

  const check = (
    field: string,
    label: string,
    passed: boolean,
    isCritical: boolean,
    expected: string,
    actual: string,
    note: string
  ) => {
    items.push({ field, label, passed, isCritical, expected, actual: actual || '—', note });
  };

  // 1. Validity & 4 criteria
  check(
    'isValidIcsr',
    'ICSR Validity Determination',
    p.isValidIcsr === (g.isValidIcsr ? 'yes' : 'no'),
    true,
    g.isValidIcsr ? 'Valid (Yes)' : 'Invalid (No)',
    p.isValidIcsr === 'yes' ? 'Valid (Yes)' : p.isValidIcsr === 'no' ? 'Invalid (No)' : 'Unanswered',
    g.isValidIcsr
      ? 'All 4 minimum valid criteria are present in the source document.'
      : 'This intake is missing identifiable patient, reporter, and/or specific product.'
  );

  // If gold is INVALID, focus grading on recognizing missing criteria and not forcing Day Zero.
  // Require the learner to explicitly determine "Invalid (No)" before awarding credit for
  // unchecked criteria or a blank Day Zero so an untouched blank form cannot score 67% and pass.
  if (!g.isValidIcsr) {
    const confirmedInvalid = p.isValidIcsr === 'no';
    const followUpTrim = p.followUpQuestions.trim();
    const followUpWords = followUpTrim.split(/\s+/).filter((w) => /[a-zA-Z0-9]{2,}/.test(w));
    const hasMeaningfulFollowUp =
      p.followUpNeeded === 'yes' &&
      followUpTrim.length > 25 &&
      followUpWords.length >= 4 &&
      new Set(followUpTrim.toLowerCase().replace(/[^a-z0-9]/g, '')).size >= 6;
    const hasValidityJustification = p.validityNote.trim().length >= 15;
    const assessedMissingCriteria = confirmedInvalid && (hasMeaningfulFollowUp || hasValidityJustification);
    check(
      'hasPatient',
      'Identifiable Patient Check',
      assessedMissingCriteria && p.hasPatient === g.hasPatient,
      false,
      'Missing',
      !confirmedInvalid
        ? 'Not assessed (answer Validity first)'
        : !assessedMissingCriteria
        ? 'Unexplained (add Validity note or Follow-up)'
        : p.hasPatient
        ? 'Checked present'
        : 'Missing',
      'No age, sex, or initials were supplied. Explain missing criteria in Validity Note or draft a Follow-Up query.'
    );
    check(
      'hasReporter',
      'Identifiable Reporter Check',
      assessedMissingCriteria && p.hasReporter === g.hasReporter,
      false,
      'Missing',
      !confirmedInvalid
        ? 'Not assessed (answer Validity first)'
        : !assessedMissingCriteria
        ? 'Unexplained (add Validity note or Follow-up)'
        : p.hasReporter
        ? 'Checked present'
        : 'Missing',
      'Anonymous submission has no name, email, or phone.'
    );
    check(
      'hasProduct',
      'Specific Suspect Product Check',
      assessedMissingCriteria && p.hasProduct === g.hasProduct,
      false,
      'Missing',
      !confirmedInvalid
        ? 'Not assessed (answer Validity first)'
        : !assessedMissingCriteria
        ? 'Unexplained (add Validity note or Follow-up)'
        : p.hasProduct
        ? 'Checked present'
        : 'Missing',
      '“A blood pressure tablet” does not uniquely identify which product was taken.'
    );
    check(
      'dayZero',
      'Day Zero Clock Handling',
      confirmedInvalid && !p.dayZero.trim(),
      true,
      'Blank (clock NOT started)',
      p.dayZero || (!confirmedInvalid ? 'Not assessed (answer Validity first)' : 'Blank'),
      'Never start the Day Zero regulatory clock on an invalid report.'
    );
    check(
      'followUp',
      'Follow-Up Request Drafted',
      hasMeaningfulFollowUp,
      true,
      'Draft missing-criteria follow-up (≥4 words, >25 chars)',
      followUpTrim.slice(0, 40) || 'Empty',
      'Document a real inquiry attempting to gather missing criteria (patient, reporter, and suspect product).'
    );
  } else {
    // 2. Day Zero
    check(
      'dayZero',
      'Day Zero Date',
      p.dayZero.trim() === g.dayZero,
      true,
      g.dayZero,
      p.dayZero,
      'Day Zero must equal the earliest date minimum valid criteria were received.'
    );

    // 3. Duplicate Check
    check(
      'isDuplicate',
      'Duplicate Assessment',
      p.duplicateReviewed && p.isDuplicate === (g.isDuplicate ? 'yes' : 'no'),
      true,
      g.isDuplicate ? `Yes (match ${g.duplicateOfId})` : 'No (unique case)',
      p.duplicateReviewed ? (p.isDuplicate || 'Unanswered') : 'Not reviewed',
      g.isDuplicate
        ? `Matches existing record ${g.duplicateOfId} (patient, drug, event, onset date).`
        : 'Existing candidates differ in drug, event, or timeline — keep as a new case.'
    );

    // 4. Structured E2B fields
    check(
      'patientAge',
      'Patient Age',
      norm(p.patientAge) === norm(g.patientAge),
      false,
      `${g.patientAge} years`,
      p.patientAge,
      'Verify exact age from the source document.'
    );
    check(
      'patientSex',
      'Patient Sex',
      norm(p.patientSex) === norm(g.patientSex),
      false,
      g.patientSex,
      p.patientSex,
      'Match patient biological sex as reported.'
    );
    const activeParts = g.suspectActive
      .split('/')
      .map((part) => norm(part))
      .filter(Boolean);
    const activeHaystack = `${norm(p.suspectActiveIngredient)} ${norm(p.suspectDrugName)}`;
    const activeMatched =
      activeParts.length > 0 && activeParts.every((part) => activeHaystack.includes(part));
    check(
      'suspectActive',
      'Suspect Active Ingredient',
      activeMatched,
      false,
      g.suspectActive,
      p.suspectActiveIngredient || p.suspectDrugName,
      'Standardize the full product active ingredient(s) using WHODrug concept lookup.'
    );
    check(
      'drugStartDate',
      'Drug Start Date',
      p.drugStartDate.trim() === g.drugStartDate,
      false,
      g.drugStartDate,
      p.drugStartDate,
      'Ensure drug start date matches source chronology.'
    );
    check(
      'eventOnsetDate',
      'Event Onset Date',
      p.eventOnsetDate.trim() === g.eventOnsetDate,
      false,
      g.eventOnsetDate,
      p.eventOnsetDate,
      'Verify temporal relationship between drug start and reaction onset.'
    );

    // 5. MedDRA Coding (require both exact PT term and matching non-empty code)
    const ptMatches = norm(p.meddraPt) === norm(g.primaryPtTerm);
    const trimmedCode = p.meddraPtCode.trim();
    const codeMatches = trimmedCode.length > 0 && trimmedCode === g.primaryPtCode;
    check(
      'meddraPt',
      'MedDRA PT Concept Coding',
      ptMatches && codeMatches,
      false,
      `${g.primaryPtTerm} (${g.primaryPtCode})`,
      p.meddraPt ? `${p.meddraPt} (${trimmedCode || 'no code'})` : 'Not coded',
      'Select the exact Preferred Term and matching code using the simulated MedDRA hierarchy.'
    );

    // 6. Seriousness & Criteria
    check(
      'isSerious',
      'Seriousness Determination (ICH E2A)',
      p.isSerious === (g.isSerious ? 'yes' : 'no'),
      true,
      g.isSerious ? `Serious (${g.seriousnessCriteria.join(', ')})` : 'Non-Serious',
      p.isSerious === 'yes' ? `Serious (${p.seriousnessCriteria.join(', ') || 'none ticked'})` : p.isSerious === 'no' ? 'Non-Serious' : 'Unanswered',
      'Misclassifying seriousness directly breaks regulatory submission timelines.'
    );
    const critOverlap = g.seriousnessCriteria.filter((sc) => p.seriousnessCriteria.includes(sc));
    const extraCriteria = p.seriousnessCriteria.filter((sc) => !g.seriousnessCriteria.includes(sc));
    check(
      'seriousnessCriteria',
      'ICH E2A Seriousness Criteria',
      g.seriousnessCriteria.length === 0
        ? p.isSerious === 'no' && p.seriousnessCriteria.length === 0
        : critOverlap.length === g.seriousnessCriteria.length && extraCriteria.length === 0,
      false,
      g.seriousnessCriteria.join(', ') || 'None',
      p.seriousnessCriteria.join(', ') || (!p.isSerious ? 'Unanswered' : 'None'),
      extraCriteria.length > 0
        ? `Remove incorrect criteria not supported by source: ${extraCriteria.join(', ')}.`
        : 'Select every applicable seriousness criterion documented in the source.'
    );

    // 7. Expectedness & Timeline
    check(
      'expectedness',
      'Expectedness / Listedness (vs SmPC/IB)',
      p.expectedness === g.expectedness,
      true,
      g.expectedness,
      p.expectedness,
      'Expectedness must be judged strictly against the provided SmPC / Investigator Brochure excerpt.'
    );
    check(
      'reportingTimelineDays',
      'Regulatory Reporting Timeline',
      Number(p.reportingTimelineDays) === g.reportingTimelineDays,
      true,
      `${g.reportingTimelineDays}-day (${g.regulatoryFramework})`,
      p.reportingTimelineDays ? `${p.reportingTimelineDays}-day` : 'Not selected',
      `Target timeline: ${g.regulatoryFramework}.`
    );

    // 8. Causality (WHO-UMC + Naranjo)
    check(
      'whoUmc',
      'WHO-UMC Causality Category',
      p.whoUmc === g.whoUmc,
      false,
      g.whoUmc,
      p.whoUmc,
      'Weigh temporal relation, dechallenge, alternative causes, and objective evidence.'
    );
    const nar = computeNaranjoScore(p.naranjoAnswers);
    const narInRange =
      Object.keys(p.naranjoAnswers).length >= 6 &&
      nar.total >= g.naranjoExpectedRange[0] &&
      nar.total <= g.naranjoExpectedRange[1];
    check(
      'naranjo',
      'Naranjo Algorithm Score',
      narInRange,
      false,
      `${g.naranjoExpectedRange[0]} to ${g.naranjoExpectedRange[1]}`,
      Object.keys(p.naranjoAnswers).length >= 6 ? `${nar.total} (${nar.category})` : 'Incomplete (<6 answers)',
      'Answer at least 6 Naranjo items consistently with the source facts.'
    );

    // 9. Narrative Completeness
    const narrLow = norm(p.narrative);
    const matchedKw = g.narrativeKeywords.filter((kw) => narrLow.includes(kw.toLowerCase()));
    const narrPct = g.narrativeKeywords.length > 0 ? matchedKw.length / g.narrativeKeywords.length : 1;
    check(
      'narrative',
      'Safety Narrative Key Elements',
      p.narrative.trim().length >= 120 && narrPct >= 0.65,
      false,
      `≥120 chars & covers key clinical facts (${matchedKw.length}/${g.narrativeKeywords.length} matched)`,
      `${p.narrative.trim().length} chars (${matchedKw.length}/${g.narrativeKeywords.length} facts)`,
      matchedKw.length < g.narrativeKeywords.length
        ? `Consider including missing facts: ${g.narrativeKeywords.filter((k) => !narrLow.includes(k.toLowerCase())).slice(0, 4).join(', ')}.`
        : 'Chronological narrative captures key clinical facts.'
    );

    // 10. Follow-up & Self-QC
    check(
      'qcChecklist',
      'Self-QC Checklist Completed',
      p.qcChecklist.filter((q) => q.checked).length >= 5,
      false,
      'At least 5 of 6 QC checks verified',
      `${p.qcChecklist.filter((q) => q.checked).length}/6 verified`,
      'Complete source-to-database-to-narrative QC reconciliation before submitting.'
    );
  }

  const passedCount = items.filter((i) => i.passed).length;
  const totalChecks = items.length;
  const accuracyScore = Math.round((passedCount / totalChecks) * 100);
  const criticalErrors = items.filter((i) => i.isCritical && !i.passed);

  return {
    accuracyScore,
    passedCount,
    totalChecks,
    criticalErrors,
    items,
    evaluatedAt: new Date().toISOString(),
  };
}

export function addDays(dateStr: string, days: number): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return '—';
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function xmlEscape(val: string): string {
  return (val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateE2bR3TrainingXml(c: SyntheticCase, p: IcsrPayload): string {
  const nowStamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!--
  TRAINING SIMULATION ONLY — NOT FOR REGULATORY GATEWAY SUBMISSION
  Generated by Arzon Vigilance Lab — Arzon Global
  Modeled on ICH E2B(R3) ICSR message structure using synthetic training data.
-->
<MCCI_IN200100UV01 xmlns="urn:hl7-org:v3" ITSVersion="XML_1.0">
  <id root="SIM-ARZON-MSG-${xmlEscape(c.id)}-${nowStamp}" />
  <creationTime value="${nowStamp}" />
  <attentionLine>
    <keyWordText>TRAINING_SIMULATION_SYNTHETIC_CASE</keyWordText>
  </attentionLine>
  <PORR_IN049016UV>
    <id extension="${xmlEscape(c.id)}" />
    <controlActProcess>
      <subject>
        <investigationEvent>
          <!-- C.1 Identification of the Case Safety Report -->
          <caseId>${xmlEscape(c.id)}</caseId>
          <primarySourceCountry>${xmlEscape(p.adminCountry)}</primarySourceCountry>
          <reportType>${xmlEscape(p.adminReportType)}</reportType>
          <firstReceiveDate>${xmlEscape((p.dayZero || '').replace(/-/g, ''))}</firstReceiveDate>
          <seriousness>
            <isSerious>${p.isSerious === 'yes' ? 'true' : 'false'}</isSerious>
            <death>${p.seriousnessCriteria.includes('Death') ? 'true' : 'false'}</death>
            <lifeThreatening>${p.seriousnessCriteria.includes('Life-threatening') ? 'true' : 'false'}</lifeThreatening>
            <hospitalization>${p.seriousnessCriteria.includes('Hospitalization') ? 'true' : 'false'}</hospitalization>
            <disabling>${p.seriousnessCriteria.includes('Disability') ? 'true' : 'false'}</disabling>
            <congenitalAnomaly>${p.seriousnessCriteria.includes('Congenital Anomaly') ? 'true' : 'false'}</congenitalAnomaly>
            <otherImportantMedicalEvent>${p.seriousnessCriteria.includes('Important Medical Event') ? 'true' : 'false'}</otherImportantMedicalEvent>
          </seriousness>
          <duplicateAssessment isDuplicate="${xmlEscape(p.isDuplicate)}" matchId="${xmlEscape(p.duplicateOfId)}" />

          <!-- C.2 Primary Source / Reporter -->
          <primarySource>
            <reporterName>${xmlEscape(p.reporterName)}</reporterName>
            <qualification>${xmlEscape(p.reporterQualification)}</qualification>
          </primarySource>

          <!-- D. Patient Characteristics -->
          <patient>
            <initials>${xmlEscape(p.patientInitials)}</initials>
            <age value="${xmlEscape(p.patientAge)}" unit="${xmlEscape(p.patientAgeUnit)}" />
            <sex>${xmlEscape(p.patientSex)}</sex>
            <weightKg>${xmlEscape(p.patientWeightKg)}</weightKg>
            <relevantMedicalHistory>${xmlEscape(p.medicalHistory)}</relevantMedicalHistory>
          </patient>

          <!-- E. Reaction / Event -->
          <reaction>
            <verbatimTerm>${xmlEscape(p.eventVerbatim)}</verbatimTerm>
            <meddraTrainingCode system="SIMULATED-MEDDRA" code="${xmlEscape(p.meddraPtCode)}">
              <llt>${xmlEscape(p.meddraLlt)}</llt>
              <pt>${xmlEscape(p.meddraPt)}</pt>
              <soc>${xmlEscape(p.meddraSoc)}</soc>
            </meddraTrainingCode>
            <onsetDate>${xmlEscape((p.eventOnsetDate || '').replace(/-/g, ''))}</onsetDate>
            <resolutionDate>${xmlEscape((p.eventResolutionDate || '').replace(/-/g, ''))}</resolutionDate>
            <severity>${xmlEscape(p.severity)}</severity>
            <expectedness>${xmlEscape(p.expectedness)}</expectedness>
            <outcome>${xmlEscape(p.eventOutcome)}</outcome>
          </reaction>

          <!-- G.k Drug Information -->
          <drug role="Suspect">
            <reportedName>${xmlEscape(p.suspectDrugName)}</reportedName>
            <activeIngredient>${xmlEscape(p.suspectActiveIngredient)}</activeIngredient>
            <whoDrugTrainingCode system="SIMULATED-WHODRUG" code="${xmlEscape(p.whoDrugCode)}" atc="${xmlEscape(p.suspectAtcCode)}" />
            <dosage>${xmlEscape(p.suspectDose)}</dosage>
            <route>${xmlEscape(p.suspectRoute)}</route>
            <indication>${xmlEscape(p.suspectIndication)}</indication>
            <startDate>${xmlEscape((p.drugStartDate || '').replace(/-/g, ''))}</startDate>
            <stopDate>${xmlEscape((p.drugStopDate || '').replace(/-/g, ''))}</stopDate>
            <actionTaken>${xmlEscape(p.actionTaken)}</actionTaken>
            <dechallenge>${xmlEscape(p.dechallenge)}</dechallenge>
            <rechallenge>${xmlEscape(p.rechallenge)}</rechallenge>
            <causality>
              <whoUmc>${xmlEscape(p.whoUmc)}</whoUmc>
              <naranjoScore>${computeNaranjoScore(p.naranjoAnswers).total}</naranjoScore>
            </causality>
          </drug>

          <!-- H.1 Case Narrative -->
          <narrative>${xmlEscape(p.narrative)}</narrative>
          <followUpQueries needed="${xmlEscape(p.followUpNeeded)}">${xmlEscape(p.followUpQuestions)}</followUpQueries>
        </investigationEvent>
      </subject>
    </controlActProcess>
  </PORR_IN049016UV>
</MCCI_IN200100UV01>`;
}

export function calculateDisproportionality(a: number, b: number, c: number, d: number) {
  const cleanA = Number.isFinite(a) ? Math.max(0, Math.floor(a)) : 0;
  const cleanB = Number.isFinite(b) ? Math.max(0, Math.floor(b)) : 0;
  const cleanC = Number.isFinite(c) ? Math.max(0, Math.floor(c)) : 0;
  const cleanD = Number.isFinite(d) ? Math.max(0, Math.floor(d)) : 0;
  const safeA = Math.max(0.5, cleanA);
  const safeB = Math.max(0.5, cleanB);
  const safeC = Math.max(0.5, cleanC);
  const safeD = Math.max(0.5, cleanD);
  const n = cleanA + cleanB + cleanC + cleanD;
  const targetRate = cleanA + cleanB > 0 ? cleanA / (cleanA + cleanB) : 0;
  const otherRate =
    cleanC > 0 && cleanC + cleanD > 0
      ? cleanC / (cleanC + cleanD)
      : cleanC === 0 && cleanA > 0
      ? 0.5 / Math.max(1, cleanC + cleanD + 0.5)
      : 1;
  const prr = targetRate === 0 ? 0 : targetRate / otherRate;
  const ror = (safeA * safeD) / (safeB * safeC);
  const seLnRor = Math.sqrt(1 / safeA + 1 / safeB + 1 / safeC + 1 / safeD);
  const rorCiLow = Math.exp(Math.log(ror) - 1.96 * seLnRor);
  const rorCiHigh = Math.exp(Math.log(ror) + 1.96 * seLnRor);
  const expectedA = n > 0 ? ((cleanA + cleanB) * (cleanA + cleanC)) / n : 0;
  // Chi-square with Yates continuity correction
  const chiNum = n * Math.pow(Math.max(0, Math.abs(cleanA * cleanD - cleanB * cleanC) - n / 2), 2);
  const chiDen = (cleanA + cleanB) * (cleanC + cleanD) * (cleanA + cleanC) * (cleanB + cleanD);
  const chiSquare = chiDen > 0 ? chiNum / chiDen : 0;
  const isStatisticalSignal = cleanA >= 3 && prr >= 2 && chiSquare >= 4;
  return {
    total: n,
    expectedA: Number(expectedA.toFixed(2)),
    prr: Number(prr.toFixed(2)),
    ror: Number(ror.toFixed(2)),
    rorCiLow: Number(rorCiLow.toFixed(2)),
    rorCiHigh: Number(rorCiHigh.toFixed(2)),
    chiSquare: Number(chiSquare.toFixed(2)),
    isStatisticalSignal,
  };
}

export function computeLiteraturePoints(
  screenings: Record<string, { abstractId?: string; decision?: string }> | undefined,
  abstracts: Array<{ id: string; goldDecision: string }>
): number {
  if (!screenings || abstracts.length === 0) return 0;
  const screened = Object.values(screenings).filter((s) => s && s.decision && s.decision !== 'unscreened');
  const correctLit = screened.filter((s) => {
    const ref = abstracts.find((a) => a.id === s.abstractId);
    return ref && ref.goldDecision === s.decision;
  }).length;
  const litCoverage = Math.min(1, screened.length / Math.max(1, abstracts.length));
  const litAccuracy = screened.length > 0 ? correctLit / screened.length : 0;
  return Math.min(15, Math.round(litCoverage * (0.4 + 0.6 * litAccuracy) * 15));
}

export function computeOpsPoints(
  ops:
    | {
        reconciliation?: Array<{ reconciled?: boolean }>;
        qcErrors?: Array<{ status?: string }>;
        capas?: Array<unknown>;
        handoverNotes?: string;
      }
    | undefined
): number {
  if (!ops) return 0;
  const reconList = Array.isArray(ops.reconciliation) ? ops.reconciliation : [];
  const qcList = Array.isArray(ops.qcErrors) ? ops.qcErrors : [];
  const capaList = Array.isArray(ops.capas) ? ops.capas : [];
  const handover = typeof ops.handoverNotes === 'string' ? ops.handoverNotes : '';
  const reconciledCount = reconList.filter((r) => r.reconciled).length;
  const resolvedQc = qcList.filter((q) => q.status && q.status !== 'Open').length;
  const opsRatio =
    Math.min(1, reconciledCount / Math.max(1, reconList.length)) * 0.3 +
    Math.min(1, resolvedQc / Math.max(1, qcList.length)) * 0.25 +
    Math.min(1, capaList.length / 2) * 0.25 +
    (handover.trim().length > 40 ? 0.2 : 0);
  return Math.min(20, Math.round(opsRatio * 20));
}

export function resolvePreservedCaseScore(
  existing: { status: 'draft' | 'submitted' | 'graded'; accuracyScore: number; criticalErrorCount: number } | undefined,
  nextAccuracy: number,
  nextCriticalCount: number,
  submitForGrade: boolean
): {
  status: 'draft' | 'submitted' | 'graded';
  accuracyScore: number;
  criticalErrorCount: number;
} {
  const wasGraded = existing?.status === 'graded';
  if (!submitForGrade && wasGraded) {
    // Saving a draft edit must never downgrade a previously graded score or re-lock weeks.
    return {
      status: 'graded',
      accuracyScore: existing.accuracyScore,
      criticalErrorCount: existing.criticalErrorCount,
    };
  }
  if (submitForGrade && wasGraded && existing.accuracyScore >= nextAccuracy) {
    // Preserve the learner's highest graded accuracy for progression gating.
    return {
      status: 'graded',
      accuracyScore: existing.accuracyScore,
      criticalErrorCount: existing.accuracyScore === nextAccuracy ? Math.min(existing.criticalErrorCount, nextCriticalCount) : existing.criticalErrorCount,
    };
  }
  return {
    status: submitForGrade ? 'graded' : 'draft',
    accuracyScore: nextAccuracy,
    criticalErrorCount: nextCriticalCount,
  };
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function safeSerializeJson(value: unknown, maxLength: number): string {
  const serialized = JSON.stringify(value);
  if (serialized.length > maxLength) {
    throw new Error(
      `Data exceeds the ${Math.round(maxLength / 1000)} KB storage limit (${Math.round(serialized.length / 1000)} KB). Please shorten long text fields and try again.`
    );
  }
  return serialized;
}

