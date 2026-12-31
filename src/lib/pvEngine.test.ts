import assert from 'node:assert/strict';
import test from 'node:test';
import { SYNTHETIC_CASES } from '../data/cases.ts';
import { SIMULATED_MEDDRA, SIMULATED_WHODRUG } from '../data/dictionaries.ts';
import { LITERATURE_ABSTRACTS, SIGNAL_SCENARIOS } from '../data/literatureAndQuiz.ts';
import { QUIZ_QUESTION_BANK } from '../data/quizBank.ts';
import type { CaseWorkRecord } from '../types/pv.ts';
import {
  addDays,
  calculateDisproportionality,
  computeLiteraturePoints,
  computeNaranjoScore,
  computeOpsPoints,
  computeWeekUnlockStatus,
  createBlankIcsrPayload,
  generateE2bR3TrainingXml,
  gradeIcsrSubmission,
  resolvePreservedCaseScore,
  safeSerializeJson,
} from './pvEngine.ts';
import {
  buildShuffledExam,
  computeElapsedSeconds,
  computeRemainingSeconds,
  EXAM_QUESTION_COUNT,
} from './quizEngine.ts';
import { paginateWithCursor } from './pagination.ts';

test('SYNTHETIC_CASES has 33 unique cases spanning Weeks 1-12', () => {
  assert.equal(SYNTHETIC_CASES.length, 33);
  const ids = new Set(SYNTHETIC_CASES.map((c) => c.id));
  assert.equal(ids.size, 33);
  for (let w = 1; w <= 12; w++) {
    assert.ok(SYNTHETIC_CASES.filter((c) => c.weekNumber === w).length >= 1, `Missing cases for Week ${w}`);
  }
});

test('All valid cases reference existing MedDRA and WHODrug entries and pass gold grading', () => {
  for (const c of SYNTHETIC_CASES) {
    const p = createBlankIcsrPayload(c);
    p.hasPatient = c.gold.hasPatient;
    p.hasReporter = c.gold.hasReporter;
    p.hasProduct = c.gold.hasProduct;
    p.hasEvent = c.gold.hasEvent;
    p.isValidIcsr = c.gold.isValidIcsr ? 'yes' : 'no';
    if (!c.gold.isValidIcsr) {
      p.dayZero = '';
      p.followUpNeeded = 'yes';
      p.followUpQuestions = 'Please provide patient initials, reporter contact, and exact product name.';
    } else {
      assert.ok(
        SIMULATED_MEDDRA.some((m) => m.code === c.gold.primaryPtCode || m.pt.toLowerCase() === c.gold.primaryPtTerm.toLowerCase()),
        `Missing MedDRA for ${c.id}`
      );
      const needle = c.gold.suspectActive.split('/')[0].trim().toLowerCase();
      assert.ok(
        SIMULATED_WHODRUG.some((d) => d.activeIngredient.toLowerCase().includes(needle) || d.tradeName.toLowerCase().includes(needle)),
        `Missing WHODrug for ${c.id}`
      );
      p.dayZero = c.gold.dayZero;
      p.duplicateReviewed = true;
      p.isDuplicate = c.gold.isDuplicate ? 'yes' : 'no';
      p.duplicateOfId = c.gold.duplicateOfId || '';
      p.patientAge = c.gold.patientAge;
      p.patientSex = c.gold.patientSex;
      p.suspectActiveIngredient = c.gold.suspectActive;
      p.drugStartDate = c.gold.drugStartDate;
      p.eventOnsetDate = c.gold.eventOnsetDate;
      p.meddraPt = c.gold.primaryPtTerm;
      p.meddraPtCode = c.gold.primaryPtCode;
      p.isSerious = c.gold.isSerious ? 'yes' : 'no';
      p.seriousnessCriteria = [...c.gold.seriousnessCriteria];
      p.expectedness = c.gold.expectedness;
      p.reportingTimelineDays = String(c.gold.reportingTimelineDays) as typeof p.reportingTimelineDays;
      p.whoUmc = c.gold.whoUmc;
      const target = Math.round((c.gold.naranjoExpectedRange[0] + c.gold.naranjoExpectedRange[1]) / 2);
      p.naranjoAnswers = { q1: 'yes', q2: 'yes', q3: 'yes', q4: 'dk', q5: 'no', q6: 'dk', q7: 'dk', q8: 'dk', q9: 'dk', q10: 'yes' };
      const nar = computeNaranjoScore(p.naranjoAnswers);
      if (nar.total < c.gold.naranjoExpectedRange[0] || nar.total > c.gold.naranjoExpectedRange[1]) {
        p.naranjoAnswers = { q1: 'dk', q2: 'dk', q3: 'dk', q4: 'dk', q5: 'dk', q6: 'dk', q7: 'dk', q8: 'dk', q9: 'dk', q10: 'dk' };
        if (target >= 1) p.naranjoAnswers.q1 = 'yes';
        if (target >= 3) p.naranjoAnswers.q2 = 'yes';
        if (target >= 5) p.naranjoAnswers.q5 = 'no';
        if (target >= 6) p.naranjoAnswers.q3 = 'yes';
        if (target >= 7) p.naranjoAnswers.q10 = 'yes';
        if (target >= 9) p.naranjoAnswers.q4 = 'yes';
      }
      p.narrative = `${c.gold.narrativeKeywords.join(' ')} `.padEnd(140, 'clinical detail ');
      p.qcChecklist = p.qcChecklist.map((q) => ({ ...q, checked: true }));
    }
    const res = gradeIcsrSubmission(c, p);
    assert.ok(res.accuracyScore >= 90, `${c.id} accuracy ${res.accuracyScore} < 90`);
    assert.equal(res.criticalErrors.length, 0, `${c.id} had critical errors`);
  }
});

test('QUIZ_QUESTION_BANK and buildShuffledExam are valid and deterministic', () => {
  assert.equal(QUIZ_QUESTION_BANK.length, 360);
  const ids = new Set(QUIZ_QUESTION_BANK.map((q) => q.id));
  assert.equal(ids.size, 360);
  for (const q of QUIZ_QUESTION_BANK) {
    assert.ok(q.options.length >= 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
  }
  const e1 = buildShuffledExam(QUIZ_QUESTION_BANK, 'u1::1::100', EXAM_QUESTION_COUNT);
  const e2 = buildShuffledExam(QUIZ_QUESTION_BANK, 'u1::1::100', EXAM_QUESTION_COUNT);
  assert.equal(e1.length, 25);
  assert.deepEqual(e1, e2);
});

test('LITERATURE_ABSTRACTS has 12 unique articles', () => {
  assert.equal(LITERATURE_ABSTRACTS.length, 12);
  assert.equal(new Set(LITERATURE_ABSTRACTS.map((a) => a.id)).size, 12);
});

test('computeWeekUnlockStatus enforces sequential gating and admin override', () => {
  const init = computeWeekUnlockStatus({}, SYNTHETIC_CASES, false);
  assert.equal(init.unlockedWeek, 1);
  assert.equal(init.weekProgress[2].unlocked, false);
  const w1Pass: Record<string, CaseWorkRecord> = {};
  for (const c of SYNTHETIC_CASES.filter((x) => x.weekNumber === 1).slice(0, 2)) {
    w1Pass[c.id] = {
      caseId: c.id,
      ownerId: 'u1',
      status: 'graded',
      isFinalExam: false,
      accuracyScore: 60,
      criticalErrorCount: 0,
      payload: createBlankIcsrPayload(c),
    };
  }
  const afterW1 = computeWeekUnlockStatus(w1Pass, SYNTHETIC_CASES, false);
  assert.equal(afterW1.unlockedWeek, 2);
  assert.equal(afterW1.weekProgress[2].unlocked, true);
  assert.equal(afterW1.weekProgress[3].unlocked, false);
  const withOverride = computeWeekUnlockStatus({}, SYNTHETIC_CASES, false, 6);
  assert.equal(withOverride.unlockedWeek, 6);
  assert.equal(withOverride.weekProgress[6].unlocked, true);
});

test('calculateDisproportionality, generateE2bR3TrainingXml, and addDays handle edge cases', () => {
  const z = calculateDisproportionality(0, 0, 0, 0);
  assert.ok(Number.isFinite(z.prr) && Number.isFinite(z.ror) && Number.isFinite(z.chiSquare));
  assert.equal(z.isStatisticalSignal, false);
  const sig = calculateDisproportionality(12, 80, 10, 900);
  assert.equal(sig.isStatisticalSignal, true);
  const c = SYNTHETIC_CASES[0];
  const p = createBlankIcsrPayload(c);
  p.narrative = '<script>alert("xss")</script> & "test"';
  const xml = generateE2bR3TrainingXml(c, p);
  assert.ok(!xml.includes('<script>'));
  assert.ok(xml.includes('&lt;script&gt;'));
  assert.equal(addDays('2026-12-01', 15), '2026-12-16');
  assert.equal(addDays('', 15), '—');
});

test('safeSerializeJson serializes valid payloads and rejects oversized payloads instead of corrupting JSON', () => {
  const ok = safeSerializeJson({ a: 1, b: 'hello' }, 100);
  assert.deepEqual(JSON.parse(ok), { a: 1, b: 'hello' });
  assert.throws(() => safeSerializeJson({ big: 'x'.repeat(200) }, 100), /storage limit/);
});

test('Blank untouched and wrongly-marked-valid invalid ICSR submissions never pass the 60% unlock threshold', () => {
  for (const c of SYNTHETIC_CASES) {
    const res = gradeIcsrSubmission(c, createBlankIcsrPayload(c));
    assert.ok(res.accuracyScore < 60, `${c.id} blank payload scored ${res.accuracyScore}%`);
    assert.ok(res.criticalErrors.length >= 1, `${c.id} blank payload had 0 critical errors`);

    if (!c.gold.isValidIcsr) {
      const wrongYes = createBlankIcsrPayload(c);
      wrongYes.isValidIcsr = 'yes';
      const wrongRes = gradeIcsrSubmission(c, wrongYes);
      assert.equal(wrongRes.accuracyScore, 0, `${c.id} wrong 'yes' scored ${wrongRes.accuracyScore}%`);
      assert.equal(wrongRes.criticalErrors.length, 3, `${c.id} wrong 'yes' should have 3 critical errors (isValidIcsr, dayZero, followUp)`);
    }
  }
});

test('PV-CASE-106 invalid case blocks bare-No and junk follow-up bypasses', () => {
  const invalidCase = SYNTHETIC_CASES.find((c) => c.id === 'PV-CASE-106');
  assert.ok(invalidCase);

  const blankRes = gradeIcsrSubmission(invalidCase, createBlankIcsrPayload(invalidCase));
  assert.equal(blankRes.accuracyScore, 0);

  const justNo = createBlankIcsrPayload(invalidCase);
  justNo.isValidIcsr = 'no';
  const justNoRes = gradeIcsrSubmission(invalidCase, justNo);
  assert.ok(justNoRes.accuracyScore < 60, `justNo scored ${justNoRes.accuracyScore}%`);
  assert.ok(justNoRes.criticalErrors.some((e) => e.field === 'followUp'));

  const junkFollowUp = createBlankIcsrPayload(invalidCase);
  junkFollowUp.isValidIcsr = 'no';
  junkFollowUp.followUpNeeded = 'yes';
  junkFollowUp.followUpQuestions = 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
  const junkRes = gradeIcsrSubmission(invalidCase, junkFollowUp);
  assert.ok(junkRes.criticalErrors.some((e) => e.field === 'followUp'));

  const validNo = createBlankIcsrPayload(invalidCase);
  validNo.isValidIcsr = 'no';
  validNo.followUpNeeded = 'yes';
  validNo.followUpQuestions = 'Please confirm patient initials, reporter contact details, and exact tablet name.';
  const validRes = gradeIcsrSubmission(invalidCase, validNo);
  assert.equal(validRes.accuracyScore, 100);
  assert.equal(validRes.criticalErrors.length, 0);
});

test('Seriousness criteria, combination active ingredients, and MedDRA PT+code pairs require exact matches', () => {
  const c101 = SYNTHETIC_CASES.find((c) => c.id === 'PV-CASE-101');
  assert.ok(c101);

  const p = createBlankIcsrPayload(c101);
  p.isValidIcsr = 'yes';
  p.dayZero = c101.gold.dayZero;
  p.duplicateReviewed = true;
  p.isDuplicate = c101.gold.isDuplicate ? 'yes' : 'no';
  p.isSerious = 'yes';
  p.seriousnessCriteria = [
    'Death',
    'Life-threatening',
    'Hospitalization',
    'Disability',
    'Congenital Anomaly',
    'Important Medical Event',
  ];
  p.suspectActiveIngredient = 'Amoxicillin';
  p.suspectDrugName = 'Amoxicillin 500mg';
  p.meddraPt = 'Headache';
  p.meddraPtCode = c101.gold.primaryPtCode;

  const res = gradeIcsrSubmission(c101, p);
  assert.equal(res.items.find((i) => i.field === 'seriousnessCriteria')?.passed, false);
  assert.equal(res.items.find((i) => i.field === 'suspectActive')?.passed, false);
  assert.equal(res.items.find((i) => i.field === 'meddraPt')?.passed, false);

  p.suspectActiveIngredient = 'Amoxicillin / Clavulanic acid';
  p.meddraPt = c101.gold.primaryPtTerm;
  p.seriousnessCriteria = [...c101.gold.seriousnessCriteria];
  const fixedRes = gradeIcsrSubmission(c101, p);
  assert.equal(fixedRes.items.find((i) => i.field === 'seriousnessCriteria')?.passed, true);
  assert.equal(fixedRes.items.find((i) => i.field === 'suspectActive')?.passed, true);
  assert.equal(fixedRes.items.find((i) => i.field === 'meddraPt')?.passed, true);
});

test('calculateDisproportionality sanitizes invalid inputs and preserves benchmark scenarios', () => {
  const edgeInputs: Array<[number, number, number, number]> = [
    [-5, -10, -2, -1],
    [0, 0, 0, 0],
    [5, 20, 0, 100],
    [Number.NaN, 10, 5, 50],
    [Number.POSITIVE_INFINITY, 10, 5, 50],
  ];
  for (const [a, b, c, d] of edgeInputs) {
    const out = calculateDisproportionality(a, b, c, d);
    for (const key of ['total', 'expectedA', 'prr', 'ror', 'rorCiLow', 'rorCiHigh', 'chiSquare'] as const) {
      assert.ok(Number.isFinite(out[key]) && out[key] >= 0, `${key} invalid for [${a},${b},${c},${d}]: ${out[key]}`);
    }
  }
  const [s1, s2, s3] = SIGNAL_SCENARIOS;
  const sig1 = calculateDisproportionality(s1.a, s1.b, s1.c, s1.d);
  assert.equal(sig1.prr, 24.5);
  assert.equal(sig1.chiSquare, 195.52);
  assert.equal(sig1.isStatisticalSignal, true);
  const sig2 = calculateDisproportionality(s2.a, s2.b, s2.c, s2.d);
  assert.equal(sig2.prr, 9.7);
  assert.equal(sig2.chiSquare, 120.45);
  assert.equal(sig2.isStatisticalSignal, true);
  const sig3 = calculateDisproportionality(s3.a, s3.b, s3.c, s3.d);
  assert.equal(sig3.prr, 0.77);
  assert.equal(sig3.chiSquare, 0.54);
  assert.equal(sig3.isStatisticalSignal, false);
});

test('computeLiteraturePoints and computeOpsPoints return consistent bounded scores', () => {
  assert.equal(computeLiteraturePoints({}, LITERATURE_ABSTRACTS), 0);
  const allCorrect: Record<string, { abstractId: string; decision: string }> = {};
  const allWrong: Record<string, { abstractId: string; decision: string }> = {};
  for (const a of LITERATURE_ABSTRACTS) {
    allCorrect[a.id] = { abstractId: a.id, decision: a.goldDecision };
    allWrong[a.id] = { abstractId: a.id, decision: a.goldDecision === 'exclude' ? 'include' : 'exclude' };
  }
  assert.equal(computeLiteraturePoints(allCorrect, LITERATURE_ABSTRACTS), 15);
  assert.equal(computeLiteraturePoints(allWrong, LITERATURE_ABSTRACTS), 6);

  assert.equal(computeOpsPoints(undefined), 0);
  assert.equal(
    computeOpsPoints({
      reconciliation: [{ reconciled: true }, { reconciled: true }],
      qcErrors: [{ status: 'Resolved' }],
      capas: [{ id: '1' }, { id: '2' }],
      handoverNotes: 'Completed end-of-week QA handover notes across all queues and CAPAs.',
    }),
    20
  );
  assert.equal(
    computeOpsPoints({
      reconciliation: [{ reconciled: false }],
      qcErrors: [{ status: 'Open' }],
      capas: [],
      handoverNotes: 'short',
    }),
    0
  );
});

test('QUIZ_QUESTION_BANK has 72 unique stems per category and 4 unique options per item', () => {
  const stems = new Set<string>();
  const categoryCounts = new Map<string, number>();
  for (const q of QUIZ_QUESTION_BANK) {
    assert.ok(!stems.has(q.question.trim().toLowerCase()), `Duplicate quiz stem: ${q.id}`);
    stems.add(q.question.trim().toLowerCase());
    assert.equal(q.options.length, 4, `${q.id} should have 4 options`);
    assert.equal(new Set(q.options.map((o) => o.trim().toLowerCase())).size, 4, `${q.id} has duplicate options`);
    categoryCounts.set(q.category, (categoryCounts.get(q.category) || 0) + 1);
  }
  assert.equal(categoryCounts.size, 5);
  for (const [cat, count] of categoryCounts) {
    assert.equal(count, 72, `${cat} expected 72 questions, got ${count}`);
  }
});

test('All valid SYNTHETIC_CASES match exact MedDRA code+PT pair and xmlEscape handles apostrophes', () => {
  for (const c of SYNTHETIC_CASES.filter((x) => x.gold.isValidIcsr)) {
    assert.ok(
      SIMULATED_MEDDRA.some(
        (m) => m.code === c.gold.primaryPtCode && m.pt.toLowerCase() === c.gold.primaryPtTerm.toLowerCase()
      ),
      `${c.id} MedDRA code/PT mismatch: ${c.gold.primaryPtCode} / ${c.gold.primaryPtTerm}`
    );
  }
  const c = SYNTHETIC_CASES[0];
  const p = createBlankIcsrPayload(c);
  p.narrative = `Patient's reaction <tag> & "quote"`;
  const xml = generateE2bR3TrainingXml(c, p);
  assert.ok(xml.includes('Patient&apos;s reaction &lt;tag&gt; &amp; &quot;quote&quot;'));
});

test('Blank meddraPtCode fails grading even when meddraPt text matches gold term', () => {
  const c101 = SYNTHETIC_CASES.find((c) => c.id === 'PV-CASE-101');
  assert.ok(c101);
  const p = createBlankIcsrPayload(c101);
  p.isValidIcsr = 'yes';
  p.dayZero = c101.gold.dayZero;
  p.meddraPt = c101.gold.primaryPtTerm;
  p.meddraPtCode = '';

  const res = gradeIcsrSubmission(c101, p);
  const meddraItem = res.items.find((i) => i.field === 'meddraPt');
  assert.ok(meddraItem);
  assert.equal(meddraItem.passed, false);

  p.meddraPtCode = c101.gold.primaryPtCode;
  const fixed = gradeIcsrSubmission(c101, p);
  assert.equal(fixed.items.find((i) => i.field === 'meddraPt')?.passed, true);
});

test('resolvePreservedCaseScore protects graded scores from draft saves and lower retries', () => {
  const existing = {
    status: 'graded' as const,
    accuracyScore: 84,
    criticalErrorCount: 0,
  };
  assert.deepEqual(resolvePreservedCaseScore(existing, 20, 4, false), {
    status: 'graded',
    accuracyScore: 84,
    criticalErrorCount: 0,
  });
  assert.deepEqual(resolvePreservedCaseScore(existing, 55, 2, true), {
    status: 'graded',
    accuracyScore: 84,
    criticalErrorCount: 0,
  });
  assert.deepEqual(resolvePreservedCaseScore(existing, 92, 0, true), {
    status: 'graded',
    accuracyScore: 92,
    criticalErrorCount: 0,
  });
  assert.deepEqual(resolvePreservedCaseScore(undefined, 40, 2, false), {
    status: 'draft',
    accuracyScore: 40,
    criticalErrorCount: 2,
  });
  assert.deepEqual(resolvePreservedCaseScore(undefined, 78, 0, true), {
    status: 'graded',
    accuracyScore: 78,
    criticalErrorCount: 0,
  });
});

test('computeRemainingSeconds and computeElapsedSeconds track wall-clock time accurately', () => {
  const start = 1_000_000;
  const duration = 1200;
  assert.equal(computeRemainingSeconds(start, duration, start), 1200);
  assert.equal(computeRemainingSeconds(start, duration, start + 300_000), 900);
  assert.equal(computeRemainingSeconds(start, duration, start + 1_500_000), 0);
  assert.equal(computeRemainingSeconds(start, duration, start - 50_000), 1200);
  assert.equal(computeElapsedSeconds(start, duration, start), 1);
  assert.equal(computeElapsedSeconds(start, duration, start + 45_200), 45);
  assert.equal(computeElapsedSeconds(start, duration, start + 2_000_000), 1200);
});

test('paginateWithCursor traverses >1000 records across pages, deduplicates, and handles empty pages', async () => {
  const dataset = Array.from({ length: 1250 }, (_, idx) => ({
    id: `user-${String(idx).padStart(4, '0')}`,
  }));

  const all = await paginateWithCursor<{ id: string }, number>(async (cursor, pageSize) => {
    const start = cursor ?? 0;
    const items = dataset.slice(start, start + pageSize);
    // Inject a duplicate boundary item on page 2 to verify deduplication
    if (start === 500 && items.length > 0) {
      items.unshift(dataset[499]);
    }
    const nextCursor = start + pageSize < dataset.length ? start + pageSize : null;
    return { items, nextCursor };
  }, 500);

  assert.equal(all.length, 1250);
  assert.equal(all[0].id, 'user-0000');
  assert.equal(all[1249].id, 'user-1249');

  const empty = await paginateWithCursor<{ id: string }, number>(async () => ({
    items: [],
    nextCursor: null,
  }), 500);
  assert.equal(empty.length, 0);
});


