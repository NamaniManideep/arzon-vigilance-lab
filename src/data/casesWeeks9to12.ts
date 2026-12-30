import type { SyntheticCase } from '../types/pv';

export const CASES_WEEKS_9_TO_12: SyntheticCase[] = [
  // ==================== WEEK 9: Elderly, Paediatric & Renal Dosing ====================
  {
    id: 'PV-CASE-128',
    weekNumber: 9,
    specialty: 'Geriatrics',
    title: 'Escitalopram SIADH Hyponatraemia & Seizure in Elderly',
    subtitle: 'Geriatric electrolyte emergency requiring inpatient correction',
    difficulty: 'Intermediate',
    channel: 'CIOMS-I Form',
    country: 'India',
    receiptDate: '2026-12-16',
    sourceHeader: {
      from: 'Dr. R. Dasgupta, MD (Geriatrics) — Kolkata',
      to: 'drugsafety-india@arzontraining-pharma.example',
      reference: 'CIOMS-KOL-2026-128',
      receivedAt: '2026-12-16 11:10 IST',
    },
    sourceText: `Patient: Mrs. M.B., 83Y Female, weight 48 kg.
Suspect Drug: Nexito 10 (escitalopram 5 mg OD) started 2026-12-05 for depression.
Event: On 2026-12-15, generalized tonic-clonic seizure. Admitted ER; serum sodium 111 mmol/L (ref: 135–145), serum osmolality low; diagnosed SSRI-induced SIADH. Drug stopped; hypertonic saline & fluid restriction given; sodium recovered to 134 mmol/L.`,
    smpcExcerpt: {
      productName: 'Nexito 10 (Simulated SmPC)',
      activeIngredient: 'Escitalopram',
      listedEvents: ['Nausea, fatigue, insomnia', 'Hyponatraemia and SIADH (Rare; higher risk in elderly females)'],
      warnings: 'Use caution in elderly patients and monitor serum sodium if confusion or seizures occur.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-16', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Life-threatening'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Global 15-Day Expedited Geriatric ICSR',
      primaryPtCode: 'SIM-10021506', primaryPtTerm: 'Hyponatraemia',
      suspectActive: 'Escitalopram', patientAge: '83', patientSex: 'Female',
      eventOnsetDate: '2026-12-15', drugStartDate: '2026-12-05', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [5, 8],
      narrativeKeywords: ['83', 'escitalopram', '111', 'siadh', 'seizure', 'stopped', 'sodium'],
      criticalChecks: ['Life-threatening + Hospitalization ticked', 'Serum sodium 111 mmol/L included'],
      followUpSuggestions: ['Confirm concomitant thiazide diuretics and baseline sodium prior to start.'],
    },
  },
  {
    id: 'PV-CASE-129',
    weekNumber: 9,
    specialty: 'Nephrology',
    title: 'Metformin-Associated Lactic Acidosis in Acute Dehydration',
    subtitle: 'Sick-day rule violation progressing to acute kidney injury & CRRT',
    difficulty: 'Advanced',
    channel: 'India PvPI ADR Form',
    country: 'India',
    receiptDate: '2026-12-17',
    sourceHeader: {
      from: 'AMC Coordinator — AIIMS-Sim Hospital, Nagpur',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'PVPI-NGP-2026-129',
      receivedAt: '2026-12-17 13:45 IST',
    },
    sourceText: `Patient: Mr. B.K., 71Y Male, Type 2 DM on Glycomet 500 (metformin 1,000 mg BID since 2020).
Acute Context: Continued metformin through 3 days of severe gastroenteritis and dehydration.
Event: On 2026-12-16 presented with Kussmaul breathing, arterial pH 7.08, serum lactate 11.4 mmol/L, creatinine 4.9 mg/dL (AKI). ICU admission; CRRT initiated; metformin stopped. Stabilized and recovering.`,
    smpcExcerpt: {
      productName: 'Glycomet 500 (Simulated SmPC)',
      activeIngredient: 'Metformin',
      listedEvents: ['Diarrhoea, nausea', 'Lactic acidosis (Very rare but fatal; risk rises sharply with AKI/dehydration)'],
      warnings: 'Temporarily hold metformin during severe acute illness or dehydration.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-17', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Life-threatening'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'India PvPI / Global 15-Day Expedited',
      primaryPtCode: 'SIM-10023758', primaryPtTerm: 'Lactic acidosis',
      suspectActive: 'Metformin', patientAge: '71', patientSex: 'Male',
      eventOnsetDate: '2026-12-16', drugStartDate: '2020-01-01', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [4, 7],
      narrativeKeywords: ['71', 'metformin', '7.08', '11.4', '4.9', 'lactic', 'crrt', 'dehydration'],
      criticalChecks: ['Life-threatening + Hospitalization ticked', 'pH 7.08 & lactate 11.4 cited'],
      followUpSuggestions: ['Confirm baseline eGFR before gastroenteritis and final dialysis-free recovery.'],
    },
  },
  {
    id: 'PV-CASE-130',
    weekNumber: 9,
    specialty: 'Paediatrics',
    title: 'Paediatric Amoxicillin Serum Sickness-Like Reaction',
    subtitle: 'Weight-based paediatric suspension case with urticaria & joint pain',
    difficulty: 'Intermediate',
    channel: 'Spontaneous (HCP Email)',
    country: 'India',
    receiptDate: '2026-12-18',
    sourceHeader: {
      from: 'Dr. Aparna Ch., MD (Paediatrics) — Rainbow-Sim Hospital, Hyderabad',
      to: 'drugsafety-india@arzontraining-pharma.example',
      reference: 'EMAIL-HYD-2026-130',
      receivedAt: '2026-12-18 10:25 IST',
    },
    sourceText: `Patient: Baby A.S., 7-year-old Female, weight 22 kg.
Suspect Drug: Moxikind 250 Susp (amoxicillin 250 mg/5 mL oral suspension, 5 mL TID) started 2026-12-08 for otitis media.
Event: On 2026-12-16 (day 8), acute febrile urticarial plaques, bilateral knee swelling, and refusal to walk. Diagnosed serum sickness-like reaction. Hospitalized 24 hours; treated with antihistamines and oral prednisolone; recovering.`,
    smpcExcerpt: {
      productName: 'Moxikind 250 Susp (Simulated SmPC)',
      activeIngredient: 'Amoxicillin',
      listedEvents: ['Diarrhoea, rash, urticaria', 'Serum sickness-like reaction (Rare)'],
      warnings: 'Discontinue if hypersensitivity develops.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-18', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization'],
      expectedness: 'Expected / Listed', severity: 'Moderate', reportingTimelineDays: 15,
      regulatoryFramework: 'Expedited 15-Day Paediatric ICSR',
      primaryPtCode: 'SIM-10040400', primaryPtTerm: 'Serum sickness-like reaction',
      suspectActive: 'Amoxicillin', patientAge: '7', patientSex: 'Female',
      eventOnsetDate: '2026-12-16', drugStartDate: '2026-12-08', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [5, 8],
      narrativeKeywords: ['7', '22 kg', 'amoxicillin', 'serum sickness', 'knee', 'prednisolone', 'hospital'],
      criticalChecks: ['Weight (22 kg) and age (7Y) accurately recorded for paediatric dosing check'],
      followUpSuggestions: ['Confirm prior antibiotic exposure and complete resolution of joint symptoms.'],
    },
  },

  // ==================== WEEK 10: Vaccines, Biologics & Fatal Escalations ====================
  {
    id: 'PV-CASE-131',
    weekNumber: 10,
    specialty: 'Vaccines',
    title: 'Post-Vaccination Pericarditis — AESI Monitoring',
    subtitle: 'Vaccine safety event requiring Brighton-style diagnostic confirmation',
    difficulty: 'Intermediate',
    channel: 'Spontaneous (HCP Email)',
    country: 'United Kingdom',
    receiptDate: '2026-12-18',
    sourceHeader: {
      from: 'Dr. L. Grant, Cardiology — Bristol, UK',
      to: 'global-icsr@arzontraining-pharma.example',
      reference: 'UK-VAC-2026-131',
      receivedAt: '2026-12-18 12:40 GMT',
    },
    sourceText: `Patient: Mr. E.M., 23Y Male.
Vaccine: Comirnaty-Sim (SARS-CoV-2 mRNA Vaccine — Sim) Dose 2 administered IM on 2026-12-14.
Event: On 2026-12-16 (48 hours post-dose), pleuritic chest pain worse lying flat. ECG showed diffuse ST elevation; CRP elevated; echo showed trace pericardial effusion. Admitted for observation and treated with colchicine + ibuprofen. Recovering.`,
    smpcExcerpt: {
      productName: 'Comirnaty-Sim (Simulated SmPC)',
      activeIngredient: 'SARS-CoV-2 mRNA Vaccine (Sim)',
      listedEvents: ['Injection site pain, pyrexia, fatigue', 'Myocarditis and pericarditis (Very rare AESI — typically young males post Dose 2)'],
      warnings: 'Evaluate acute chest pain post-vaccination promptly.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-18', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Important Medical Event'],
      expectedness: 'Expected / Listed', severity: 'Moderate', reportingTimelineDays: 15,
      regulatoryFramework: 'Vaccine AESI 15-Day Expedited ICSR',
      primaryPtCode: 'SIM-10034484', primaryPtTerm: 'Pericarditis',
      suspectActive: 'SARS-CoV-2 mRNA Vaccine', patientAge: '23', patientSex: 'Male',
      eventOnsetDate: '2026-12-16', drugStartDate: '2026-12-14', outcome: 'Recovering / Resolving',
      dechallenge: 'Not applicable', whoUmc: 'Probable/Likely', naranjoExpectedRange: [3, 6],
      narrativeKeywords: ['23', 'vaccine', 'dose 2', 'pericarditis', 'ecg', 'colchicine', 'hospital'],
      criticalChecks: ['Hospitalization flagged', 'Dose number & exact 48h latency captured'],
      followUpSuggestions: ['Request vaccine lot number and troponin-I series to rule out concomitant myocarditis.'],
    },
  },
  {
    id: 'PV-CASE-132',
    weekNumber: 10,
    specialty: 'Medication Safety',
    title: 'Fatal Methotrexate Daily-Instead-of-Weekly Error',
    subtitle: 'Urgent fatal medication error escalation (matches LIT-19)',
    difficulty: 'Advanced',
    channel: 'Literature Report',
    specialSituation: 'Fatal Medication Error',
    country: 'India',
    receiptDate: '2026-12-19',
    sourceHeader: {
      from: 'Literature Surveillance Escalation (LIT-19) — Nagpur',
      to: 'qppv-urgent@arzontraining-pharma.example',
      reference: 'LIT-FATAL-2026-132',
      receivedAt: '2026-12-19 08:15 IST',
    },
    sourceText: `Patient: Mrs. K.J., 64Y Female, rheumatoid arthritis.
Prescribed: Folitrax 15 (methotrexate 15 mg oral ONCE WEEKLY).
Error: Patient mistakenly took 15 mg DAILY for 9 consecutive days (2026-12-06 to 2026-12-14).
Event: Severe oral mucositis, febrile neutropenia (ANC 120/µL), sepsis, and death on 2026-12-18 despite IV leucovorin rescue.`,
    smpcExcerpt: {
      productName: 'Folitrax 15 (Simulated SmPC)',
      activeIngredient: 'Methotrexate',
      listedEvents: ['Nausea, stomatitis', 'Febrile neutropenia / pancytopenia (Fatal toxicity with accidental daily dosing for non-oncology indications)'],
      warnings: 'Emphasize ONCE WEEKLY dosing clearly on prescription and carton.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-19', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Death', 'Hospitalization'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 7,
      regulatoryFramework: 'Fatal Case — Immediate QPPV Escalation / 7-Day Expedited',
      primaryPtCode: 'SIM-10016256', primaryPtTerm: 'Febrile neutropenia',
      suspectActive: 'Methotrexate', patientAge: '64', patientSex: 'Female',
      eventOnsetDate: '2026-12-15', drugStartDate: '2026-12-06', outcome: 'Fatal',
      dechallenge: 'Negative', whoUmc: 'Certain', naranjoExpectedRange: [6, 9],
      narrativeKeywords: ['64', 'methotrexate', 'daily', 'weekly', '120', 'leucovorin', 'fatal', 'death'],
      criticalChecks: ['Death seriousness criterion ticked', '7-day fatal escalation timeline selected'],
      followUpSuggestions: ['Confirm autopsy/official cause of death and trigger risk-minimization packaging review.'],
    },
  },
  {
    id: 'PV-CASE-133',
    weekNumber: 10,
    specialty: 'Biologics',
    title: 'Infliximab-Sim Latent Tuberculosis Reactivation',
    subtitle: 'TNF-alpha inhibitor biologic screening gap in endemic region',
    difficulty: 'Advanced',
    channel: 'India PvPI ADR Form',
    country: 'India',
    receiptDate: '2026-12-20',
    sourceHeader: {
      from: 'AMC Rheumatology Dept — Chennai',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'PVPI-CHN-2026-133',
      receivedAt: '2026-12-20 11:00 IST',
    },
    sourceText: `Patient: Mr. S.N., 44Y Male, ankylosing spondylitis.
Biologic: Inflixi-Sim 100 (infliximab IV 5 mg/kg) started 2026-09-10 (4 infusions received). Pre-treatment IGRA test was NOT documented.
Event: Presented 2026-12-15 with 3 weeks of evening fever, night sweats, 6 kg weight loss, and productive cough. Sputum GeneXpert positive for Mycobacterium tuberculosis (TB reactivation). Hospitalized; biologic stopped; anti-TB therapy initiated.`,
    smpcExcerpt: {
      productName: 'Inflixi-Sim 100 (Simulated SmPC)',
      activeIngredient: 'Infliximab (Synthetic Sim)',
      listedEvents: ['Infusion reactions', 'Serious infections including reactivation of latent tuberculosis (Boxed warning)'],
      warnings: 'Screen ALL patients for latent TB prior to initiating TNF-alpha inhibitors.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-20', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Important Medical Event'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Biologic Safety 15-Day Expedited ICSR',
      primaryPtCode: 'SIM-10044755', primaryPtTerm: 'Tuberculosis',
      suspectActive: 'Infliximab', patientAge: '44', patientSex: 'Male',
      eventOnsetDate: '2026-12-15', drugStartDate: '2026-09-10', outcome: 'Not Recovered / Not Resolved',
      dechallenge: 'Unknown', whoUmc: 'Probable/Likely', naranjoExpectedRange: [4, 7],
      narrativeKeywords: ['44', 'infliximab', 'genexpert', 'tuberculosis', 'igra', 'stopped', 'hospital'],
      criticalChecks: ['Hospitalization flagged', 'Missing pre-treatment TB screen documented'],
      followUpSuggestions: ['Confirm drug-susceptibility results and batch/lot of biologic infusions.'],
    },
  },

  // ==================== WEEK 11: Complex Multi-Drug & Escalation ====================
  {
    id: 'PV-CASE-134',
    weekNumber: 11,
    specialty: 'Cardiology',
    title: 'Clopidogrel & Omeprazole — Stent Thrombosis (CYP2C19)',
    subtitle: 'Complex drug-interaction causing reduced prodrug activation & MI',
    difficulty: 'Advanced',
    channel: 'CIOMS-I Form',
    country: 'India',
    receiptDate: '2026-12-20',
    sourceHeader: {
      from: 'Dr. S. Chakravarthy, DM Cardiology — Hyderabad',
      to: 'drugsafety-india@arzontraining-pharma.example',
      reference: 'CIOMS-HYD-2026-134',
      receivedAt: '2026-12-20 15:40 IST',
    },
    sourceText: `Patient: Mr. V.R., 60Y Male, drug-eluting coronary stent placed 2026-10-15. Maintained on Clopitab 75 (clopidogrel 75 mg OD) + Ecosprin 75.
Co-suspect: Omez 20 (omeprazole 20 mg OD) started 2026-11-10 for reflux.
Event: On 2026-12-19, acute crushing chest pain; emergent angiography confirmed subacute stent thrombosis (reduced clopidogrel bioactivation via CYP2C19 inhibition by omeprazole). Emergency PCI performed; switched omeprazole to pantoprazole.`,
    smpcExcerpt: {
      productName: 'Clopitab 75 (Simulated SmPC)',
      activeIngredient: 'Clopidogrel',
      listedEvents: ['Bleeding, bruising', 'Reduced efficacy / stent thrombosis with strong CYP2C19 inhibitors such as omeprazole'],
      warnings: 'Avoid concomitant omeprazole or esomeprazole; use pantoprazole if PPI is required.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-20', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Life-threatening'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Global Expedited 15-Day Drug Interaction ICSR',
      primaryPtCode: 'SIM-10064207', primaryPtTerm: 'Device thrombosis',
      suspectActive: 'Clopidogrel', patientAge: '60', patientSex: 'Male',
      eventOnsetDate: '2026-12-19', drugStartDate: '2026-10-15', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Possible', naranjoExpectedRange: [4, 7],
      narrativeKeywords: ['60', 'clopidogrel', 'omeprazole', 'cyp2c19', 'stent', 'thrombosis', 'pantoprazole'],
      criticalChecks: ['Life-threatening + Hospitalization ticked', 'CYP2C19 interaction explicitly discussed'],
      followUpSuggestions: ['Verify medication adherence and whether platelet reactivity testing was performed.'],
    },
  },
  {
    id: 'PV-CASE-135',
    weekNumber: 11,
    specialty: 'Toxicology',
    title: 'Paediatric Accidental Paracetamol Overdose & Hepatotoxicity',
    subtitle: 'Toxic serum level evaluation and N-acetylcysteine rescue case',
    difficulty: 'Advanced',
    channel: 'India PvPI ADR Form',
    specialSituation: 'Accidental Overdose',
    country: 'India',
    receiptDate: '2026-12-21',
    sourceHeader: {
      from: 'Paediatric Toxicology Unit — Bengaluru',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'PVPI-BLR-2026-135',
      receivedAt: '2026-12-21 09:15 IST',
    },
    sourceText: `Patient: Master D.K., 4Y Male, weight 16 kg.
Product: Paracetamol suspension (Dolo / Calpol Sim). Parent accidentally used adult dosing spoon, giving ~240 mg/kg over 24 hours on 2026-12-19.
Event: Presented 2026-12-20 with persistent vomiting and lethargy. Serum paracetamol level 185 mcg/mL (above Rumack-Matthew treatment line); ALT rose to 890 U/L. Hospitalized; IV N-acetylcysteine protocol started; ALT trending down.`,
    smpcExcerpt: {
      productName: 'Paracetamol / Dolo-Sim (Simulated SmPC)',
      activeIngredient: 'Paracetamol (Acetaminophen)',
      listedEvents: ['Nausea, skin rash (rare)', 'Acute hepatotoxicity / liver failure with overdose (>150 mg/kg in children)'],
      warnings: 'Use calibrated oral syringes and treat overdose promptly with N-acetylcysteine.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-21', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Life-threatening'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Expedited 15-Day Paediatric Overdose ICSR',
      primaryPtCode: 'SIM-10033295', primaryPtTerm: 'Accidental overdose',
      suspectActive: 'Paracetamol', patientAge: '4', patientSex: 'Male',
      eventOnsetDate: '2026-12-20', drugStartDate: '2026-12-19', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Certain', naranjoExpectedRange: [6, 9],
      narrativeKeywords: ['4', '16 kg', 'paracetamol', '240', '185', '890', 'acetylcysteine', 'overdose'],
      criticalChecks: ['Hospitalization + Life-threatening ticked', 'Serum level 185 mcg/mL & NAC rescue documented'],
      followUpSuggestions: ['Confirm discharge ALT/INR values and dosing-spoon counseling given to parents.'],
    },
  },

  // ==================== WEEK 12: LOCKED FINAL PRACTICAL ASSESSMENT ====================
  {
    id: 'PV-FINAL-EXAM',
    weekNumber: 12,
    specialty: 'Final Assessment',
    title: 'Week 12 Final Exam — Amiodarone QTc Prolongation & Bradycardia',
    subtitle: 'Comprehensive unfamiliar exam case covering all 7 steps & zero critical errors gate',
    difficulty: 'Final Exam',
    channel: 'CIOMS-I Form',
    specialSituation: 'Final Competency Assessment',
    country: 'India',
    receiptDate: '2026-12-22',
    isFinalExam: true,
    sourceHeader: {
      from: 'Dr. Harishankar V., DM Cardiology — Apollo Health City, Hyderabad',
      to: 'drugsafety-exam@arzontraining-pharma.example',
      reference: 'FINAL-EXAM-2026-001',
      receivedAt: '2026-12-22 09:45 IST',
    },
    sourceText: `COMPREHENSIVE SAFETY REPORT (WEEK 12 FINAL ASSESSMENT — SYNTHETIC)

Patient: Mr. N.R., 59-year-old Indian male, weight 78 kg.
Past Medical History: Atrial fibrillation, mild renal impairment (baseline eGFR 58 mL/min), hypertension.
Concomitant Meds: Eliquis 5 (apixaban 5 mg PO BID) since 2025-01-12; Amlong 5 (amlodipine 5 mg PO OD) since 2021-06-01.
Suspect Product: Cardarone 200 (amiodarone 200 mg PO BID loading, started 2026-12-01).

Clinical Course:
- On 2026-12-16, recurrent dizziness, two near-syncopal episodes, and marked bradycardia (HR 36 bpm).
- Admitted emergently to CCU on 2026-12-17.
- ECG (2026-12-17): Sinus bradycardia 36 bpm, QTc markedly prolonged at 548 msec (baseline 2026-11-28: 422 msec).
- Electrolytes: Serum potassium 3.2 mmol/L (mild hypokalaemia), magnesium 1.8 mg/dL. Troponin-I negative.
- Action Taken: Amiodarone discontinued 2026-12-17; potassium repleted; telemetry monitoring.
- Outcome: HR improved to 62 bpm and QTc returned to 438 msec by 2026-12-21. Discharged stable.

Reporter: Dr. Harishankar V., DM Cardiology, Apollo Health City, Hyderabad (TSMC-31094).`,
    smpcExcerpt: {
      productName: 'Cardarone 200 (Simulated SmPC Summary)',
      activeIngredient: 'Amiodarone',
      listedEvents: ['Bradycardia', 'ECG QT interval prolonged (risk increased by hypokalaemia)', 'Torsades de pointes (rare, potentially fatal)'],
      warnings: 'Correct hypokalaemia prior to and during therapy. Monitor serial QTc.',
    },
    duplicateCandidates: [
      { existingCaseId: 'AZN-DB-2026-00802', patientInitials: 'N.R.', ageSex: '59Y / Male', suspectDrug: 'Apixaban (Eliquis 5)', eventTerm: 'Epistaxis', onsetDate: '2026-08-19', country: 'India', reporterName: 'Dr. S. Gupta (Hyderabad)', matchHint: 'Same initials/age/sex — DIFFERENT drug, event, and 4 months earlier. NOT a duplicate!' },
    ],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-22', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Life-threatening'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Global 15-Day Expedited / India PvPI Post-Marketing',
      primaryPtCode: 'SIM-10037660', primaryPtTerm: 'Electrocardiogram QT prolonged',
      suspectActive: 'Amiodarone', patientAge: '59', patientSex: 'Male',
      eventOnsetDate: '2026-12-16', drugStartDate: '2026-12-01', outcome: 'Recovered / Resolved',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [5, 8],
      narrativeKeywords: ['59', 'amiodarone', '2026-12-01', '2026-12-16', '548', '422', '36', 'potassium', '3.2', 'discontinued', '438', 'recovered'],
      criticalChecks: ['Valid ICSR with Day Zero = 2026-12-22', 'Ruled out August epistaxis as NOT duplicate', 'Hospitalization & Life-threatening assessed', 'QTc 422 → 548 → 438 msec documented'],
      followUpSuggestions: ['Confirm amiodarone batch number and clarify cause of mild hypokalaemia.'],
    },
  },
];
