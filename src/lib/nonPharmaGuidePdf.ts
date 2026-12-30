import { jsPDF } from 'jspdf';

type RGB = [number, number, number];

const C_BG_DARK: RGB = [15, 17, 20];      // #0F1114
const C_CARD_DARK: RGB = [22, 25, 31];    // #16191F
const C_SKY: RGB = [56, 189, 248];        // #38BDF8
const C_SKY_DARK: RGB = [2, 132, 199];    // #0284C7
const C_SKY_TINT: RGB = [239, 248, 255];  // soft sky tint for light pages
const C_GREEN: RGB = [5, 150, 105];       // #059669
const C_GREEN_TINT: RGB = [236, 253, 245];
const C_ROSE: RGB = [225, 29, 72];        // #E11D48
const C_ROSE_TINT: RGB = [255, 241, 242];
const C_AMBER: RGB = [217, 119, 6];       // #D97706
const C_AMBER_TINT: RGB = [255, 251, 235];
const C_INK: RGB = [15, 23, 42];          // #0F172A
const C_BODY: RGB = [51, 65, 85];         // #334155
const C_MUTED: RGB = [100, 116, 139];     // #64748B
const C_BORDER: RGB = [226, 232, 240];    // #E2E8F0
const C_LIGHT: RGB = [248, 250, 252];     // #F8FAFC
const C_WHITE: RGB = [255, 255, 255];

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 15;
const CONTENT_W = PAGE_W - MARGIN * 2;
const TOTAL_PAGES = 7;

function setFill(doc: jsPDF, rgb: RGB) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}

function setStroke(doc: jsPDF, rgb: RGB) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}

function setColor(doc: jsPDF, rgb: RGB) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

function drawFooter(doc: jsPDF, pageNum: number, dark = false) {
  const y = PAGE_H - 10;
  setStroke(doc, dark ? [42, 48, 59] : C_BORDER);
  doc.setLineWidth(0.25);
  doc.line(MARGIN, y - 4.5, PAGE_W - MARGIN, y - 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  setColor(doc, dark ? [122, 133, 151] : C_MUTED);
  doc.text('Arzon Vigilance Lab  |  Non-Pharma Founder & Operator Guide  |  Arzon Global', MARGIN, y);
  doc.text(`Page ${pageNum} of ${TOTAL_PAGES}`, PAGE_W - MARGIN, y, { align: 'right' });
}

function drawPageHeader(doc: jsPDF, sectionLabel: string, title: string, subtitle: string) {
  // Slim top brand bar
  setFill(doc, C_BG_DARK);
  doc.rect(0, 0, PAGE_W, 3.2, 'F');
  setFill(doc, C_SKY);
  doc.rect(0, 0, 58, 3.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  setColor(doc, C_SKY_DARK);
  doc.text(sectionLabel.toUpperCase(), MARGIN, 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  setColor(doc, C_INK);
  doc.text(title, MARGIN, 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  setColor(doc, C_MUTED);
  const subLines = doc.splitTextToSize(subtitle, CONTENT_W);
  doc.text(subLines, MARGIN, 29.5);

  const lineY = 29.5 + subLines.length * 4.2 + 2;
  setStroke(doc, C_BORDER);
  doc.setLineWidth(0.35);
  doc.line(MARGIN, lineY, PAGE_W - MARGIN, lineY);
  return lineY + 6;
}

function drawCallout(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  title: string,
  body: string,
  fill: RGB = C_SKY_TINT,
  accent: RGB = C_SKY_DARK
): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  const lines = doc.splitTextToSize(body, w - 10);
  const h = 11.5 + lines.length * 4.1 + 3;

  setFill(doc, fill);
  setStroke(doc, accent);
  doc.setLineWidth(0.2);
  doc.roundedRect(x, y, w, h, 2, 2, 'F');
  setFill(doc, accent);
  doc.rect(x, y, 2.2, h, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  setColor(doc, accent);
  doc.text(title, x + 5.5, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  setColor(doc, C_BODY);
  doc.text(lines, x + 5.5, y + 11.5);
  return y + h;
}

function drawConceptCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  term: string,
  tag: string,
  explanation: string,
  analogy: string,
  tagColor: RGB = C_SKY_DARK
) {
  setFill(doc, C_WHITE);
  setStroke(doc, C_BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 2.2, 2.2, 'FD');

  // Tag
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  setColor(doc, tagColor);
  doc.text(tag.toUpperCase(), x + 4.5, y + 5.8);

  // Term
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  setColor(doc, C_INK);
  doc.text(term, x + 4.5, y + 11.2);

  // Explanation
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.1);
  setColor(doc, C_BODY);
  const expLines = doc.splitTextToSize(explanation, w - 9);
  doc.text(expLines, x + 4.5, y + 16.5);

  // Analogy bottom strip
  const analogyY = y + 16.5 + expLines.length * 3.8 + 1.5;
  setStroke(doc, C_BORDER);
  doc.setLineWidth(0.2);
  doc.line(x + 4.5, analogyY, x + w - 4.5, analogyY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  setColor(doc, C_MUTED);
  doc.text('Plain analogy:', x + 4.5, analogyY + 4.3);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.6);
  setColor(doc, C_INK);
  const aLines = doc.splitTextToSize(analogy, w - 9);
  doc.text(aLines, x + 4.5, analogyY + 8.3);
}

export function buildNonPharmaGuideDoc(): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // =========================================================================
  // PAGE 1: COVER PAGE
  // =========================================================================
  setFill(doc, C_BG_DARK);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  // Subtle geometric sky accent stripes
  setFill(doc, C_SKY);
  doc.rect(0, 0, PAGE_W, 4, 'F');
  setFill(doc, [24, 34, 48]);
  doc.circle(188, 52, 46, 'F');
  setFill(doc, [18, 28, 40]);
  doc.circle(188, 52, 30, 'F');
  setFill(doc, [22, 30, 42]);
  doc.circle(18, 240, 38, 'F');

  // Brand lockup
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  setColor(doc, C_SKY);
  doc.text('ARZON GLOBAL  |  FOUNDER & OPERATOR HANDBOOK', MARGIN, 30);

  setFill(doc, C_SKY);
  doc.rect(MARGIN, 35, 28, 1.2, 'F');

  // Main Cover Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(34);
  setColor(doc, C_WHITE);
  doc.text('Arzon Vigilance Lab', MARGIN, 70);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(20);
  setColor(doc, [203, 213, 225]);
  doc.text('Non-Pharma Complete Guide to', MARGIN, 84);
  doc.text('Terminologies & Dashboard Practice', MARGIN, 94);

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  setColor(doc, [148, 163, 184]);
  const coverDesc = doc.splitTextToSize(
    'A plain-English manual built for founders, operators, and non-pharmacy team members. Understand why Pharmacovigilance exists, translate every medical and regulatory acronym into everyday language, walk through all 8 workbench tabs step by step, and spot strong student performance without needing a pharmacy degree.',
    CONTENT_W - 12
  );
  doc.text(coverDesc, MARGIN, 110);

  // Inside This Guide Card
  setFill(doc, C_CARD_DARK);
  setStroke(doc, [42, 48, 59]);
  doc.setLineWidth(0.4);
  doc.roundedRect(MARGIN, 146, CONTENT_W, 88, 3.5, 3.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  setColor(doc, C_SKY);
  doc.text('INSIDE THIS 7-PAGE HANDBOOK', MARGIN + 9, 159);

  const toc = [
    ['01', 'The Big Picture', 'Why pharma companies hire PV teams & how your app mirrors real departments'],
    ['02', 'Core Case & Safety Terms', 'AE vs ADR, ICSR, 4 Valid Criteria, Day Zero, Seriousness vs Severity, Causality'],
    ['03', 'MedDRA & WHODrug', 'Visual 5-level hierarchy diagram, ATC codes, and why live validation matters'],
    ['04', 'Literature, Reporting & QC', 'Boolean search, PubMed/Embase, E2B(R3) XML, QC error tiers, SLA & CAPA'],
    ['05', 'Dashboard Walkthrough', 'Unlock rules & exact step-by-step guide through all 8 ICSR Workbench tabs'],
    ['06', 'Evaluation & Launch List', 'How to judge strong vs weak students & founder pre-launch checklist'],
  ];

  toc.forEach(([num, name, desc], i) => {
    const ry = 171 + i * 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    setColor(doc, C_SKY);
    doc.text(num, MARGIN + 9, ry);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.3);
    setColor(doc, C_WHITE);
    doc.text(name, MARGIN + 19, ry);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.9);
    setColor(doc, [148, 163, 184]);
    doc.text(desc, MARGIN + 72, ry);
  });

  // Safe Training Scope Strip
  setFill(doc, [18, 24, 34]);
  setStroke(doc, [56, 189, 248]);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN, 248, CONTENT_W, 24, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  setColor(doc, C_SKY);
  doc.text('TRAINING ENVIRONMENT NOTE', MARGIN + 6, 256);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  setColor(doc, [203, 213, 225]);
  doc.text(
    'Arzon Vigilance Lab uses 100% synthetic cases, simulated journal excerpts, and educational SIM- / WDS- codes.',
    MARGIN + 6,
    262
  );
  doc.text(
    'It is designed for practical skill building and is not a licensed Argus Safety, ARISg, MedDRA, or WHODrug product.',
    MARGIN + 6,
    266.8
  );

  drawFooter(doc, 1, true);

  // =========================================================================
  // PAGE 2: SECTION 1 - BIG PICTURE & REAL COMPANY MAPPING
  // =========================================================================
  doc.addPage();
  let y = drawPageHeader(
    doc,
    'Section 01  |  The Big Picture',
    'How Pharmacovigilance Works (Zero Jargon)',
    'Think of Pharmacovigilance (PV) as the safety, investigation, and recall department of an airline or car maker — except legally required for every medicine sold worldwide.'
  );

  // Why it exists
  y = drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'Why Pharma Companies Hire Large PV Teams',
    'Before a medicine gets approved, it is usually tested on only 2,000 to 5,000 volunteers. Once it launches, millions of people take it — elderly patients, pregnant women, and people combining multiple prescriptions. Rare or delayed side effects only show up after launch. Regulators like the FDA (US), EMA (Europe), and CDSCO/PvPI (India) legally require drug companies to collect every complaint, investigate it, and file serious cases on strict deadlines — or face heavy fines and license suspension.',
    C_SKY_TINT,
    C_SKY_DARK
  );

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  setColor(doc, C_INK);
  doc.text('Real Industry Assembly Line  -->  Where It Lives in Arzon Vigilance Lab', MARGIN, y);
  y += 4.5;

  // Table header
  const colX = [MARGIN, MARGIN + 48, MARGIN + 128];
  const colW = [48, 80, CONTENT_W - 128];

  setFill(doc, C_BG_DARK);
  doc.rect(MARGIN, y, CONTENT_W, 8.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  setColor(doc, C_WHITE);
  doc.text('REAL COMPANY TEAM', colX[0] + 3, y + 5.6);
  doc.text('WHAT THEY ACTUALLY DO', colX[1] + 3, y + 5.6);
  doc.text('YOUR DASHBOARD MODULE', colX[2] + 3, y + 5.6);
  y += 8.5;

  const mappingRows = [
    [
      '1. Triage & Intake Desk',
      'Emails, hospital forms, calls, and doctor notes arrive daily. Staff verify 4 legal minimum details, stamp Day Zero, and check for duplicate tickets.',
      'ICSR Workbench\nTabs 1 & 2',
    ],
    [
      '2. Data Entry & Coding',
      'Copy facts into a structured safety database (like Argus Safety / ARISg in industry) and convert messy wording into standard dictionary codes.',
      'ICSR Workbench\nTabs 3 & 4',
    ],
    [
      '3. Medical Review',
      'Judge whether the event is legally Serious, check if it is already warned on the official drug label, and score if the drug likely caused it.',
      'ICSR Workbench\nTab 5 (Assessment)',
    ],
    [
      '4. Writing & Follow-Up',
      'Write a short, date-ordered factual detective summary (no opinions!) and email doctors politely to collect any missing lab results or dates.',
      'ICSR Workbench\nTabs 6 & 7',
    ],
    [
      '5. QC & Reporting',
      'A second pair of eyes verifies every date, number, and code matches the original report, then outputs an electronic file (E2B XML) for regulators.',
      'ICSR Workbench\nTab 8 (QC & XML)',
    ],
    [
      '6. Literature Team',
      'Search medical journals weekly to catch any published report of patient harm involving their drug — even if nobody emailed the company directly.',
      'Literature Desk\n(Project 1 - 12 Articles)',
    ],
    [
      '7. Ops & Quality Team',
      'Track deadlines (SLAs), classify team errors (Critical / Major / Minor), write fix-and-prevent plans (CAPA), and hand over work between shifts.',
      'PV Ops & Quality\n(Project 2)',
    ],
    [
      '8. Signal & Aggregate',
      'Analyze thousands of coded cases to spot hidden trends (PRR / ROR) and submit big periodic safety report cards (PSUR / PBRER / DSUR / RMP).',
      'Exam & Signal Lab\n(+ Viva Prep)',
    ],
  ];

  mappingRows.forEach(([dept, desc, mod], idx) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const dLines = doc.splitTextToSize(desc, colW[1] - 6);
    const rowH = Math.max(11.3, dLines.length * 3.25 + 3.8);

    setFill(doc, idx % 2 === 0 ? C_WHITE : C_LIGHT);
    setStroke(doc, C_BORDER);
    doc.setLineWidth(0.2);
    doc.rect(MARGIN, y, CONTENT_W, rowH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    setColor(doc, C_INK);
    doc.text(dept, colX[0] + 3, y + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    setColor(doc, C_BODY);
    doc.text(dLines, colX[1] + 3, y + 4.9);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setColor(doc, C_SKY_DARK);
    doc.text(mod.split('\n'), colX[2] + 3, y + 4.9);

    y += rowH;
  });

  y += 6;
  // Target Job Roles strip
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.2);
  setColor(doc, C_INK);
  doc.text('Entry-Level Job Roles This Platform Prepares Students For', MARGIN, y);
  y += 4.5;

  const roles = [
    ['Drug Safety Associate', 'End-to-end case handling, narratives, follow-up & QC.'],
    ['ICSR Case Processor', 'Intake checks, data extraction, chronology & coding.'],
    ['PV Intake Associate', 'Incoming email/form capture, validity & routing.'],
    ['Literature Analyst', 'Search logs, journal screening & case extraction.'],
    ['PV Ops Trainee', 'Trackers, reconciliation, CAPA logs & SLA metrics.'],
    ['Clinical Safety Coord.', 'Trial event tracking, site queries & fast timelines.'],
  ];

  const cardW = (CONTENT_W - 8) / 3;
  roles.forEach(([rTitle, rDesc], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const rx = MARGIN + col * (cardW + 4);
    const ry = y + row * 17.5;
    setFill(doc, C_LIGHT);
    setStroke(doc, C_BORDER);
    doc.roundedRect(rx, ry, cardW, 14.8, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    setColor(doc, C_INK);
    doc.text(rTitle, rx + 3.5, ry + 5.3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    setColor(doc, C_MUTED);
    doc.text(doc.splitTextToSize(rDesc, cardW - 7), rx + 3.5, ry + 9.4);
  });

  y += 37;
  drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'The Golden Rule of Pharmacovigilance',
    'Never guess, never invent, and never miss a deadline. If the doctor did not write it in the source document, a PV associate records it as "Unknown / Not Reported" and asks a clear follow-up question instead of assuming.',
    C_GREEN_TINT,
    C_GREEN
  );

  drawFooter(doc, 2);

  // =========================================================================
  // PAGE 3: SECTION 2 - CORE CASE & ASSESSMENT TERMS
  // =========================================================================
  doc.addPage();
  y = drawPageHeader(
    doc,
    'Section 02  |  Core Terminology (Part A)',
    'Case Intake, Deadlines & Safety Assessment',
    'Every tricky phrase from Tabs 1, 2, 3, and 5 translated into clear everyday language with real analogies.'
  );

  const halfW = (CONTENT_W - 6) / 2;

  drawConceptCard(
    doc,
    MARGIN,
    y,
    halfW,
    46,
    'AE vs. ADR',
    'Foundation',
    'AE (Adverse Event): ANY bad thing that happens after taking a medicine — even if unrelated (like catching a cold). ADR (Adverse Drug Reaction): A bad effect with a reasonable suspicion that the medicine actually caused it.',
    'Getting hit by a bicycle after taking aspirin is an AE. Bleeding caused by aspirin thinning the blood is an ADR.'
  );

  drawConceptCard(
    doc,
    MARGIN + halfW + 6,
    y,
    halfW,
    46,
    'ICSR (Individual Case Safety Report)',
    'Core Record',
    'One single structured safety file tracking one patient and their reported side effect(s) linked to a suspected medicine. Every case in the 12-Week Task is one ICSR.',
    'Like one single insurance claim ticket or one customer incident report with its own unique case ID.'
  );

  y += 51;
  drawConceptCard(
    doc,
    MARGIN,
    y,
    halfW,
    50,
    '4 Minimum Valid Criteria',
    'Tab 1 - Gate',
    'A report legally counts as a valid safety case ONLY when all 4 exist: (1) Identifiable Patient (e.g. age/sex/initials), (2) Identifiable Reporter (who reported it), (3) Suspect Drug, and (4) Adverse Event. Missing even 1 = Invalid until followed up.',
    'Like a police complaint: you need who was affected, who reported it, what object was involved, and what happened.'
  );

  drawConceptCard(
    doc,
    MARGIN + halfW + 6,
    y,
    halfW,
    50,
    'Day Zero & Reporting Clock',
    'Tab 1 - Deadline',
    'Day Zero is the exact calendar date ANY employee/partner first receives all 4 valid details. It starts a strict legal countdown (e.g., 15 days for serious post-market reports; 7 days for fatal/life-threatening clinical trial cases; PvPI India: 24h initial / 14-day detailed SAE).',
    'Like the moment a bank detects fraud: the countdown starts right away — weekends and holidays do not pause it.',
    C_ROSE
  );

  y += 55;
  // Seriousness vs Severity BIG comparison box
  setFill(doc, C_BG_DARK);
  doc.roundedRect(MARGIN, y, CONTENT_W, 43, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  setColor(doc, C_SKY);
  doc.text('CLASSIC INTERVIEW TRAP  |  SERIOUSNESS VS. SEVERITY (TAB 5)', MARGIN + 5, y + 6.5);

  // Left sub-box
  setFill(doc, C_CARD_DARK);
  doc.roundedRect(MARGIN + 4.5, y + 9.5, halfW - 3.5, 29, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  setColor(doc, C_WHITE);
  doc.text('Seriousness = Legal / Regulatory Danger', MARGIN + 8, y + 15.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.9);
  setColor(doc, [203, 213, 225]);
  doc.text(
    doc.splitTextToSize(
      'Fixed ICH E2A checklist (6 triggers): Death, Life-threatening, Hospitalization, Disability, Birth Defect, or Important Medical Event. Example: A mild-feeling abnormal heart rhythm requiring overnight hospital stay = SERIOUS.',
      halfW - 10
    ),
    MARGIN + 8,
    y + 20.5
  );

  // Right sub-box
  setFill(doc, C_CARD_DARK);
  doc.roundedRect(MARGIN + halfW + 5, y + 9.5, halfW - 3.5, 29, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  setColor(doc, C_WHITE);
  doc.text('Severity = How Intense It Feels', MARGIN + halfW + 8.5, y + 15.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.9);
  setColor(doc, [203, 213, 225]);
  doc.text(
    doc.splitTextToSize(
      'Clinical pain/intensity rating: Mild, Moderate, or Severe. Example: A horrible, pounding headache that clears up at home with rest and water = SEVERE intensity, yet NON-SERIOUS legally.',
      halfW - 10
    ),
    MARGIN + halfW + 8.5,
    y + 20.5
  );

  y += 49;
  drawConceptCard(
    doc,
    MARGIN,
    y,
    halfW,
    49,
    'Expectedness (SmPC / IB / CCSI)',
    'Tab 5 - Lookup',
    'Answers ONE question: "Is this side effect ALREADY listed in the drug\'s official warning document?" In the dashboard, students open the SmPC tab on the left pane. Listed there = Expected. Not listed = Unexpected (higher regulatory urgency).',
    'Checking the warranty manual before repairing a phone: is this exact defect already mentioned inside?',
    C_AMBER
  );

  drawConceptCard(
    doc,
    MARGIN + halfW + 6,
    y,
    halfW,
    49,
    'Causality (WHO-UMC & Naranjo)',
    'Tab 5 - Judgment',
    'Estimates how likely the drug actually caused the event. WHO-UMC picks a bucket (Certain, Probable, Possible, Unlikely). Naranjo is a 10-question Yes/No point scorecard that calculates a likelihood number automatically.',
    'Like a detective rating the evidence: "Coincidence" vs "Possible suspect" vs "Caught red-handed."',
    C_GREEN
  );

  y += 54;
  drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'Dechallenge & Rechallenge (Key Causality Clues)',
    'Dechallenge: The doctor STOPS the suspect drug — did the side effect improve? (Yes = Positive Dechallenge, stronger link.)  |  Rechallenge: The doctor RESTARTS the same drug later — did the side effect come back? (Yes = Positive Rechallenge, very strong proof, though doctors only restart when medically safe.)',
    C_LIGHT,
    C_INK
  );

  drawFooter(doc, 3);

  // =========================================================================
  // PAGE 4: SECTION 3 - MEDDRA & WHODRUG VISUAL DIAGRAMS
  // =========================================================================
  doc.addPage();
  y = drawPageHeader(
    doc,
    'Section 03  |  Medical Dictionaries (Tab 4)',
    'MedDRA Hierarchy & WHODrug Product Coding',
    'Why safety teams cannot rely on free-text typing — and how your new interactive lookup & validator protects global data quality.'
  );

  // Analogy intro
  y = drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'The Problem Dictionaries Solve',
    'If Doctor A writes "stomach pain", Doctor B writes "epigastric discomfort", and Patient C says "belly ache", a computer sees 3 separate events of 1 person each and misses a dangerous trend. MedDRA groups all of them into ONE standard term so safety teams instantly see "3 cases of the same problem."',
    C_SKY_TINT,
    C_SKY_DARK
  );

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  setColor(doc, C_INK);
  doc.text('Visual Guide: The 5-Level MedDRA Hierarchy (Broadest to Exact)', MARGIN, y);
  y += 5;

  const levels = [
    {
      code: 'SOC',
      name: 'System Organ Class (Top Folder)',
      ex: 'Example: Gastrointestinal disorders',
      note: 'Broadest body-system grouping (27 total in real MedDRA)',
      indent: 0,
      highlight: false,
    },
    {
      code: 'HLGT',
      name: 'High Level Group Term',
      ex: 'Example: Gastrointestinal haemorrhagic disorders',
      note: 'Big sub-category grouping similar conditions together',
      indent: 8,
      highlight: false,
    },
    {
      code: 'HLT',
      name: 'High Level Term',
      ex: 'Example: Gastrointestinal haemorrhages',
      note: 'Tighter clinical family (helps narrow searches in Tab 4)',
      indent: 16,
      highlight: false,
    },
    {
      code: 'PT',
      name: 'Preferred Term  *  PRIMARY ANALYSIS LEVEL',
      ex: 'Example: Gastrointestinal haemorrhage  (SIM-10017947)',
      note: 'Official standard term used for counting cases, signals & regulatory reports',
      indent: 24,
      highlight: true,
    },
    {
      code: 'LLT',
      name: 'Lowest Level Term (Verbatim Match)',
      ex: 'Example: GI bleed',
      note: 'Closest match to what the doctor or patient literally wrote',
      indent: 32,
      highlight: false,
    },
  ];

  levels.forEach((lv, i) => {
    const bx = MARGIN + lv.indent;
    const bw = CONTENT_W - lv.indent;
    const bh = lv.highlight ? 16.5 : 14;

    setFill(doc, lv.highlight ? C_SKY_TINT : C_WHITE);
    setStroke(doc, lv.highlight ? C_SKY_DARK : C_BORDER);
    doc.setLineWidth(lv.highlight ? 0.65 : 0.3);
    doc.roundedRect(bx, y, bw, bh, 2, 2, 'FD');

    // Badge box
    setFill(doc, lv.highlight ? C_SKY_DARK : C_BG_DARK);
    doc.roundedRect(bx + 2.5, y + 2.5, 16, bh - 5, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    setColor(doc, C_WHITE);
    doc.text(lv.code, bx + 10.5, y + bh / 2 + 1.2, { align: 'center' });

    // Text
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    setColor(doc, lv.highlight ? C_SKY_DARK : C_INK);
    doc.text(lv.name, bx + 22, y + 5.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.7);
    setColor(doc, C_BODY);
    doc.text(lv.ex, bx + 22, y + 10);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    setColor(doc, C_MUTED);
    doc.text(lv.note, bx + 22, y + (lv.highlight ? 14 : 12.6));

    // Connector line to next level
    if (i < levels.length - 1) {
      setStroke(doc, C_SKY_DARK);
      doc.setLineWidth(0.35);
      doc.line(bx + 10.5, y + bh, bx + 10.5, y + bh + 1.4);
      doc.line(bx + 10.5, y + bh + 1.4, bx + 18.5, y + bh + 1.4);
    }

    y += bh + 2.5;
  });

  y += 2;
  // Why Validation Matters
  y = drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'What the Live SOC / PT / LLT Validator Checks in Tab 4',
    'Putting a liver lab issue under "Cardiac disorders" corrupts safety statistics. The new validator checks 4 links in real time: (1) Verbatim event entered, (2) LLT rolls up to the selected PT, (3) PT maps to its primary SOC, and (4) Dictionary code matches PT. Red/rose = mismatch (with a 1-click Auto-Align fix). Green = valid 5-level chain.',
    C_GREEN_TINT,
    C_GREEN
  );

  y += 6;
  // WHODrug Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  setColor(doc, C_INK);
  doc.text('WHODrug & ATC Codes: One Medicine, Many Brand Names', MARGIN, y);
  y += 5;

  setFill(doc, C_LIGHT);
  setStroke(doc, C_BORDER);
  doc.roundedRect(MARGIN, y, CONTENT_W, 38, 2.5, 2.5, 'FD');

  // 3 brand boxes -> arrow -> ingredient -> arrow -> ATC
  const bW = 42;
  const brands = [
    ['Dolo 650 (India)', 'Brand on box'],
    ['Tylenol (USA)', 'Brand on box'],
    ['Panadol (UK)', 'Brand on box'],
  ];
  brands.forEach(([b, sub], idx) => {
    const by = y + 4.5 + idx * 10;
    setFill(doc, C_WHITE);
    setStroke(doc, C_BORDER);
    doc.roundedRect(MARGIN + 5, by, bW, 8.2, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    setColor(doc, C_INK);
    doc.text(b, MARGIN + 8, by + 5.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.4);
    setColor(doc, C_MUTED);
    doc.text(sub, MARGIN + bW + 2.5, by + 5.1, { align: 'right' });
  });

  // Arrow 1
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  setColor(doc, C_SKY_DARK);
  doc.text('-->', MARGIN + 50.5, y + 20.5);

  // Active Ingredient box
  setFill(doc, C_SKY_TINT);
  setStroke(doc, C_SKY_DARK);
  doc.setLineWidth(0.5);
  doc.roundedRect(MARGIN + 60, y + 10, 50, 18, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  setColor(doc, C_SKY_DARK);
  doc.text('ACTIVE INGREDIENT', MARGIN + 85, y + 15.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  setColor(doc, C_INK);
  doc.text('Paracetamol', MARGIN + 85, y + 21, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  setColor(doc, C_MUTED);
  doc.text('(Acetaminophen)', MARGIN + 85, y + 25.2, { align: 'center' });

  // Arrow 2
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  setColor(doc, C_SKY_DARK);
  doc.text('-->', MARGIN + 113.5, y + 20.5);

  // ATC Code box
  setFill(doc, C_BG_DARK);
  doc.roundedRect(MARGIN + 123, y + 7, 52, 24, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  setColor(doc, C_SKY);
  doc.text('ATC CATEGORY CODE', MARGIN + 149, y + 13, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  setColor(doc, C_WHITE);
  doc.text('N02BE01', MARGIN + 149, y + 20, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  setColor(doc, [203, 213, 225]);
  doc.text('N = Nervous System (Pain)', MARGIN + 149, y + 25.2, { align: 'center' });
  doc.text('Route: Oral | Tablet', MARGIN + 149, y + 28.6, { align: 'center' });

  y += 45;
  drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'Why Codes Start with "SIM-" and "WDS-" in Your App',
    'Official MedDRA and WHODrug databases require expensive annual corporate licenses for every seat. Arzon Vigilance Lab uses SIM- (for MedDRA) and WDS- (for WHODrug) prefixes so students practice the exact same real-world lookup logic and hierarchy checks without misrepresenting licensed vendor codes.',
    C_AMBER_TINT,
    C_AMBER
  );

  drawFooter(doc, 4);

  // =========================================================================
  // PAGE 5: SECTION 4 - LITERATURE, REPORTING & QUALITY TERMS
  // =========================================================================
  doc.addPage();
  y = drawPageHeader(
    doc,
    'Section 04  |  Core Terminology (Part B)',
    'Literature Screening, Reporting, QC & Operations',
    'Plain-English translations for the concepts inside Tab 8, Literature Desk (Project 1), PV Ops & Quality (Project 2), and Signal Lab.'
  );

  drawConceptCard(
    doc,
    MARGIN,
    y,
    halfW,
    43,
    'Boolean Search (AND / OR / NOT)',
    'Literature Desk',
    'Logical search shortcuts used to build reproducible medical library queries. AND = must contain both words (narrows results). OR = either synonym counts (widens results). NOT = exclude unrelated topics.',
    'Shopping filter: "Shoes AND Black AND (Running OR Jogging) NOT Kids." Same exact logic for drug reports!'
  );

  drawConceptCard(
    doc,
    MARGIN + halfW + 6,
    y,
    halfW,
    43,
    'PubMed / Embase / Indian J Pharmacol',
    'Literature Desk',
    'Real-world global medical journal databases where PV analysts check published case reports weekly. Your dashboard simulates clean excerpts from these sources so students learn screening without paid API subscriptions.',
    'Like Google Search, except specifically for peer-reviewed doctor and hospital journals worldwide.'
  );

  y += 47;
  drawConceptCard(
    doc,
    MARGIN,
    y,
    halfW,
    42,
    'CIOMS-I & PvPI ADR Form',
    'Intake Forms',
    'Standardized paper/PDF report templates doctors and companies use to submit drug safety incidents. PvPI is India\'s national drug safety program managed with CDSCO.',
    'Just like a standard tax form — every box sits in the same place so reviewers find facts fast.'
  );

  drawConceptCard(
    doc,
    MARGIN + halfW + 6,
    y,
    halfW,
    42,
    'ICH E2B(R3) XML',
    'Tab 8 - Output',
    'An international computer-readable file format allowing hospitals, pharma companies, and regulators across countries to automatically exchange ICSR case data without re-typing.',
    'Like a universal PDF/invoice format that lets two different accounting apps read each other effortlessly.'
  );

  y += 47;
  // QC Tiers Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  setColor(doc, C_INK);
  doc.text('QC (Quality Control) Error Tiers in Project 2', MARGIN, y);
  y += 4.5;

  const tiers: [string, string, string, RGB, RGB][] = [
    [
      'CRITICAL',
      'Changes legal decision, validity, seriousness, Day Zero, or causes a missed regulatory deadline.',
      'Example: Marking a hospitalized patient as Non-Serious.',
      C_ROSE_TINT,
      C_ROSE,
    ],
    [
      'MAJOR',
      'Wrong dictionary coding or missing important clinical/lab details that weaken medical review.',
      'Example: Coding "GI bleed" under Heart SOC or omitting dose.',
      C_AMBER_TINT,
      C_AMBER,
    ],
    [
      'MINOR',
      'Small spelling, spacing, or formatting slip that does not alter the clinical or legal meaning.',
      'Example: Minor typo in non-critical comment field.',
      C_SKY_TINT,
      C_SKY_DARK,
    ],
  ];

  tiers.forEach(([tier, desc, ex, bg, ac]) => {
    setFill(doc, bg);
    setStroke(doc, ac);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y, CONTENT_W, 13.8, 1.8, 1.8, 'FD');

    setFill(doc, ac);
    doc.roundedRect(MARGIN + 3, y + 3.2, 22, 7.2, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    setColor(doc, C_WHITE);
    doc.text(tier, MARGIN + 14, y + 7.9, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.1);
    setColor(doc, C_INK);
    doc.text(desc, MARGIN + 29, y + 5.9);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    setColor(doc, C_BODY);
    doc.text(ex, MARGIN + 29, y + 10.6);

    y += 16.2;
  });

  y += 2;
  drawConceptCard(
    doc,
    MARGIN,
    y,
    halfW,
    43,
    'SLA & Reconciliation',
    'Operations',
    'SLA (Service Level Agreement): Internal turnaround target to finish cases ahead of the legal deadline. Reconciliation: Comparing two lists to guarantee zero emails or partner reports were accidentally dropped.',
    'Like a restaurant kitchen timer (SLA) plus counting receipts against orders at closing time (Reconciliation).'
  );

  drawConceptCard(
    doc,
    MARGIN + halfW + 6,
    y,
    halfW,
    43,
    'CAPA (Corrective & Preventive Action)',
    'Quality System',
    'When a mistake happens, teams document TWO things: Correction (fix today\'s error immediately) and Preventive Action (change the process so nobody repeats it next month).',
    'Mopping up spilled water is Correction. Fixing the leaky pipe underneath is Preventive Action.',
    C_GREEN
  );

  y += 47.5;
  drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'Bonus Terms You May Hear in Senior Meetings (Signal & Aggregate Safety)',
    'Signal Detection (PRR / ROR): Simple math ratios checking whether a side effect shows up unusually often for Drug X compared to all other drugs.  |  RMP (Risk Management Plan): Company\'s roadmap to monitor known risks.  |  PSUR / PBRER / DSUR: Big periodic safety report cards sent to regulators every 6-12 months summarizing all data.',
    C_LIGHT,
    C_INK
  );

  drawFooter(doc, 5);

  // =========================================================================
  // PAGE 6: SECTION 5 - STEP-BY-STEP DASHBOARD WALKTHROUGH
  // =========================================================================
  doc.addPage();
  y = drawPageHeader(
    doc,
    'Section 05  |  Dashboard Walkthrough',
    'Step-by-Step Process on Arzon Vigilance Lab',
    'Exact click-by-click flow from signing in to completing all 8 ICSR Workbench tabs, with unlock rules and common beginner mistakes.'
  );

  // Unlock Rules Banner
  const boxW = (CONTENT_W - 8) / 3;
  const gates = [
    ['STAGE 1: 12-WEEK TASK', '2 of 3 Cases Pass', 'Score >=60% on 2 cases per week to unlock the next week (1 case is optional practice).', C_SKY_DARK],
    ['PROJECT 1: LITERATURE', 'Unlocks After Week 6', 'Screen all 12 short medical journal articles to unlock Project 2.', C_GREEN],
    ['PROJECT 2: OPS & EXAM', '12/12 Articles Done', 'Finish SLA/QC/CAPA tasks, then complete Final Exam & Viva Prep.', C_AMBER],
  ] as [string, string, string, RGB][];

  gates.forEach(([k, big, desc, col], i) => {
    const gx = MARGIN + i * (boxW + 4);
    setFill(doc, C_BG_DARK);
    doc.roundedRect(gx, y, boxW, 25, 2, 2, 'F');
    setFill(doc, col);
    doc.rect(gx, y, boxW, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    setColor(doc, C_SKY);
    doc.text(k, gx + 4, y + 7.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    setColor(doc, C_WHITE);
    doc.text(big, gx + 4, y + 13.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    setColor(doc, [203, 213, 225]);
    doc.text(doc.splitTextToSize(desc, boxW - 8), gx + 4, y + 18.2);
  });

  y += 32;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.8);
  setColor(doc, C_INK);
  doc.text('Inside ICSR Workbench: The 8 Tabs (Left Pane Shows Source, SmPC & Clock)', MARGIN, y);
  y += 4.5;

  const tabCols = [MARGIN, MARGIN + 29, MARGIN + 114];
  const tabWidths = [29, 85, CONTENT_W - 114];

  setFill(doc, C_BG_DARK);
  doc.rect(MARGIN, y, CONTENT_W, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  setColor(doc, C_WHITE);
  doc.text('TAB NAME', tabCols[0] + 3, y + 5.3);
  doc.text('WHAT TO DO HERE', tabCols[1] + 3, y + 5.3);
  doc.text('COMMON MISTAKE TO AVOID', tabCols[2] + 3, y + 5.3);
  y += 8;

  const eightTabs = [
    ['1. Validity', 'Check which of the 4 minimum criteria exist in the Source email/form. Mark Valid or Invalid and enter the exact Day Zero date.', 'Using the date the student opened the app instead of the source receipt date.'],
    ['2. Duplicate', 'Compare patient initials, age/sex, drug, onset date, and reporter against the existing database candidates shown.', 'Skipping duplicate check and logging the same patient twice.'],
    ['3. Data Entry', 'Copy facts cleanly: patient age/sex, reporter, drug name, dose, route, dates, lab tests with units, and verbatim event wording.', 'Leaving units out of lab values or inventing missing dates.'],
    ['4. Coding', 'Open MedDRA Lookup: filter by SOC/HLT, check the 5-level path, apply, and verify Validator turns GREEN. Switch to WHODrug: confirm active ingredient, ATC & route.', 'Applying a mismatched SOC/PT/LLT chain or ignoring the red validator alert.'],
    ['5. Assessment', 'Pick Seriousness vs Severity separately. Check Expectedness against the left SmPC tab. Fill Dechallenge, WHO-UMC & 10-item Naranjo.', 'Confusing "Severe pain" with "Serious" or skipping the SmPC tab check.'],
    ['6. Narrative', 'Write a short, objective, date-ordered story: who took what, when, test findings, doctor actions, and final outcome.', 'Writing dramatic opinions or adding facts absent from the source report.'],
    ['7. Follow-Up', 'Spot missing facts (e.g., lab baseline, stop date, OTC meds) and write specific, polite questions for the reporter.', 'Writing vague notes like "Please send more details."'],
    ['8. QC & XML', 'Check every box in the reconciliation list, hit Submit for Grading, review feedback, and inspect the generated E2B(R3) XML.', 'Submitting before checking Tab 4 validator & date consistency.'],
  ];

  eightTabs.forEach(([tName, doWhat, mistake], idx) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const l1 = doc.splitTextToSize(doWhat, tabWidths[1] - 5);
    const l2 = doc.splitTextToSize(mistake, tabWidths[2] - 5);
    const rh = Math.max(15.5, Math.max(l1.length, l2.length) * 3.7 + 5.5);

    setFill(doc, idx % 2 === 0 ? C_WHITE : C_LIGHT);
    setStroke(doc, C_BORDER);
    doc.setLineWidth(0.2);
    doc.rect(MARGIN, y, CONTENT_W, rh, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    setColor(doc, C_SKY_DARK);
    doc.text(tName, tabCols[0] + 3, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    setColor(doc, C_BODY);
    doc.text(l1, tabCols[1] + 3, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    setColor(doc, C_ROSE);
    doc.text(l2, tabCols[2] + 3, y + 5.5);

    y += rh;
  });

  y += 7;
  // Remaining sidebar items
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  setColor(doc, C_INK);
  doc.text('What Happens in the Other Sidebar Tabs', MARGIN, y);
  y += 4.5;

  const sideItems = [
    ['Overview', 'Personal progress snapshot: unlocked week, passed cases, competencies & quick jump links.'],
    ['Literature Desk', 'Read 12 short articles in the wide panel. Choose Include vs Exclude, add rationale & submit.'],
    ['PV Ops & Quality', 'Track mock case deadlines (SLAs), classify QC errors, write CAPA plans & shift handover.'],
    ['Exam & Signal Lab', 'Take the randomized timed regulatory quiz, review signal awareness & Viva Prep items.'],
    ['Platform Guide', 'Fast orientation & searchable acronym table built specifically for pharma graduates.'],
  ];

  sideItems.forEach(([label, desc]) => {
    setFill(doc, C_LIGHT);
    setStroke(doc, C_BORDER);
    doc.roundedRect(MARGIN, y, CONTENT_W, 9.2, 1.4, 1.4, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    setColor(doc, C_INK);
    doc.text(label, MARGIN + 4, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.7);
    setColor(doc, C_BODY);
    doc.text(desc, MARGIN + 36, y + 6);
    y += 10.6;
  });

  drawFooter(doc, 6);

  // =========================================================================
  // PAGE 7: SECTION 6 - EVALUATION RUBRIC & FOUNDER CHECKLIST
  // =========================================================================
  doc.addPage();
  y = drawPageHeader(
    doc,
    'Section 06  |  Founder & Admin Playbook',
    'How to Spot Strong Students & Launch Smoothly',
    'You do not need a pharmacy degree to review student readiness or manage cohorts inside the Admin Portal.'
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  setColor(doc, C_INK);
  doc.text('4 Fast Signals of a Job-Ready Drug Safety Associate', MARGIN, y);
  y += 5;

  const signals = [
    [
      '01',
      'Clean Intake & Assessment Habits',
      'Strong students consistently nail Tab 1 (Day Zero + 4 valid criteria) and Tab 5 (never confusing Severe intensity with legally Serious, and checking the SmPC tab before answering Expectedness).',
      'Red flag: Repeatedly rushing Tab 1 or guessing Expectedness without checking the label.',
    ],
    [
      '02',
      'Green Coding Validation Every Time',
      'In Tab 4, both MedDRA and WHODrug validators show Valid (green). They select the right active ingredient, ATC class, and route rather than blindly clicking the top search result.',
      'Red flag: Submitting cases with mismatched SOC/PT/LLT or blank WHODrug codes.',
    ],
    [
      '03',
      'Objective, Fact-Only Narratives',
      'Good narratives read like calm, date-ordered news reports: who took what, when, exact lab numbers with units, action taken, and outcome. Zero dramatic words or guesses.',
      'Red flag: Inventing explanations or writing long emotional paragraphs.',
    ],
    [
      '04',
      'Specific Follow-Up & CAPA Notes',
      'Weak answers say "Need more info" or "Be careful next time." Strong answers say "Request baseline ALT/AST dates & OTC meds" or "Add automated Day-10 SLA alert to tracker."',
      'Red flag: Copy-pasting generic one-line notes across every case.',
    ],
  ];

  signals.forEach(([num, sTitle, good, bad]) => {
    setFill(doc, C_WHITE);
    setStroke(doc, C_BORDER);
    doc.roundedRect(MARGIN, y, CONTENT_W, 22.5, 2, 2, 'FD');

    setFill(doc, C_SKY_DARK);
    doc.roundedRect(MARGIN + 3.5, y + 3.5, 11, 7.5, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    setColor(doc, C_WHITE);
    doc.text(num, MARGIN + 9, y + 8.6, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    setColor(doc, C_INK);
    doc.text(sTitle, MARGIN + 18, y + 7.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.7);
    setColor(doc, C_BODY);
    doc.text(doc.splitTextToSize(good, CONTENT_W - 23), MARGIN + 18, y + 12.2);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.2);
    setColor(doc, C_ROSE);
    doc.text(bad, MARGIN + 18, y + 19.8);

    y += 25;
  });

  y += 4;
  // Program Grading Weights
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  setColor(doc, C_INK);
  doc.text('Program Weighted Score Breakdown (100%)', MARGIN, y);
  y += 4.5;

  const weights: [string, number, RGB][] = [
    ['ICSR Case Processing Practical (12-Week Task)', 35, C_SKY_DARK],
    ['PV Operations & Quality Project (Project 2)', 20, C_GREEN],
    ['PV Knowledge & Regulatory Timed Exam', 15, C_AMBER],
    ['Literature Surveillance Project (Project 1)', 15, [59, 130, 246]],
    ['Technical Viva, Communication & Docs', 15, [100, 116, 139]],
  ];

  weights.forEach(([label, pct, col]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    setColor(doc, C_INK);
    doc.text(label, MARGIN, y + 3.6);
    doc.setFont('helvetica', 'bold');
    doc.text(`${pct}%`, MARGIN + 92, y + 3.6, { align: 'right' });

    setFill(doc, C_LIGHT);
    doc.roundedRect(MARGIN + 96, y + 0.5, CONTENT_W - 96, 4.2, 1, 1, 'F');
    setFill(doc, col);
    doc.roundedRect(MARGIN + 96, y + 0.5, ((CONTENT_W - 96) * pct) / 40, 4.2, 1, 1, 'F');
    y += 7.5;
  });

  y += 4.5;
  // Pre-launch checklist box
  setFill(doc, C_BG_DARK);
  doc.roundedRect(MARGIN, y, CONTENT_W, 47.5, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  setColor(doc, C_SKY);
  doc.text('FOUNDER PRE-LAUNCH CHECKLIST', MARGIN + 7, y + 8);

  const checks = [
    '1. Upload your 6 original photos into the Recognition section on the landing page.',
    '2. Paste any additional verified Google reviews you want scrolling in the carousel.',
    '3. Build the Certificate ID Claim & Generation page when you are ready.',
    '4. Test 1 full student flow with a second email: Sign up -> Admin Approve -> Week 1 -> Submit.',
    '5. When switching to your custom domain later, add it under Firebase Auth -> Authorized Domains.',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  setColor(doc, [226, 232, 240]);
  checks.forEach((line, i) => {
    doc.text(line, MARGIN + 7, y + 15 + i * 5.8);
  });

  y += 52.5;
  drawCallout(
    doc,
    MARGIN,
    y,
    CONTENT_W,
    'Need to Refresh or Re-Download This PDF Anytime?',
    'This handbook is permanently available inside your Admin Portal via the "Non-Pharma Guide (PDF)" button in the top-right header. Only approved Admins and Super Admins see it — students get the streamlined Platform Guide instead.',
    C_SKY_TINT,
    C_SKY_DARK
  );

  drawFooter(doc, 7);

  return doc;
}

export function downloadNonPharmaGuidePdf(): void {
  const doc = buildNonPharmaGuideDoc();
  doc.save('Arzon_Vigilance_Lab_Non_Pharma_Guide.pdf');
}
