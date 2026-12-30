import type { SyntheticCase } from '../types/pv';

export const CASES_WEEKS_1_TO_4: SyntheticCase[] = [
  // ==================== WEEK 1: Foundations & Minimum Valid Criteria ====================
  {
    id: 'PV-CASE-101',
    weekNumber: 1,
    specialty: 'Hepatology',
    title: 'Severe Hepatic Injury Following Amoxicillin/Clavulanate',
    subtitle: 'Hospitalized post-marketing spontaneous report via physician email',
    difficulty: 'Foundational',
    channel: 'Spontaneous (HCP Email)',
    country: 'India',
    receiptDate: '2026-12-08',
    sourceHeader: {
      from: 'Dr. Ramesh Kulkarni, MD (Gastroenterology) — Jubilee Hills Hospital, Hyderabad',
      to: 'drugsafety-india@arzontraining-pharma.example',
      reference: 'EMAIL-HYD-2026-0812',
      receivedAt: '2026-12-08 10:15 IST',
    },
    sourceText: `Dear Drug Safety Team,

I am reporting a suspected adverse drug reaction in my patient Mr. V.S., a 52-year-old Indian male (weight: 74 kg) with no prior history of liver disease or alcohol abuse.

He was prescribed Augmentin 625 Duo (amoxicillin 500 mg / clavulanic acid 125 mg) oral tablets twice daily from 2026-11-18 to 2026-11-25 for acute bacterial sinusitis. Concomitant medication included Telma 40 (telmisartan 40 mg OD) for essential hypertension, taken continuously since 2022 without issue.

On 2026-12-02 (7 days after completing the antibiotic course), the patient developed progressive dark urine, fatigue, pruritus, and overt jaundice. He was hospitalized on 2026-12-04.

Relevant labs on 2026-12-04: ALT 642 U/L (ref: 7–56), AST 418 U/L (ref: 10–40), Total Bilirubin 6.8 mg/dL (ref: 0.1–1.2), ALP 295 U/L (ref: 44–147). Viral hepatitis panel (HAV, HBV, HCV, HEV): Negative. Abdominal ultrasound: normal biliary tree.

Diagnosis: Suspected drug-induced liver injury (DILI), mixed pattern. Telmisartan was continued. Supportive management and ursodeoxycholic acid were initiated. By 2026-12-07, ALT improved to 310 U/L and bilirubin to 4.1 mg/dL; the patient remains recovering in hospital.

Regards, Dr. Ramesh Kulkarni (TSMC-48219)`,
    smpcExcerpt: {
      productName: 'Augmentin 625 Duo (Simulated SmPC Summary)',
      activeIngredient: 'Amoxicillin / Clavulanic acid',
      listedEvents: ['Diarrhoea, nausea, vomiting', 'Skin rash, urticaria', 'Reversible AST/ALT elevation', 'Hepatitis and cholestatic jaundice / Drug-induced liver injury (Rare)'],
      warnings: 'Monitor hepatic function in patients with hepatic impairment. Discontinue immediately if signs of hepatitis/jaundice appear.',
    },
    duplicateCandidates: [
      { existingCaseId: 'AZN-DB-2026-00412', patientInitials: 'R.K.', ageSex: '49Y / Male', suspectDrug: 'Amoxicillin / Clavulanic acid', eventTerm: 'Urticaria', onsetDate: '2026-11-10', country: 'India', reporterName: 'Dr. Priya Nair (Pune)', matchHint: 'Same active ingredient, different patient, event, city, and reporter.' },
    ],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-08', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Important Medical Event'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Global Expedited 15-Day / India PvPI Post-Marketing',
      primaryPtCode: 'SIM-10019670', primaryPtTerm: 'Drug-induced liver injury',
      suspectActive: 'Amoxicillin / Clavulanic acid', patientAge: '52', patientSex: 'Male',
      eventOnsetDate: '2026-12-02', drugStartDate: '2026-11-18', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [5, 8],
      narrativeKeywords: ['52', 'amoxicillin', 'clavulanic', '2026-12-02', '642', 'hospitalized', 'viral', 'telmisartan', 'recovering'],
      criticalChecks: ['Day Zero locked to 2026-12-08', 'Hospitalization seriousness flagged', 'Drug-induced liver injury coded accurately'],
      followUpSuggestions: ['Request discharge summary and final LFT normalization dates.', 'Confirm exact batch/lot number of Augmentin 625 Duo dispensed.'],
    },
  },
  {
    id: 'PV-CASE-106',
    weekNumber: 1,
    specialty: 'Intake & Triage',
    title: 'Invalid Intake Report — Anonymous Missing Minimum Criteria',
    subtitle: 'Recognize when a portal inquiry does NOT qualify as a valid ICSR',
    difficulty: 'Foundational',
    channel: 'Spontaneous (HCP Email)',
    country: 'India',
    receiptDate: '2026-12-14',
    sourceHeader: {
      from: 'Anonymous Web Form Submission (no name, no email, no phone)',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'WEB-ANON-2026-014',
      receivedAt: '2026-12-14 09:05 IST',
    },
    sourceText: `Received via public website contact box:

"Hi, one of my relatives took a blood pressure tablet from your company last week and felt very dizzy yesterday. Is this normal? Please reply on this portal."

Metadata captured:
- Sender Name: [blank]
- Email / Phone: [blank]
- Patient Age / Sex / Initials: [not provided]
- Specific Drug Name: "a blood pressure tablet" (company markets Telma, Amlong, and Envas)
- Event: dizziness`,
    smpcExcerpt: {
      productName: 'Multiple antihypertensive portfolio',
      activeIngredient: 'Telmisartan / Amlodipine / Enalapril',
      listedEvents: ['Dizziness, orthostatic hypotension, headache'],
      warnings: 'Remember the 4 minimum criteria: identifiable patient, identifiable reporter, suspect product, and adverse event.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: false, hasPatient: false, hasReporter: false, hasProduct: false, hasEvent: true,
      dayZero: '', isDuplicate: false, isSerious: false, seriousnessCriteria: [],
      expectedness: 'Unassessable', severity: 'Unknown', reportingTimelineDays: 90,
      regulatoryFramework: 'Non-Valid Report — Log as Inquiry (Do NOT start Day Zero)',
      primaryPtCode: 'SIM-10013573', primaryPtTerm: 'Dizziness', suspectActive: '',
      patientAge: '', patientSex: 'Unknown', eventOnsetDate: '', drugStartDate: '',
      outcome: 'Unknown', dechallenge: 'Unknown', whoUmc: 'Unassessable/Unclassifiable',
      naranjoExpectedRange: [0, 2],
      narrativeKeywords: ['invalid', 'missing', 'reporter', 'patient', 'product', 'day zero'],
      criticalChecks: ['Correctly marked report as INVALID ICSR', 'Did NOT lock an artificial Day Zero'],
      followUpSuggestions: ['Log in invalid/inquiry register.', 'Attempt follow-up if reply channel exists.'],
    },
  },
  {
    id: 'PV-CASE-111',
    weekNumber: 1,
    specialty: 'Intake & Triage',
    title: 'Consumer Call — Partial Criteria Follow-Up Becomes Valid',
    subtitle: 'Distinguish initial consumer inquiry date from true Day Zero receipt',
    difficulty: 'Foundational',
    channel: 'Patient / Consumer Call',
    country: 'India',
    receiptDate: '2026-12-03',
    sourceHeader: {
      from: 'Toll-Free Patient Helpline — Follow-Up Log',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'CALL-HYD-2026-111',
      receivedAt: '2026-12-03 17:20 IST',
    },
    sourceText: `TWO-PART CALL LOG:
- 2026-12-01 (Part 1): Caller Ms. R.D. phoned saying "my father got stomach upset from one of your tablets" but hung up before sharing drug name, father's age, or her contact number.
- 2026-12-03 (Part 2): Ms. R.D. (phone verified: +91-98XXX-XXXXX) called back and confirmed her father, Mr. S.D., 64-year-old male, took Brufen 400 (ibuprofen 400 mg oral TID) starting 2026-11-28 for knee pain and developed persistent nausea and vomiting on 2026-11-30. He stopped Brufen on 2026-12-01 and recovered on 2026-12-02 without hospitalization.`,
    smpcExcerpt: {
      productName: 'Brufen 400 (Simulated SmPC)',
      activeIngredient: 'Ibuprofen',
      listedEvents: ['Nausea, vomiting, dyspepsia, abdominal pain (Common)', 'GI ulceration and bleeding (Uncommon)'],
      warnings: 'Take with food; monitor elderly patients on NSAIDs.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-03', isDuplicate: false, isSerious: false, seriousnessCriteria: [],
      expectedness: 'Expected / Listed', severity: 'Mild', reportingTimelineDays: 90,
      regulatoryFramework: 'Non-Serious Standard 90-Day Submission (Day Zero = Part 2 date!)',
      primaryPtCode: 'SIM-10028813', primaryPtTerm: 'Nausea',
      suspectActive: 'Ibuprofen', patientAge: '64', patientSex: 'Male',
      eventOnsetDate: '2026-11-30', drugStartDate: '2026-11-28', outcome: 'Recovered / Resolved',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [4, 7],
      narrativeKeywords: ['64', 'ibuprofen', '2026-11-28', '2026-11-30', 'nausea', 'vomiting', '2026-12-03', 'recovered'],
      criticalChecks: ['Day Zero locked to 2026-12-03 (NOT Dec 1)', 'Classified as Non-Serious'],
      followUpSuggestions: ['Confirm concomitant gastro-protective therapy and past peptic ulcer history.'],
    },
  },

  // ==================== WEEK 2: Seriousness vs Severity & Expectedness ====================
  {
    id: 'PV-CASE-112',
    weekNumber: 2,
    specialty: 'Neurology',
    title: 'Severe Non-Serious Migraine — Severity vs Seriousness Contrast',
    subtitle: 'Learn why intense clinical pain managed at home is NOT automatically serious',
    difficulty: 'Foundational',
    channel: 'Patient / Consumer Call',
    country: 'United Kingdom',
    receiptDate: '2026-12-05',
    sourceHeader: {
      from: 'Patient Support Line — Manchester, UK',
      to: 'global-icsr@arzontraining-pharma.example',
      reference: 'UK-CALL-2026-112',
      receivedAt: '2026-12-05 11:45 GMT',
    },
    sourceText: `Reporter: Ms. C.T. (patient, 29-year-old female, contact verified).
Product: Sumatriptan 50 mg oral tablet (started 2026-12-02 for episodic migraine).
Event: Two hours after her second tablet on 2026-12-04, she experienced a "9 out of 10 severe throbbing migraine headache" with flushing lasting 5 hours. She rested in a dark room at home, did NOT visit the ER, was NOT hospitalized, and had no lasting disability. Recovered completely the same evening.
Note: Patient explicitly described the pain intensity as "severe".`,
    smpcExcerpt: {
      productName: 'Sumatriptan 50 (Simulated SmPC)',
      activeIngredient: 'Sumatriptan',
      listedEvents: ['Flushing, tingling, feeling of warmth (Common)', 'Dizziness, fatigue, drowsiness', 'Worsening headache / migraine recurrence'],
      warnings: 'Contraindicated in uncontrolled hypertension or ischemic heart disease.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-05', isDuplicate: false, isSerious: false, seriousnessCriteria: [],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 90,
      regulatoryFramework: 'Non-Serious 90-Day Routine Submission',
      primaryPtCode: 'SIM-10027599', primaryPtTerm: 'Migraine',
      suspectActive: 'Sumatriptan', patientAge: '29', patientSex: 'Female',
      eventOnsetDate: '2026-12-04', drugStartDate: '2026-12-02', outcome: 'Recovered / Resolved',
      dechallenge: 'Unknown', whoUmc: 'Possible', naranjoExpectedRange: [1, 4],
      narrativeKeywords: ['29', 'sumatriptan', 'severe', 'non-serious', 'home', 'flushing', 'recovered'],
      criticalChecks: ['Classified as Non-Serious despite Severe pain intensity', 'No ICH E2A seriousness box ticked'],
      followUpSuggestions: ['Confirm concomitant oral contraceptives or SSRIs and blood pressure reading.'],
    },
  },
  {
    id: 'PV-CASE-113',
    weekNumber: 2,
    specialty: 'Cardiology',
    title: 'Mild-Intensity Arrhythmia Requiring Hospital Telemetry',
    subtitle: 'Reverse contrast test: mild symptoms can still be regulatory SERIOUS',
    difficulty: 'Foundational',
    channel: 'Spontaneous (HCP Email)',
    country: 'India',
    receiptDate: '2026-12-06',
    sourceHeader: {
      from: 'Dr. Vivek Menon, MD (Internal Medicine) — Kochi',
      to: 'drugsafety-india@arzontraining-pharma.example',
      reference: 'EMAIL-KOC-2026-113',
      receivedAt: '2026-12-06 09:30 IST',
    },
    sourceText: `Patient: Mr. G.P., 58-year-old male.
Product: Azithral 500 (azithromycin 500 mg OD) started 2026-12-01 for community-acquired bronchitis.
Event: On 2026-12-04 during a routine clinic ECG check, the patient reported only "mild occasional palpitations", yet ECG showed asymptomatic non-sustained arrhythmia. Because of cardiac history, the physician admitted him inpatient overnight for continuous telemetry monitoring. Azithromycin stopped 2026-12-04; discharged stable on 2026-12-05.`,
    smpcExcerpt: {
      productName: 'Azithral 500 (Simulated SmPC)',
      activeIngredient: 'Azithromycin',
      listedEvents: ['Diarrhoea, nausea, abdominal pain', 'Arrhythmia / QT prolongation (Rare — risk higher with cardiac comorbidity)'],
      warnings: 'Use caution in patients with ongoing proarrhythmic conditions.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-06', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization'],
      expectedness: 'Expected / Listed', severity: 'Mild', reportingTimelineDays: 15,
      regulatoryFramework: 'Expedited 15-Day Serious Post-Marketing ICSR',
      primaryPtCode: 'SIM-10002849', primaryPtTerm: 'Arrhythmia',
      suspectActive: 'Azithromycin', patientAge: '58', patientSex: 'Male',
      eventOnsetDate: '2026-12-04', drugStartDate: '2026-12-01', outcome: 'Recovered / Resolved',
      dechallenge: 'Positive', whoUmc: 'Possible', naranjoExpectedRange: [3, 6],
      narrativeKeywords: ['58', 'azithromycin', 'mild', 'ecg', 'hospital', 'telemetry', 'discharged'],
      criticalChecks: ['Hospitalization seriousness correctly ticked despite Mild severity', '15-day expedited clock chosen'],
      followUpSuggestions: ['Request exact QTc msec value, serum potassium/magnesium, and prior cardiac medications.'],
    },
  },
  {
    id: 'PV-CASE-114',
    weekNumber: 2,
    specialty: 'Endocrinology',
    title: 'Unlisted Acute Pancreatitis on Semaglutide-Sim Therapy',
    subtitle: 'Expectedness evaluation strictly against provided Reference Safety Info',
    difficulty: 'Intermediate',
    channel: 'Spontaneous (HCP Email)',
    country: 'India',
    receiptDate: '2026-12-07',
    sourceHeader: {
      from: 'Dr. Kavitha Iyer, DM Endocrinology — Bengaluru',
      to: 'drugsafety-india@arzontraining-pharma.example',
      reference: 'EMAIL-BLR-2026-114',
      receivedAt: '2026-12-07 15:10 IST',
    },
    sourceText: `Patient: Mrs. D.S., 47-year-old female, BMI 24.5, non-alcoholic, no gallstones on prior scan.
Suspect Product: Sempaglu-Sim 0.5 (semaglutide 0.5 mg subcutaneous weekly), started 2026-11-12 for Type 2 diabetes mellitus.
Event: On 2026-12-03, severe epigastric pain radiating to the back with persistent vomiting. Admitted inpatient. Serum lipase: 1,420 U/L (ref: 13–60). Abdominal CT confirmed acute interstitial pancreatitis. Drug discontinued; managed with IV fluids and bowel rest; recovering.
Note: Verify expectedness strictly against the training SmPC excerpt attached below (where acute pancreatitis is NOT yet listed).`,
    smpcExcerpt: {
      productName: 'Sempaglu-Sim 0.5 (Training SmPC v1.0 — Simplified)',
      activeIngredient: 'Semaglutide',
      listedEvents: ['Nausea, vomiting, diarrhoea, constipation', 'Decreased appetite', 'Injection site reaction'],
      warnings: 'NOTE FOR TRAINING EXERCISE: Acute pancreatitis is NOT listed in this simulated v1.0 excerpt — evaluate listedness strictly against this text.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-07', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Important Medical Event'],
      expectedness: 'Unexpected / Unlisted', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Global Expedited 15-Day Unexpected Serious ICSR',
      primaryPtCode: 'SIM-10033645', primaryPtTerm: 'Pancreatitis acute',
      suspectActive: 'Semaglutide', patientAge: '47', patientSex: 'Female',
      eventOnsetDate: '2026-12-03', drugStartDate: '2026-11-12', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [4, 7],
      narrativeKeywords: ['47', 'semaglutide', '2026-12-03', '1,420', 'lipase', 'pancreatitis', 'hospital', 'unexpected'],
      criticalChecks: ['Classified as Unexpected / Unlisted per provided v1.0 SmPC', 'Hospitalization ticked'],
      followUpSuggestions: ['Confirm serum triglycerides and calcium levels to exclude metabolic causes.'],
    },
  },

  // ==================== WEEK 3: India PvPI & CIOMS-I Intake ====================
  {
    id: 'PV-CASE-102',
    weekNumber: 3,
    specialty: 'Immunology',
    title: 'Anaphylactic Reaction — Duplicate Detection Challenge',
    subtitle: 'PvPI Suspected ADR Form matching an existing consumer helpline report',
    difficulty: 'Foundational',
    channel: 'India PvPI ADR Form',
    country: 'India',
    receiptDate: '2026-12-10',
    sourceHeader: {
      from: 'AMC Coordinator — Gandhi Hospital, Secunderabad (PvPI Ref: AMC-TS-9921)',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'PVPI-TS-2026-9921',
      receivedAt: '2026-12-10 14:40 IST',
    },
    sourceText: `SUSPECTED ADVERSE DRUG REACTION REPORTING FORM (Simulated PvPI Format)
Patient Initials: A.P. | Age: 34 years | Sex: Female | Weight: 58 kg
Event Start Date: 2026-12-05
Reaction: Acute urticaria, facial swelling, wheezing, hypotension (BP 76/48 mmHg), and loss of consciousness 20 minutes after first oral dose of Taxim-O 200 (cefixime 200 mg) for urinary tract infection.
Intervention: Adrenaline 0.5 mg IM, IV hydrocortisone, normal saline bolus in ER; admitted ICU overnight. Discharged recovered on 2026-12-07.
Reporter: Dr. Meenakshi Rao, Senior Resident, Gandhi Hospital, Secunderabad.
Note: Patient's brother reportedly called the manufacturer helpline earlier this week.`,
    smpcExcerpt: {
      productName: 'Taxim-O 200 (Simulated SmPC Summary)',
      activeIngredient: 'Cefixime',
      listedEvents: ['Diarrhoea, nausea', 'Rash, urticaria', 'Hypersensitivity including angioedema and anaphylaxis (Rare)'],
      warnings: 'Contraindicated in patients with cephalosporin hypersensitivity.',
    },
    duplicateCandidates: [
      { existingCaseId: 'AZN-DB-2026-00594', patientInitials: 'A.P.', ageSex: '34Y / Female', suspectDrug: 'Cefixime (Taxim-O 200)', eventTerm: 'Anaphylactic reaction', onsetDate: '2026-12-05', country: 'India', reporterName: 'Mr. K.P. (Consumer helpline, Secunderabad)', matchHint: 'High-probability match: identical initials, age, sex, drug, onset date, event, and city.' },
    ],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-10', isDuplicate: true, duplicateOfId: 'AZN-DB-2026-00594',
      isSerious: true, seriousnessCriteria: ['Life-threatening', 'Hospitalization'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Follow-Up Merge to Existing Case AZN-DB-2026-00594',
      primaryPtCode: 'SIM-10002198', primaryPtTerm: 'Anaphylactic reaction',
      suspectActive: 'Cefixime', patientAge: '34', patientSex: 'Female',
      eventOnsetDate: '2026-12-05', drugStartDate: '2026-12-05', outcome: 'Recovered / Resolved',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [5, 8],
      narrativeKeywords: ['34', 'cefixime', '2026-12-05', 'anaphylac', 'adrenaline', '76/48', 'recovered', 'duplicate'],
      criticalChecks: ['Identified duplicate candidate AZN-DB-2026-00594', 'Life-threatening + Hospitalization flagged'],
      followUpSuggestions: ['Confirm prior beta-lactam allergy history.', 'Merge HCP medical confirmation onto AZN-DB-2026-00594.'],
    },
  },
  {
    id: 'PV-CASE-105',
    weekNumber: 3,
    specialty: 'Cardiology',
    title: 'Statin-Associated Rhabdomyolysis with Clarithromycin Interaction',
    subtitle: 'CIOMS-I form involving CYP3A4 interaction and acute kidney injury',
    difficulty: 'Intermediate',
    channel: 'CIOMS-I Form',
    country: 'United Kingdom',
    receiptDate: '2026-12-13',
    sourceHeader: {
      from: 'Global Partner Safety Desk — London, UK',
      to: 'global-icsr@arzontraining-pharma.example',
      reference: 'CIOMS-UK-2026-7712',
      receivedAt: '2026-12-13 11:20 GMT',
    },
    sourceText: `CIOMS-I SUSPECT ADVERSE REACTION REPORT (Simulated)
1. Patient: Mr. J.H., 68Y, Male, 82 kg, United Kingdom.
2. Suspect Product: Lipitor 40 (atorvastatin 40 mg oral OD), started 2024-03-10 for hypercholesterolemia.
3. Co-suspect / Interacting Product: Clarithromycin 500 mg BID started 2026-12-01 for pneumonia.
4. Reaction: Severe bilateral thigh myalgia, cola-colored urine, weakness onset 2026-12-06. Admitted 2026-12-07.
5. Labs: Serum CK 24,500 U/L; Creatinine rose 1.0 → 3.4 mg/dL (AKI); urine myoglobin positive.
6. Outcome: Both stopped; IV hydration given; CK fell to 4,200 U/L by 2026-12-11; recovering.
7. Reporter: Dr. E. Patel, NHS Royal Free Hospital, London.`,
    smpcExcerpt: {
      productName: 'Lipitor 40 (Simulated SmPC Summary)',
      activeIngredient: 'Atorvastatin',
      listedEvents: ['Myalgia, elevated CK', 'Rhabdomyolysis (Rare; risk markedly increased with strong CYP3A4 inhibitors)', 'Secondary acute kidney injury'],
      warnings: 'Suspend atorvastatin during short courses of strong CYP3A4 inhibitors such as clarithromycin.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-13', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Important Medical Event'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'UK MHRA / EMA / Global 15-Day Expedited',
      primaryPtCode: 'SIM-10039020', primaryPtTerm: 'Rhabdomyolysis',
      suspectActive: 'Atorvastatin', patientAge: '68', patientSex: 'Male',
      eventOnsetDate: '2026-12-06', drugStartDate: '2024-03-10', outcome: 'Recovering / Resolving',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [5, 8],
      narrativeKeywords: ['68', 'atorvastatin', 'clarithromycin', '24,500', '3.4', 'rhabdomyolysis', 'hospital', 'hydration'],
      criticalChecks: ['Captured rhabdomyolysis & interacting drug clarithromycin', 'CK and creatinine values included'],
      followUpSuggestions: ['Request discharge CK/creatinine levels and confirm whether dialysis was needed.'],
    },
  },
  {
    id: 'PV-CASE-115',
    weekNumber: 3,
    specialty: 'Gastroenterology',
    title: 'Upper GI Haemorrhage — Dual NSAID & Aspirin Self-Medication',
    subtitle: 'India PvPI AMC form documenting melena and severe drop in haemoglobin',
    difficulty: 'Intermediate',
    channel: 'India PvPI ADR Form',
    country: 'India',
    receiptDate: '2026-12-09',
    sourceHeader: {
      from: 'AMC Coordinator — Osmania General Hospital, Hyderabad',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'PVPI-OGH-2026-115',
      receivedAt: '2026-12-09 12:15 IST',
    },
    sourceText: `Patient: Mr. M.A., 66-year-old male, weight 68 kg.
Medical History: Coronary artery disease (on Ecosprin 75 mg OD since 2023).
Suspect Product: Voveran 50 (diclofenac sodium 50 mg oral TID) purchased OTC for knee pain from 2026-11-30 to 2026-12-06.
Event: Black tarry stools (melena) and dizziness on 2026-12-07. Admitted ER; Hb 6.4 g/dL. Upper GI endoscopy confirmed bleeding duodenal ulcer; treated with endoscopic clipping and 2 units PRBC transfusion. Recovered on 2026-12-09.`,
    smpcExcerpt: {
      productName: 'Voveran 50 (Simulated SmPC)',
      activeIngredient: 'Diclofenac sodium',
      listedEvents: ['Dyspepsia, abdominal pain, nausea', 'Gastrointestinal ulceration, haemorrhage, melena (Uncommon/Serious — increased with aspirin)'],
      warnings: 'Avoid concomitant systemic NSAIDs with antiplatelet agents without gastroprotection.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-09', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Life-threatening'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'India PvPI / Global 15-Day Expedited',
      primaryPtCode: 'SIM-10017947', primaryPtTerm: 'Gastrointestinal haemorrhage',
      suspectActive: 'Diclofenac sodium', patientAge: '66', patientSex: 'Male',
      eventOnsetDate: '2026-12-07', drugStartDate: '2026-11-30', outcome: 'Recovered / Resolved',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [5, 8],
      narrativeKeywords: ['66', 'diclofenac', 'aspirin', 'melena', '6.4', 'ulcer', 'transfusion', 'recovered'],
      criticalChecks: ['Hospitalization flagged', 'Concomitant low-dose aspirin interaction documented'],
      followUpSuggestions: ['Confirm whether H. pylori testing was done and if PPI prophylaxis was started.'],
    },
  },

  // ==================== WEEK 4: Special Situations ====================
  {
    id: 'PV-CASE-104',
    weekNumber: 4,
    specialty: 'Obstetrics & Special',
    title: 'Special Situation — First-Trimester Pregnancy Exposure',
    subtitle: 'Isotretinoin teratogenic risk monitoring without confirmed fetal outcome yet',
    difficulty: 'Intermediate',
    channel: 'Patient / Consumer Call',
    specialSituation: 'Pregnancy Exposure',
    country: 'India',
    receiptDate: '2026-12-12',
    sourceHeader: {
      from: 'Call Center Intake Log — Toll-Free Patient Helpline',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'CALL-2026-1212-03',
      receivedAt: '2026-12-12 16:05 IST',
    },
    sourceText: `Caller: Ms. S.M. (26Y Female, consent to contact dermatologist given).
Product: Isotroin 20 (isotretinoin 20 mg OD) started 2026-10-01 for severe acne.
Event / Situation: Positive urine pregnancy test on 2026-12-11 (estimated 6 weeks gestation by LMP 2026-10-30). Stopped isotretinoin immediately on 2026-12-11. No congenital anomaly or miscarriage has occurred; OB consultation scheduled 2026-12-15.
Dermatologist: Dr. Anitha Deshmukh, Madhapur, Hyderabad.`,
    smpcExcerpt: {
      productName: 'Isotroin 20 (Simulated SmPC)',
      activeIngredient: 'Isotretinoin',
      listedEvents: ['Cheilitis, dry skin', 'Severe teratogenicity — contraindicated in pregnancy'],
      warnings: 'Mandatory pregnancy prevention programme. Track ALL pregnancy exposures until final outcome.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-12', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Important Medical Event'],
      expectedness: 'Expected / Listed', severity: 'Unknown', reportingTimelineDays: 15,
      regulatoryFramework: 'Special Situation: Pregnancy Exposure Follow-Up Protocol',
      primaryPtCode: 'SIM-10027433', primaryPtTerm: 'Exposure during pregnancy',
      suspectActive: 'Isotretinoin', patientAge: '26', patientSex: 'Female',
      eventOnsetDate: '2026-10-30', drugStartDate: '2026-10-01', outcome: 'Unknown',
      dechallenge: 'Not applicable', whoUmc: 'Conditional/Unclassified', naranjoExpectedRange: [0, 3],
      narrativeKeywords: ['26', 'isotretinoin', '2026-10-01', '2026-12-11', '6 weeks', 'pregnancy', 'stopped'],
      criticalChecks: ['Coded as Exposure during pregnancy (NOT Congenital anomaly yet)', 'Follow-up planned'],
      followUpSuggestions: ['Request OB confirmation, trimester anomaly scan, and final birth outcome.'],
    },
  },
  {
    id: 'PV-CASE-107',
    weekNumber: 4,
    specialty: 'Medication Safety',
    title: 'Medication Error & Accidental Overdose — Look-Alike Strength',
    subtitle: 'Dispensing error leading to severe hypoglycemia in an elderly patient',
    difficulty: 'Intermediate',
    channel: 'India PvPI ADR Form',
    specialSituation: 'Medication Error / Overdose',
    country: 'India',
    receiptDate: '2026-12-15',
    sourceHeader: {
      from: 'Dr. Kiranmai G., Pharm.D — KIMS Hospital, Hyderabad',
      to: 'pv-intake@arzontraining-pharma.example',
      reference: 'PVPI-KIMS-2026-308',
      receivedAt: '2026-12-15 13:10 IST',
    },
    sourceText: `Patient: Mrs. L.N., 72Y Female, 62 kg. Type 2 Diabetes.
Prescribed: Glimepiride 1 mg OD.
Error: Pharmacy mistakenly dispensed Glimepiride 4 mg tablets (similar carton color); patient took 4 mg OD for 3 days (2026-12-11 to 2026-12-13).
Event: Found diaphoretic and unresponsive on 2026-12-14 morning. Blood glucose: 36 mg/dL. Treated with IV 25% dextrose and admitted 48 hours. Recovered 2026-12-15.`,
    smpcExcerpt: {
      productName: 'Glimepiride (Simulated SmPC)',
      activeIngredient: 'Glimepiride',
      listedEvents: ['Hypoglycaemia (dose-dependent; common with overdose)', 'Nausea, dizziness'],
      warnings: 'Medication errors resulting in clinical harm must capture BOTH the error term and clinical reaction.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-15', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Hospitalization', 'Life-threatening'],
      expectedness: 'Expected / Listed', severity: 'Severe', reportingTimelineDays: 15,
      regulatoryFramework: 'Expedited 15-Day Report + Packaging Confusion Quality Review',
      primaryPtCode: 'SIM-10021015', primaryPtTerm: 'Hypoglycaemia',
      suspectActive: 'Glimepiride', patientAge: '72', patientSex: 'Female',
      eventOnsetDate: '2026-12-14', drugStartDate: '2026-12-11', outcome: 'Recovered / Resolved',
      dechallenge: 'Positive', whoUmc: 'Certain', naranjoExpectedRange: [6, 9],
      narrativeKeywords: ['72', 'glimepiride', '4 mg', '1 mg', '36', 'hypoglyc', 'dextrose', 'error', 'recovered'],
      criticalChecks: ['Hospitalization flagged', 'Both medication error & hypoglycemia captured'],
      followUpSuggestions: ['Request lot/batch number and carton photos for look-alike packaging investigation.'],
    },
  },
  {
    id: 'PV-CASE-116',
    weekNumber: 4,
    specialty: 'Product Quality',
    title: 'Lack of Therapeutic Efficacy — Antihypertensive Batch Issue',
    subtitle: 'Special situation requiring simultaneous PV & Product Quality Complaint review',
    difficulty: 'Intermediate',
    channel: 'Spontaneous (HCP Email)',
    specialSituation: 'Lack of Efficacy',
    country: 'India',
    receiptDate: '2026-12-16',
    sourceHeader: {
      from: 'Dr. Arvind Rao, MD — Vijayawada Heart Care',
      to: 'drugsafety-india@arzontraining-pharma.example',
      reference: 'EMAIL-VJA-2026-116',
      receivedAt: '2026-12-16 11:00 IST',
    },
    sourceText: `Patient: Mr. P.B., 55Y Male, well-controlled on Telma 40 (telmisartan 40 mg OD) for 3 years (BP consistently ~128/80 mmHg).
Started new retail blister strip (Batch #TEL-26B-881) on 2026-12-08. Over 6 consecutive days, home and clinic BP spiked to 186/110 mmHg despite strict adherence (no missed doses, no diet change). On 2026-12-14 he switched back to an older strip and BP returned to 132/82 mmHg by 2026-12-16. No hospitalization occurred, but physician suspected ineffective product / storage degradation.`,
    smpcExcerpt: {
      productName: 'Telma 40 (Simulated SmPC)',
      activeIngredient: 'Telmisartan',
      listedEvents: ['Dizziness, hypotension', 'Hyperkalaemia', 'Drug ineffective / lack of efficacy (Report & check product quality)'],
      warnings: 'Suspected lack of therapeutic efficacy linked to a specific batch must trigger a Product Quality Complaint (PQC) alongside ICSR documentation.',
    },
    duplicateCandidates: [],
    gold: {
      isValidIcsr: true, hasPatient: true, hasReporter: true, hasProduct: true, hasEvent: true,
      dayZero: '2026-12-16', isDuplicate: false, isSerious: true, seriousnessCriteria: ['Important Medical Event'],
      expectedness: 'Unexpected / Unlisted', severity: 'Moderate', reportingTimelineDays: 15,
      regulatoryFramework: 'Special Situation: Lack of Efficacy + PQC Escalation',
      primaryPtCode: 'SIM-10013709', primaryPtTerm: 'Drug ineffective',
      suspectActive: 'Telmisartan', patientAge: '55', patientSex: 'Male',
      eventOnsetDate: '2026-12-08', drugStartDate: '2026-12-08', outcome: 'Recovered / Resolved',
      dechallenge: 'Positive', whoUmc: 'Probable/Likely', naranjoExpectedRange: [4, 7],
      narrativeKeywords: ['55', 'telmisartan', 'tel-26b-881', '186/110', 'ineffect', 'quality'],
      criticalChecks: ['Coded as Drug ineffective', 'Batch number #TEL-26B-881 highlighted for PQC'],
      followUpSuggestions: ['Retrieve sample blister strip #TEL-26B-881 for potency assay and humidity storage audit.'],
    },
  },
];
