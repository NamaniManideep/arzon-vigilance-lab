export interface WeekModule {
  weeks: string;
  title: string;
  focus: string;
  practicalWork: string;
  viewTarget: 'overview' | 'icsr' | 'literature' | 'ops' | 'assessment';
}

export const TARGET_PV_ROLES = [
  {
    id: 'dsa',
    title: 'Drug Safety Associate / PV Associate',
    summary: 'Adverse event documentation, narratives, follow-up, and basic quality checks.',
  },
  {
    id: 'icsr',
    title: 'ICSR Case Processing Associate',
    summary: 'Source review, case validity, structured data extraction, chronology, and QC.',
  },
  {
    id: 'intake',
    title: 'PV Intake Associate',
    summary: 'Incoming safety capture, missing criteria checks, duplicate review, and routing.',
  },
  {
    id: 'lit',
    title: 'Literature Surveillance Associate',
    summary: 'Search logs, abstract screening, inclusion/exclusion rationale, and case extraction.',
  },
  {
    id: 'ops',
    title: 'PV Operations Support Trainee',
    summary: 'Case trackers, query logs, reconciliation, deviation/CAPA, and metrics.',
  },
  {
    id: 'csc',
    title: 'Clinical Safety Coordinator',
    summary: 'Trial adverse event tracking, site follow-up communications, and timelines.',
  },
];

export const CURRICULUM_ROADMAP: WeekModule[] = [
  {
    weeks: 'Weeks 1–2',
    title: 'Build your PV foundation',
    focus: 'History, ADR vs AE, seriousness, severity, expectedness, causality, receipt dates, and global/PvPI frameworks.',
    practicalWork: 'PV knowledge checks and case validity exercises.',
    viewTarget: 'assessment',
  },
  {
    weeks: 'Weeks 3–4',
    title: 'ICSR intake & case documentation',
    focus: '4 minimum valid criteria, CIOMS-I & PvPI ADR forms, source review, duplicates, and special situations.',
    practicalWork: 'Intake validity worksheets, duplicate assessments, and data extraction.',
    viewTarget: 'icsr',
  },
  {
    weeks: 'Weeks 5–6',
    title: 'Narratives, coding concepts & processing',
    focus: 'Chronological safety narratives, follow-up queries, MedDRA & WHODrug concepts, and Argus/ARISg workflow.',
    practicalWork: 'End-to-end synthetic case processing assignments.',
    viewTarget: 'icsr',
  },
  {
    weeks: 'Weeks 7–8',
    title: 'Quality control & electronic reporting',
    focus: 'Source-to-DB-to-narrative QC, error logging, reconciliation, ICH E2B(R3) XML structure, and validation.',
    practicalWork: 'QC checklists, correction logs, trackers, and XML previews.',
    viewTarget: 'ops',
  },
  {
    weeks: 'Weeks 9–10',
    title: 'Literature surveillance & clinical safety',
    focus: 'Boolean search documentation, screening registers, inclusion/exclusion rationale, and trial site queries.',
    practicalWork: '12 short medical article LIT (Literature) screening and promotion into ICSR drafts.',
    viewTarget: 'literature',
  },
  {
    weeks: 'Week 11',
    title: 'Quality systems & advanced PV awareness',
    focus: 'SOPs, data integrity, deviations, CAPA, signal detection (PRR/ROR), RMP, and PSUR/PBRER/DSUR/PADER.',
    practicalWork: 'Deviation/CAPA worksheet and introductory signal trend analysis.',
    viewTarget: 'assessment',
  },
  {
    weeks: 'Week 12',
    title: 'Final practical assessment & viva',
    focus: 'Unfamiliar comprehensive synthetic case covering all 7 workflow steps plus technical viva readiness.',
    practicalWork: 'Locked exam case, skills-gap record, and interview portfolio export.',
    viewTarget: 'assessment',
  },
];

export const ASSESSMENT_WEIGHTS = [
  { key: 'knowledge', label: 'PV knowledge & regulatory fundamentals', weight: 15 },
  { key: 'icsr', label: 'ICSR case processing practical', weight: 35 },
  { key: 'literature', label: 'Literature surveillance project', weight: 15 },
  { key: 'ops', label: 'PV operations & quality project', weight: 20 },
  { key: 'viva', label: 'Technical viva, communication & documentation', weight: 15 },
] as const;

export const COMPLETION_CRITERIA = [
  'At least 70% overall weighted score.',
  'At least 90% field-level accuracy in the final case processing assessment.',
  'No unresolved critical errors in the final practical assessment.',
  'Satisfactory performance in the technical viva.',
  'Completion of the 12-Week Task and review of both practical projects.',
];

export const VIVA_PREP_CHECKLIST = [
  { id: 'viva1', prompt: 'Explain the 4 minimum valid ICSR criteria and how Day Zero starts the regulatory clock.' },
  { id: 'viva2', prompt: 'Distinguish clearly between Seriousness (ICH E2A) and Severity (clinical intensity) using an example.' },
  { id: 'viva3', prompt: 'Compare Expectedness/Listedness (CCSI/SmPC) against Causality (WHO-UMC and Naranjo scale).' },
  { id: 'viva4', prompt: 'Describe the 5-level MedDRA hierarchy (LLT → PT → HLT → HLGT → SOC) and why PT is used for analysis.' },
  { id: 'viva5', prompt: 'Explain India PvPI/CDSCO SAE reporting timelines (24-hour initial and 14-day detailed report).' },
  { id: 'viva6', prompt: 'Walk through how you handled a duplicate candidate or missing follow-up information in your 12-Week Task.' },
  { id: 'viva7', prompt: 'Summarize your literature screening inclusion/exclusion rationale from Project 1.' },
  { id: 'viva8', prompt: 'Explain a Critical vs Major vs Minor QC error and your CAPA preventive action from Project 2.' },
];

export const NARANJO_QUESTIONS = [
  {
    id: 'q1',
    text: 'Are there previous conclusive reports on this reaction?',
    yes: 1,
    no: 0,
    dk: 0,
  },
  {
    id: 'q2',
    text: 'Did the adverse event appear after the suspected drug was administered?',
    yes: 2,
    no: -1,
    dk: 0,
  },
  {
    id: 'q3',
    text: 'Did the adverse reaction improve when the drug was discontinued or a specific antagonist was administered?',
    yes: 1,
    no: 0,
    dk: 0,
  },
  {
    id: 'q4',
    text: 'Did the adverse reaction reappear when the drug was readministered?',
    yes: 2,
    no: -1,
    dk: 0,
  },
  {
    id: 'q5',
    text: 'Are there alternative causes (other than the drug) that could on their own have caused the reaction?',
    yes: -1,
    no: 2,
    dk: 0,
  },
  {
    id: 'q6',
    text: 'Did the reaction reappear when a placebo was given?',
    yes: -1,
    no: 1,
    dk: 0,
  },
  {
    id: 'q7',
    text: 'Was the drug detected in the blood (or other fluids) in concentrations known to be toxic?',
    yes: 1,
    no: 0,
    dk: 0,
  },
  {
    id: 'q8',
    text: 'Was the reaction more severe when the dose was increased or less severe when the dose was decreased?',
    yes: 1,
    no: 0,
    dk: 0,
  },
  {
    id: 'q9',
    text: 'Did the patient have a similar reaction to the same or similar drugs in any previous exposure?',
    yes: 1,
    no: 0,
    dk: 0,
  },
  {
    id: 'q10',
    text: 'Was the adverse event confirmed by any objective evidence?',
    yes: 1,
    no: 0,
    dk: 0,
  },
];

export const CORE_COMPETENCIES = [
  { num: '01', title: 'Review a safety report', desc: 'Identify relevant details in a source document and verify the 4 minimum valid ICSR criteria.' },
  { num: '02', title: 'Extract & organise case data', desc: 'Record patient, reporter, product, and adverse event facts into structured E2B(R3)-aligned fields.' },
  { num: '03', title: 'Understand case assessment', desc: 'Distinguish seriousness, severity, expectedness, and causality; recognise when to escalate.' },
  { num: '04', title: 'Write safety narratives', desc: 'Turn documented clinical information into a clear, chronological, and factual summary.' },
  { num: '05', title: 'Handle follow-up information', desc: 'Spot missing details, draft targeted follow-up questions, and document new information.' },
  { num: '06', title: 'Perform quality checks', desc: 'Reconcile source documents, structured records, and narratives to catch and correct errors.' },
  { num: '07', title: 'Understand industry tools', desc: 'Learn the roles of Argus Safety, ARISg, MedDRA, WHODrug, and ICH E2B(R3) inside PV workflows.' },
  { num: '08', title: 'Track cases & deadlines', desc: 'Maintain structured case trackers recording status, follow-up attempts, outcomes, and SLAs.' },
  { num: '09', title: 'Literature surveillance', desc: 'Document boolean search logs, screen abstracts, record rationale, and extract valid cases.' },
];

export const PROJECT_DELIVERABLES = {
  project1: [
    'Case validity worksheet',
    'Structured data extraction record',
    'Clinical chronology',
    'Safety narrative',
    'Follow-up query',
    'Duplicate review worksheet',
    'QC checklist and correction log',
    'Case tracker entry',
  ],
  project2: [
    'Search strategy and log',
    'Screening register',
    'Inclusion and exclusion rationale',
    'Potential duplicate assessment',
    'Case extraction worksheet',
    'Escalation notes',
    'Summary of findings',
  ],
  project3: [
    'Case tracking spreadsheet',
    'Query and follow-up log',
    'Reconciliation checklist',
    'QC and correction records',
    'Basic operational metrics',
    'Example deviation and CAPA worksheet',
    'Handover summary',
  ],
};

export const TRANSPARENCY_DISCLAIMER =
  'Arzon Vigilance Lab — Simulated Training Environment. Uses 100% synthetic training cases, sample abstracts, and educational dictionary subsets modeled on ICH E2B(R3), MedDRA, WHODrug, and PvPI/CDSCO concepts. Not a licensed Oracle Argus Safety, ARISg, MedDRA, or WHODrug product, and not for real patient or regulatory submissions.';
