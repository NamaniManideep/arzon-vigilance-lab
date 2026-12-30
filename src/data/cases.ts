import type { SyntheticCase } from '../types/pv';
import { CASES_WEEKS_1_TO_4 } from './casesWeeks1to4';
import { CASES_WEEKS_5_TO_8 } from './casesWeeks5to8';
import { CASES_WEEKS_9_TO_12 } from './casesWeeks9to12';

/**
 * Full library of 33 distinct synthetic Pharmacovigilance case studies
 * organized across Weeks 1–12 of the Arzon Global curriculum.
 * 100% synthetic training data — zero real patient records.
 */
export const SYNTHETIC_CASES: SyntheticCase[] = [
  ...CASES_WEEKS_1_TO_4,
  ...CASES_WEEKS_5_TO_8,
  ...CASES_WEEKS_9_TO_12,
];

export const CASE_SPECIALTIES = Array.from(
  new Set(SYNTHETIC_CASES.map((c) => c.specialty))
).sort();
